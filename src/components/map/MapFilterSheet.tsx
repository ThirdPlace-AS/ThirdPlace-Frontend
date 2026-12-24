import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { ScrollView, View } from "react-native";
import { useA11yPrefs, withWheelchair } from "@/lib/a11yPrefs";

import {
  Accordion,
  Button,
  Card,
  Chip,
  Icon,
  LINK_SLOP,
  Pressable as UIPressable,
  Sheet,
  Text,
  useSheetSettled,
} from "@/components/ui";
import { Calendar } from "@/components/Calendar";
import { CheckboxRow } from "@/components/CheckboxRow";
import { PriceHistogram } from "./PriceHistogram";
import { RangeSlider, createReporter } from "@/components/RangeSlider";
import { RatingStars } from "@/components/RatingStars";
import { SteppedSlider } from "@/components/SteppedSlider";
import { Stepper } from "@/components/Stepper";
import { WhereField } from "./WhereField";
import {
  ACCESSIBILITY_ICONS,
  type AccessibilityOption,
  AUDIENCES,
  DEFAULT_CHIP_ICON,
  DURATION_STEPS,
  EXPERIENCE_TYPES,
  experiences,
  LANGUAGES,
  LANGUAGES_VISIBLE,
  places,
  PLACE_TAGS,
  RATING_THRESHOLDS,
  TAG_ICONS,
  TIME_OF_DAY,
  VIBE_ICONS,
  VIBES,
} from "@/fixtures";
import { formatThreshold } from "@/lib/format";
import { DIET_GROUPS } from "@/lib/diet";

import { countResults } from "./services/mapFixtureAdapter";
import {
  DEFAULT_FILTERS,
  DURATION_NO_CAP,
  type MapFilters,
  PRICE_CEIL,
  PRICE_FLOOR,
  PRICE_STEP,
  type RatingSort,
} from "./services/mapFilters";
import {
  MARKER_CATEGORIES,
  MARKER_FILTER_ICON,
  MARKER_LABEL,
  type MarkerCategory,
} from "./services/markerCategory";
import {
  ITEM_TYPES,
  ITEM_TYPE_ICON,
  ITEM_TYPE_LABEL,
  type ItemType,
} from "./services/itemType";
import {
  interestById,
  interestsInCategory,
} from "@/fixtures/catalog/interests";
import { TypeChip } from "./TypeChip";
import type { DiscoveryMode } from "./types/mapPresentation";

// Re-export the pure filter model/logic so existing importers (useMapFilters,
// tests) keep working through this module too.
export {
  activeExtraFilterCount,
  applyFilters,
  DEFAULT_FILTERS,
  type MapFilters,
} from "./services/mapFilters";

// Distance "smart slider" steps (last = no cap / "Alle"). Phase 19: pins
// across Oslo and Akershus, so the steps reach county scale, measured from
// the person (src/lib/origin.ts).
const DISTANCE_STEPS: { m: number | null; label: string }[] = [
  { m: 1000, label: "1 km" },
  { m: 5000, label: "5 km" },
  { m: 10000, label: "10 km" },
  { m: 25000, label: "25 km" },
  { m: 50000, label: "50 km" },
  { m: null, label: "Alle" },
];

// Static slider labels + histogram inputs — hoisted so they are not rebuilt on
// every render (they never change; the fixtures are constant).
const DURATION_LABELS = DURATION_STEPS.map((s) => s.label);
const DISTANCE_LABELS = DISTANCE_STEPS.map((s) => s.label);
// Places and experiences both carry a price, so both shape the histogram.
const PRICE_VALUES = [
  ...places.map((p) => p.priceNok),
  ...experiences.map((e) => e.priceNok ?? 0),
];

// Icon-chip items for the taxonomy groups (label + Ionicons glyph), hoisted so
// they are built once. Vibe/Fasiliteter derive their glyph from the icon maps.
const VIBE_ITEMS = VIBES.map((v) => ({
  label: v as string,
  icon: VIBE_ICONS[v] ?? DEFAULT_CHIP_ICON,
}));
const TAG_ITEMS = PLACE_TAGS.map((t) => ({
  label: t as string,
  icon: TAG_ICONS[t] ?? DEFAULT_CHIP_ICON,
}));

// When-quick chips → the TimeWindow axis (I dag/I morgen/Helg) used by discovery.
const WHEN_CHIPS: { label: string; time: MapFilters["time"] }[] = [
  { label: "I dag", time: "I dag" },
  // Phase 18 (founder, screen benchmark): today after 17.00, i.e. "I dag"
  // plus Tid på dagen "Kveld", both visible in the sheet.
  { label: "I kveld", time: "I dag" },
  { label: "I morgen", time: "I morgen" },
  { label: "Denne uka", time: "Denne uka" },
  { label: "Helg", time: "Helg" },
];

const SHORT_MONTHS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "mai",
  "jun",
  "jul",
  "aug",
  "sep",
  "okt",
  "nov",
  "des",
];
function fmtDate(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${Number(d)}. ${SHORT_MONTHS[Number(m) - 1]}`;
}

function isoD(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}
function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

// Concrete demo dates behind each quick chip (MOCK — do not filter results).
// Computed once at load relative to "today"; "Denne uka" = Mon–Sun of this week,
// "Helg" = this week's Sat–Sun.
type WhenRange = { start: string; end: string | null };
const WHEN_RANGES: Record<string, WhenRange> = (() => {
  const now = new Date();
  const today = isoD(now);
  const dow = (now.getDay() + 6) % 7; // Monday = 0
  const monday = addDays(now, -dow);
  // Upcoming weekend: this week's Sat/Sun, rolled to next week if already past.
  let sat = addDays(monday, 5);
  let sun = addDays(monday, 6);
  if (isoD(sun) < today) {
    sat = addDays(sat, 7);
    sun = addDays(sun, 7);
  }
  return {
    "I dag": { start: today, end: null },
    "I morgen": { start: isoD(addDays(now, 1)), end: null },
    "Denne uka": { start: isoD(monday), end: isoD(addDays(monday, 6)) },
    Helg: { start: isoD(sat), end: isoD(sun) },
  };
})();
// "I kveld" is "I dag" with only "Kveld" ticked under Tid på dagen.
const kveldOnly = (f: Pick<MapFilters, "time" | "timeOfDay">) =>
  f.time === "I dag" && f.timeOfDay.length === 1 && f.timeOfDay[0] === "kveld";

function whenChipSubtitle(label: string): string {
  if (label === "I kveld") return "Etter kl. 17.00";
  const r = WHEN_RANGES[label];
  if (!r) return "";
  return r.end ? `${fmtDate(r.start)} – ${fmtDate(r.end)}` : fmtDate(r.start);
}

/** A folded row says how many of its options are on (controls review
 *  2026-12-24 item 19), as Kategori's rows do. */
export function pickedMeta(n: number): string | undefined {
  return n > 0 ? `${n} valgt` : undefined;
}

// A titled block on the flat sheet, split from the one above by a hairline
// (benchmark F1: PDF p5 and the reference draw flat sections, not cards).
// The heading is `h2`, a step above its rows (sheets review 2026-12-24: it
// was `body semibold`, the same as Kategori's rows).
function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <View className="gap-3 border-t border-line pb-2 pt-6">
      <View className="gap-1">
        <Text variant="h2" accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

// Unified icon-chip group: wraps chips and hides the overflow behind a "Vis
// mer" expander — the single paradigm for every taxonomy group (Opplevelsestype
// / Passer for / Vibe / Fasiliteter) so they behave consistently and never hide
// chips off-screen.
type ChipItem = { label: string; icon: string };

// Type (Phase 19): what the item is, drawn like the other groups.
const TYPE_ITEMS: ChipItem[] = ITEM_TYPES.map((t) => ({
  label: ITEM_TYPE_LABEL[t],
  icon: ITEM_TYPE_ICON[t],
}));
const TYPE_BY_LABEL: Record<string, ItemType> = Object.fromEntries(
  ITEM_TYPES.map((t) => [ITEM_TYPE_LABEL[t], t]),
);
/** Kategori as eight rows (founder 2026-11-08: "open each category as a
 *  row"): each row opens to "Alle" (the whole category) and its activities,
 *  so one can filter to a single activity. The row says what is picked.
 *  Picks combine (OR); leaving the last activity also leaves the category. */
export function categoryRowState(
  f: Pick<MapFilters, "categories" | "interests">,
  category: MarkerCategory,
) {
  const items = interestsInCategory(category);
  const picks = f.interests.filter((i) => items.some((x) => x.id === i));
  const whole = f.categories.includes(category) && picks.length === 0;
  const summary = whole
    ? "Alle"
    : picks.length === 1
      ? (interestById(picks[0])?.label ?? "1 valgt")
      : picks.length > 1
        ? `${picks.length} valgt`
        : undefined;
  return { items, picks, whole, summary };
}

type CategoryPick = Pick<MapFilters, "categories" | "interests">;

/** "Alle" in a row: the whole category on, or off again. */
export function toggleWholeCategory(
  f: CategoryPick,
  category: MarkerCategory,
): CategoryPick {
  const { whole } = categoryRowState(f, category);
  const inCategory = (i: string) => interestById(i)?.category === category;
  return whole
    ? {
        categories: f.categories.filter((x) => x !== category),
        interests: f.interests,
      }
    : {
        categories: [...new Set([...f.categories, category])],
        interests: f.interests.filter((i) => !inCategory(i)),
      };
}

/** One activity in a row on or off; leaving the last one leaves the
 *  category too, so nothing stays filtered by accident. */
export function toggleActivity(
  f: CategoryPick,
  category: MarkerCategory,
  id: string,
): CategoryPick {
  const inCategory = (i: string) => interestById(i)?.category === category;
  if (f.interests.includes(id)) {
    const interests = f.interests.filter((x) => x !== id);
    return {
      interests,
      categories: interests.some(inCategory)
        ? f.categories
        : f.categories.filter((x) => x !== category),
    };
  }
  return {
    interests: [...f.interests, id],
    categories: [...new Set([...f.categories, category])],
  };
}

const CategoryRow = memo(function CategoryRow({
  category,
  filters,
  onChange,
}: {
  category: MarkerCategory;
  filters: CategoryPick;
  onChange: (update: (f: CategoryPick) => CategoryPick) => void;
}) {
  const { items, picks, whole, summary } = categoryRowState(filters, category);
  return (
    <Accordion
      title={MARKER_LABEL[category]}
      icon={MARKER_FILTER_ICON[category]}
      meta={summary}
      // The chips mount when the row first opens: all eight rows of
      // activities mounted up front made Filtre slow to open (0319).
      lazy
    >
      {/* `md` chips like the sheet's other groups (sheets review
          2026-12-24: these were `sm`). */}
      <View className="flex-row flex-wrap gap-2 pb-3 pt-1">
        <Chip
          variant="outline"
          role="checkbox"
          label="Alle"
          selected={whole}
          onPress={() => onChange((f) => toggleWholeCategory(f, category))}
        />
        {items.map((i) => (
          <Chip
            key={i.id}
            variant="outline"
            role="checkbox"
            label={i.label}
            selected={picks.includes(i.id)}
            onPress={() => onChange((f) => toggleActivity(f, category, i.id))}
          />
        ))}
      </View>
    </Accordion>
  );
});

function ChipGroup({
  items,
  selected,
  onToggle,
  visible = 8,
}: {
  items: ChipItem[];
  selected: (label: string) => boolean;
  onToggle: (label: string) => void;
  visible?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  // A pick past the first `visible` stays in view while the group is folded
  // (controls review 2026-12-24 item 19): a filter that is on is never hidden.
  const shown = expanded
    ? items
    : items.filter((t, i) => i < visible || selected(t.label));
  return (
    // gap-1 + the link's py-3: its text sits 16 under the chips as before,
    // with a 48 dp tall target (sheets review 2026-12-24: it was py-1).
    <View className="gap-1">
      <View className="flex-row flex-wrap gap-2">
        {shown.map((t) => (
          <TypeChip
            key={t.label}
            label={t.label}
            icon={t.icon}
            selected={selected(t.label)}
            onPress={() => onToggle(t.label)}
          />
        ))}
      </View>
      {/* Folded: only while something is hidden. Open: «Vis mindre» folds it
          again (the old ternary rendered `false` there, so it never showed). */}
      {(expanded ? items.length > visible : shown.length < items.length) ? (
        <UIPressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={() => setExpanded((e) => !e)}
          contentClassName="flex-row items-center gap-1 py-3"
        >
          <Text variant="body" weight="semibold" className="underline">
            {expanded ? "Vis mindre" : "Vis mer"}
          </Text>
          <Icon
            name={expanded ? "chevron-up" : "chevron-down"}
            size="sm"
            tone="ink"
          />
        </UIPressable>
      ) : null}
    </View>
  );
}

// Tilgjengelighetsfunksjoner in three groups (benchmark F7: chunked, so eight
// rows read as three short lists). Every option appears exactly once.
const ACCESSIBILITY_GROUPS: { title: string; items: AccessibilityOption[] }[] =
  [
    {
      title: "Mobilitet",
      items: ["Trinnfri inngang", "Rullestol-WC", "Heis"],
    },
    {
      title: "Syn og hørsel",
      items: [
        "Syns- og hørselshjelpemidler",
        "Alternativer for tegnspråk",
        "Ledsager for synshemmede",
      ],
    },
    {
      title: "Sansepåvirkning",
      items: ["Sensoriske stimuli", "Ingen ekstreme sensoriske stimuli"],
    },
  ];

// One row of the top Where/When/Who accordion (single-open). Collapsed shows a
// muted label (left) + bold value (right); expanded shows a title and the
// children beneath — matching the reference Where/When/Who flow. The three
// rows sit in one flat bordered group split by hairlines (sheets review
// 2026-12-24: three shadowed cards outweighed the flat sections below).
function SearchRow({
  label,
  title,
  value,
  open,
  divider = false,
  onToggle,
  children,
}: {
  label: string;
  title: string;
  value: string;
  open: boolean;
  /** A hairline above the row (every row but the first). */
  divider?: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <View className={divider ? "border-t border-line" : undefined}>
      {open ? (
        <View className="gap-4 p-4">
          <UIPressable
            accessibilityRole="button"
            accessibilityState={{ expanded: true }}
            onPress={onToggle}
            contentClassName="flex-row items-center justify-between"
          >
            <Text variant="h2" accessibilityRole="text">
              {title}
            </Text>
            <Icon name="chevron-up" size="md" tone="ink" />
          </UIPressable>
          {children}
        </View>
      ) : (
        <UIPressable
          accessibilityRole="button"
          accessibilityState={{ expanded: false }}
          accessibilityLabel={`${label}, ${value}`}
          onPress={onToggle}
          contentClassName="flex-row items-center justify-between gap-2 p-4"
          feedback="fill"
        >
          <Text variant="body" tone="muted" className="shrink-0">
            {label}
          </Text>
          <View className="flex-1 flex-row items-center justify-end gap-2">
            <Text
              numberOfLines={1}
              variant="body"
              weight="semibold"
              className="shrink text-right"
            >
              {value}
            </Text>
            <Icon name="chevron-down" size="md" tone="muted" />
          </View>
        </UIPressable>
      )}
    </View>
  );
}

// The scroll used to reach out over the sheet's gutter so the Hvor/Når/Hvem
// cards' shadows kept their corners (0589); the group is flat now.
const SCROLL_CONTENT = { gap: 16, paddingBottom: 8 } as const;

export function MapFilterSheet({
  visible,
  filters,
  query = "",
  mode,
  savedIds,
  count,
  onClose,
  onApply,
}: {
  visible: boolean;
  filters: MapFilters;
  query?: string;
  /** Active discovery mode + saved ids: the count runs the list's pipeline. */
  mode: DiscoveryMode;
  savedIds: readonly string[];
  /** Another surface's count for a draft (Sveip: the deck it will show). */
  count?: (draft: MapFilters) => number;
  onClose: () => void;
  onApply: (f: MapFilters) => void;
}) {
  // Hvor/Når/Hvem: the open section lives here so system back closes it
  // before it closes Filtre (0454); a reopened sheet starts with none open.
  const [openSection, setOpenSection] = useState<OpenSection>(null);
  if (!visible && openSection) setOpenSection(null);
  const closeSection = useCallback(() => setOpenSection(null), []);
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      onSystemBack={openSection ? closeSection : undefined}
      // «Filtre» stays in the header from the start: one row with ✕, no
      // second heading in the body (sheets review 2026-12-24: an empty ✕
      // row sat above the body's title until it scrolled away).
      title="Filtre"
      fullHeight
    >
      {/* Mount the body only while open so its draft seeds fresh from `filters`
          on each open (no setState-in-effect). */}
      {visible ? (
        <FilterBody
          filters={filters}
          query={query}
          mode={mode}
          savedIds={savedIds}
          count={count}
          onClose={onClose}
          onApply={onApply}
          openSection={openSection}
          setOpenSection={setOpenSection}
        />
      ) : null}
    </Sheet>
  );
}

type OpenSection = "where" | "when" | "who" | null;

// "Pris per gjest" (speed pass 0356). A drag reaches a new 10 kr step about
// 30 times a second, and on the emulator every React update in Filtre costs
// 50-100 ms of JS however small (most of it the commit and layout of the
// sheet), so an update at every step kept the JS thread busy for the whole
// drag (2.9 s of JS in a 3 s drag) and the thumbs, which follow the finger from
// the JS thread, lagged. So while a thumb is dragged, the price labels and the
// histogram follow from this component's own state at most every
// PRICE_LABEL_MS, and Filtre (and its count) hears the new price at most every
// PRICE_COMMIT_MS; both show the exact price when the finger lifts.
const PRICE_LABEL_MS = 80;
const PRICE_COMMIT_MS = 250;

const PriceRange = memo(function PriceRange({
  low,
  high,
  onChange,
}: {
  low: number;
  high: number;
  onChange: (low: number, high: number) => void;
}) {
  const [live, setLive] = useState<{ low: number; high: number } | null>(null);
  const [labels] = useState(() =>
    createReporter((l, h) => setLive({ low: l, high: h }), PRICE_LABEL_MS),
  );
  useEffect(() => () => labels.cancel(), [labels]);
  const onSlide = useCallback(
    (v: { low: number; high: number } | null) => {
      if (v) {
        labels.push(v.low, v.high);
      } else {
        // The drag ended: the committed price is exact now.
        labels.cancel();
        setLive(null);
      }
    },
    [labels],
  );
  const lo = live?.low ?? low;
  const hi = live?.high ?? high;
  return (
    <>
      <PriceHistogram
        values={PRICE_VALUES}
        min={PRICE_FLOOR}
        max={PRICE_CEIL}
        low={lo}
        high={hi}
      />
      <RangeSlider
        min={PRICE_FLOOR}
        max={PRICE_CEIL}
        step={PRICE_STEP}
        minGap={PRICE_STEP}
        low={low}
        high={high}
        reportEveryMs={PRICE_COMMIT_MS}
        formatValue={spokenPrice}
        onSlide={onSlide}
        onChange={onChange}
      />
      <View className="flex-row items-center justify-between">
        <View className="rounded-md border border-line px-4 py-3">
          <Text variant="caption" tone="muted">
            Fra
          </Text>
          <Text variant="label" weight="regular">
            kr {lo}
          </Text>
        </View>
        <View className="rounded-md border border-line px-4 py-3">
          <Text variant="caption" tone="muted">
            Til
          </Text>
          <Text variant="label" weight="regular">
            kr {hi}
            {hi >= PRICE_CEIL ? " +" : ""}
          </Text>
        </View>
      </View>
    </>
  );
});

// The price thumbs' spoken value, as the labels under them read (item 121).
const spokenPrice = (v: number) =>
  v >= PRICE_CEIL ? `kr ${v} eller mer` : `kr ${v}`;

const toggleIn = (list: string[], value: string): string[] =>
  list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

function FilterBody({
  filters,
  query,
  mode,
  savedIds,
  count,
  onClose,
  onApply,
  openSection,
  setOpenSection,
}: {
  filters: MapFilters;
  query: string;
  mode: DiscoveryMode;
  savedIds: readonly string[];
  count?: (draft: MapFilters) => number;
  onClose: () => void;
  onApply: (f: MapFilters) => void;
  openSection: OpenSection;
  setOpenSection: Dispatch<SetStateAction<OpenSection>>;
}) {
  const settled = useSheetSettled();
  const [draft, setDraft] = useState<MapFilters>(filters);
  const [langExpanded, setLangExpanded] = useState(false);

  // Live "show N results" count — instant, no artificial delay, and the same
  // pipeline as the list (countResults), so N is what the list will show.
  // Speed pass (0347): countResults counts without building the items, and
  // the sliders only report a new step. A deferred count (useDeferredValue)
  // was tried and made the sheet's frames slower on the emulator (median
  // frame 69 -> 150 ms), so it is not used.
  const resultCount = useMemo(
    () =>
      count
        ? count(draft)
        : countResults({
            mode,
            allPlaces: places,
            query,
            filters: draft,
            savedIds,
          }),
    [count, mode, query, draft, savedIds],
  );

  const durationIndex = Math.max(
    0,
    DURATION_STEPS.findIndex((s) => s.min === draft.durationMaxMin),
  );
  const distanceIndex = Math.max(
    0,
    DISTANCE_STEPS.findIndex((s) => s.m === draft.maxDistanceM),
  );

  const toggleSection = useCallback(
    (s: Exclude<OpenSection, null>) =>
      setOpenSection((cur) => (cur === s ? null : s)),
    [setOpenSection],
  );

  const setPrice = useCallback(
    (lo: number, hi: number) =>
      setDraft((d) => ({ ...d, priceMin: lo, priceMax: hi })),
    [],
  );

  const setRatingSort = useCallback(
    // A radio: picking it again keeps it; «Standard» goes back (item 38).
    (s: RatingSort) => setDraft((d) => ({ ...d, ratingSort: s })),
    [],
  );
  const changeCategory = useCallback(
    (update: (f: CategoryPick) => CategoryPick) =>
      setDraft((d) => ({ ...d, ...update(d) })),
    [],
  );
  const setDuration = useCallback(
    (i: number) =>
      setDraft((d) => ({
        ...d,
        durationMaxMin: DURATION_STEPS[i]?.min ?? DURATION_NO_CAP,
      })),
    [],
  );
  const setDistance = useCallback(
    (i: number) =>
      setDraft((d) => ({
        ...d,
        maxDistanceM: DISTANCE_STEPS[i]?.m ?? null,
      })),
    [],
  );

  const guestTotal =
    draft.guests.adults +
    draft.guests.children +
    draft.guests.infants +
    draft.guests.students +
    draft.guests.pensioners;
  const whenValue =
    draft.dateStart && draft.dateEnd
      ? `${fmtDate(draft.dateStart)} – ${fmtDate(draft.dateEnd)}`
      : draft.dateStart && draft.time === null
        ? `${fmtDate(draft.dateStart)}${draft.dateFlex ? " ± 1 dag" : ""}`
        : kveldOnly(draft)
          ? "I kveld"
          : (draft.time ?? "Legg til datoer");

  const hasDate =
    draft.time !== null || draft.dateStart !== null || draft.dateEnd !== null;

  // Fjern alt keeps the step-free filter while Tilgjengelighet's «Vis kun
  // rullestolvennlige» is on (review 2026-12-19, Map #6), as the map's own
  // reset does.
  const { wheelchairOnly } = useA11yPrefs();
  const cleared = useMemo(
    () => withWheelchair(DEFAULT_FILTERS, wheelchairOnly),
    [wheelchairOnly],
  );
  // Something to clear? (benchmark F9: "Fjern alt" is inactive otherwise)
  const canClear = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(cleared),
    [draft, cleared],
  );

  const footerLabel =
    resultCount === 0
      ? "Ingen tilgjengelige resultater"
      : `Vis ${resultCount} ${resultCount === 1 ? "resultat" : "resultater"}`;

  // Hvor / Når / Hvem, built again only when what they show changes (0356).
  const isKveld = kveldOnly(draft);
  const searchRows = useMemo(
    () => (
      <>
        {/* Where / When / Who (single-open accordion), one flat group */}
        <Card padding="none" className="overflow-hidden">
          <SearchRow
            label="Hvor"
            title="Hvor?"
            value={draft.whereArea ?? "Legg til sted"}
            open={openSection === "where"}
            onToggle={() => toggleSection("where")}
          >
            <WhereField
              value={draft.whereArea}
              onSelect={(area) => {
                setDraft((d) => ({ ...d, whereArea: area }));
                // Auto-advance to "Når?" once a place is chosen (not on clear).
                if (area) setOpenSection("when");
              }}
            />
          </SearchRow>

          <SearchRow
            label="Når"
            title="Når?"
            value={whenValue}
            divider
            open={openSection === "when"}
            onToggle={() => toggleSection("when")}
          >
            <View className="gap-4">
              {/* One row of quick dates (benchmark W2), scrolling if the four
                  PDF labels don't fit. */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="gap-2"
              >
                {WHEN_CHIPS.map((c) => {
                  const kveld = c.label === "I kveld";
                  const selected =
                    draft.time === c.time &&
                    (c.time !== "I dag" || kveld === isKveld);
                  return (
                    <UIPressable
                      key={c.label}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() =>
                        setDraft((d) => {
                          // Leaving "I kveld" also unticks its "Kveld".
                          const timeOfDay = kveldOnly(d) ? [] : d.timeOfDay;
                          if (selected) {
                            return {
                              ...d,
                              time: null,
                              dateStart: null,
                              dateEnd: null,
                              dateFlex: 0,
                              timeOfDay,
                            };
                          }
                          const r = WHEN_RANGES[kveld ? "I dag" : c.label];
                          return {
                            ...d,
                            time: c.time,
                            dateStart: r?.start ?? null,
                            dateEnd: r?.end ?? null,
                            dateFlex: 0,
                            timeOfDay: kveld ? ["kveld"] : timeOfDay,
                          };
                        })
                      }
                      style={{ minWidth: 104 }}
                      className={`gap-1 rounded-md border px-3 py-3 ${
                        selected ? "border-2 border-ink" : "border border-line"
                      }`}
                    >
                      <Text variant="label">{c.label}</Text>
                      <Text variant="caption" tone="muted">
                        {whenChipSubtitle(c.label)}
                      </Text>
                    </UIPressable>
                  );
                })}
              </ScrollView>
              <Calendar
                start={draft.dateStart}
                end={draft.dateEnd}
                onChange={(s, e) =>
                  // A custom range replaces the quick choice (its tile no longer applies).
                  setDraft((d) => ({
                    ...d,
                    dateStart: s,
                    dateEnd: e,
                    time: null,
                    // "± 1 dag" is for one picked day.
                    dateFlex: e && e !== s ? 0 : d.dateFlex,
                    timeOfDay: kveldOnly(d) ? [] : d.timeOfDay,
                  }))
                }
              />
              {/* Phase 18 (Airbnb's flexible dates): one picked day can
                  widen by a day on each side. */}
              {draft.time === null &&
              draft.dateStart !== null &&
              (draft.dateEnd === null || draft.dateEnd === draft.dateStart) ? (
                <View className="flex-row gap-2" accessibilityRole="radiogroup">
                  <Chip
                    label="Nøyaktig dato"
                    size="sm"
                    role="radio"
                    selected={draft.dateFlex === 0}
                    onPress={() => setDraft((d) => ({ ...d, dateFlex: 0 }))}
                  />
                  <Chip
                    label="± 1 dag"
                    size="sm"
                    role="radio"
                    selected={draft.dateFlex === 1}
                    onPress={() => setDraft((d) => ({ ...d, dateFlex: 1 }))}
                  />
                </View>
              ) : null}
            </View>
          </SearchRow>

          <SearchRow
            label="Hvem"
            title="Hvem?"
            value={
              guestTotal === 1
                ? "1 gjest"
                : guestTotal > 1
                  ? `${guestTotal} gjester`
                  : "Legg til gjester"
            }
            divider
            open={openSection === "who"}
            onToggle={() => toggleSection("who")}
          >
            <View>
              <Stepper
                label="Voksne"
                divider
                value={draft.guests.adults}
                onChange={(n) =>
                  setDraft((d) => ({
                    ...d,
                    guests: { ...d.guests, adults: n },
                  }))
                }
              />
              <Stepper
                label="Barn"
                divider
                value={draft.guests.children}
                onChange={(n) =>
                  setDraft((d) => ({
                    ...d,
                    guests: { ...d.guests, children: n },
                  }))
                }
              />
              <Stepper
                label="Spedbarn"
                divider
                value={draft.guests.infants}
                onChange={(n) =>
                  setDraft((d) => ({
                    ...d,
                    guests: { ...d.guests, infants: n },
                  }))
                }
              />
              <Stepper
                label="Studenter"
                divider
                value={draft.guests.students}
                onChange={(n) =>
                  setDraft((d) => ({
                    ...d,
                    guests: { ...d.guests, students: n },
                  }))
                }
              />
              <Stepper
                label="Pensjonister"
                value={draft.guests.pensioners}
                onChange={(n) =>
                  setDraft((d) => ({
                    ...d,
                    guests: { ...d.guests, pensioners: n },
                  }))
                }
              />
            </View>
          </SearchRow>
        </Card>
      </>
    ),
    [
      openSection,
      setOpenSection,
      toggleSection,
      whenValue,
      guestTotal,
      isKveld,
      draft.whereArea,
      draft.time,
      draft.dateStart,
      draft.dateEnd,
      draft.dateFlex,
      draft.guests,
    ],
  );
  // Speed pass (0356): each section is built again only when the filters it
  // shows change. Every Filtre change used to render the whole body again
  // (about 80 chips, rows and sliders: 200–360 ms of JS on the emulator), so
  // each 10 kr step of a price drag, each slider step and each chip tap held
  // the JS thread that long; now a change renders its own section and the
  // footer.
  const categoryPick = useMemo(
    () => ({ categories: draft.categories, interests: draft.interests }),
    [draft.categories, draft.interests],
  );
  const kategoriSection = useMemo(
    () => (
      <>
        {/* Kategori (Phase 18): the map pins' eight categories, picked
              only here (founder 2026-11-08) and drawn like the sheet's other
              groups: outline chips with an icon, an ink ring when chosen. */}
        <Section title="Kategori">
          {/* Eight rows, each opening to its activities (founder
                2026-11-08: nested so one can filter to one activity). */}
          <View className="gap-1">
            {MARKER_CATEGORIES.map((c) => (
              <CategoryRow
                key={c}
                category={c}
                filters={categoryPick}
                onChange={changeCategory}
              />
            ))}
          </View>
        </Section>
      </>
    ),
    [categoryPick, changeCategory],
  );
  const typeSection = useMemo(
    () => (
      <>
        {/* Type (Phase 19, founder 2026-11-08): Bedrift, Organisasjon,
              Byrom, Opplevelse, Arrangement, for places and experiences. */}
        <Section title="Type">
          <ChipGroup
            items={TYPE_ITEMS}
            selected={(l) => {
              const t = TYPE_BY_LABEL[l];
              return t !== undefined && draft.kinds.includes(t);
            }}
            onToggle={(l) => {
              const t = TYPE_BY_LABEL[l];
              if (!t) return;
              setDraft((d) => ({
                ...d,
                kinds: d.kinds.includes(t)
                  ? d.kinds.filter((x) => x !== t)
                  : [...d.kinds, t],
              }));
            }}
          />
        </Section>
      </>
    ),
    [draft.kinds],
  );
  const timeOfDaySection = useMemo(
    () => (
      <>
        {/* Tid på dagen (moved out of the "Når?" card) */}
        <Section title="Tid på dagen">
          <View>
            {TIME_OF_DAY.map((t, i) => (
              <CheckboxRow
                key={t.key}
                label={t.label}
                hint={t.hint}
                divider={i < TIME_OF_DAY.length - 1}
                checked={draft.timeOfDay.includes(t.key)}
                onToggle={() =>
                  setDraft((d) => ({
                    ...d,
                    timeOfDay: toggleIn(d.timeOfDay, t.key),
                  }))
                }
              />
            ))}
          </View>
        </Section>
      </>
    ),
    [draft.timeOfDay],
  );
  const expTypeSection = useMemo(
    () => (
      <>
        {/* Opplevelsestype */}
        <Section title="Opplevelsestype">
          <ChipGroup
            items={EXPERIENCE_TYPES}
            selected={(l) => draft.types.includes(l)}
            onToggle={(l) =>
              setDraft((d) => ({ ...d, types: toggleIn(d.types, l) }))
            }
          />
        </Section>
      </>
    ),
    [draft.types],
  );
  const audienceSection = useMemo(
    () => (
      <>
        {/* Passer for */}
        <Section title="Passer for">
          <ChipGroup
            items={AUDIENCES}
            selected={(l) => draft.audiences.includes(l)}
            onToggle={(l) =>
              setDraft((d) => ({
                ...d,
                audiences: toggleIn(d.audiences, l),
              }))
            }
          />
        </Section>
      </>
    ),
    [draft.audiences],
  );
  const priceSection = useMemo(
    () => (
      <>
        {/* Pris per gjest */}
        <Section title="Pris per gjest">
          <PriceRange
            low={draft.priceMin}
            high={draft.priceMax}
            onChange={setPrice}
          />
        </Section>
      </>
    ),
    [draft.priceMin, draft.priceMax, setPrice],
  );
  const durationSection = useMemo(
    () => (
      <>
        {/* Varighet */}
        {/* The last stop means no limit: «Alle», said in the subtitle as
            Avstand does (controls review 2026-12-24 item 32). */}
        <Section
          title="Varighet"
          subtitle={
            draft.durationMaxMin >= DURATION_NO_CAP
              ? "Alle varigheter"
              : `Inntil ${DURATION_STEPS[durationIndex]?.label ?? ""}`
          }
        >
          <SteppedSlider
            label="Varighet"
            labels={DURATION_LABELS}
            index={durationIndex}
            onChange={setDuration}
          />
        </Section>
      </>
    ),
    [draft.durationMaxMin, durationIndex, setDuration],
  );
  const distanceSection = useMemo(
    () => (
      <>
        {/* Avstand — smart slider (canonical: distance/travel feasibility) */}
        <Section
          title="Avstand"
          subtitle={
            draft.maxDistanceM === null
              ? "Alle avstander"
              : `Innen ${DISTANCE_STEPS[distanceIndex]?.label ?? ""}`
          }
        >
          <SteppedSlider
            label="Avstand"
            labels={DISTANCE_LABELS}
            index={distanceIndex}
            onChange={setDistance}
          />
        </Section>
      </>
    ),
    [draft.maxDistanceM, distanceIndex, setDistance],
  );
  const vibeSection = useMemo(
    () => (
      <>
        {/* Interesser: Vibe + Fasiliteter (icon chips) */}
        <Section title="Vibe">
          <ChipGroup
            items={VIBE_ITEMS}
            selected={(l) => draft.vibes.includes(l as (typeof VIBES)[number])}
            onToggle={(l) =>
              setDraft((d) => ({
                ...d,
                vibes: d.vibes.includes(l as (typeof VIBES)[number])
                  ? d.vibes.filter((x) => x !== l)
                  : [...d.vibes, l as (typeof VIBES)[number]],
              }))
            }
          />
        </Section>
      </>
    ),
    [draft.vibes],
  );
  const tagsSection = useMemo(
    () => (
      <>
        <Section title="Fasiliteter">
          <ChipGroup
            items={TAG_ITEMS}
            selected={(l) => draft.tags.includes(l)}
            onToggle={(l) =>
              setDraft((d) => ({ ...d, tags: toggleIn(d.tags, l) }))
            }
          />
        </Section>
      </>
    ),
    [draft.tags],
  );
  const ratingSection = useMemo(
    () => (
      <>
        {/* Vurdering — star thresholds + sort */}
        {/* One radio group in one look, «Alle» included, and the sort as a
            second radio group with its default as a choice (controls
            review 2026-12-24 item 38: three looks for one choice before). */}
        <Section title="Vurdering">
          <View
            className="flex-row flex-wrap gap-2"
            accessibilityRole="radiogroup"
            accessibilityLabel="Vurdering"
          >
            <Chip
              label="Alle"
              variant="outline"
              role="radio"
              selected={draft.minRating === null}
              onPress={() => setDraft((d) => ({ ...d, minRating: null }))}
            />
            {RATING_THRESHOLDS.map((r) => (
              <Chip
                key={r}
                label={r === 5 ? "5" : `${formatThreshold(r)}+`}
                accessibilityLabel={`${formatThreshold(r)} stjerner og over`}
                leading={<RatingStars value={r} size={13} />}
                variant="outline"
                role="radio"
                selected={draft.minRating === r}
                onPress={() => setDraft((d) => ({ ...d, minRating: r }))}
              />
            ))}
          </View>
          {/* The label sits with its radios, apart from the stars above
              (sheets review 2026-12-24: it floated halfway between). */}
          <View className="gap-2 pt-2">
            <Text variant="label">Sorter etter</Text>
            <View
              className="flex-row flex-wrap gap-2"
              accessibilityRole="radiogroup"
              accessibilityLabel="Sorter etter"
            >
              <Chip
                label="Standard"
                variant="outline"
                role="radio"
                selected={draft.ratingSort === null}
                onPress={() => setDraft((d) => ({ ...d, ratingSort: null }))}
              />
              <Chip
                label="Høyest vurdert"
                variant="outline"
                role="radio"
                selected={draft.ratingSort === "best"}
                onPress={() => setRatingSort("best")}
              />
              <Chip
                label="Flest anmeldelser"
                variant="outline"
                role="radio"
                selected={draft.ratingSort === "most"}
                onPress={() => setRatingSort("most")}
              />
            </View>
          </View>
        </Section>
      </>
    ),
    [draft.minRating, draft.ratingSort, setRatingSort],
  );
  const languageSection = useMemo(() => {
    // A picked language stays in view while the list is folded (item 19).
    const visibleLangs = langExpanded
      ? LANGUAGES
      : LANGUAGES.filter(
          (l, i) => i < LANGUAGES_VISIBLE || draft.languages.includes(l),
        );
    return (
      <>
        {/* Språk som tilbys — "Vis mer/mindre" anchored at the BOTTOM */}
        <Section title="Språk som tilbys">
          <View>
            {visibleLangs.map((l, i) => (
              <CheckboxRow
                key={l}
                label={l}
                divider={i < visibleLangs.length - 1}
                checked={draft.languages.includes(l)}
                onToggle={() =>
                  setDraft((d) => ({
                    ...d,
                    languages: toggleIn(d.languages, l),
                  }))
                }
              />
            ))}
            <UIPressable
              accessibilityRole="button"
              accessibilityState={{ expanded: langExpanded }}
              onPress={() => setLangExpanded((e) => !e)}
              contentClassName="flex-row items-center gap-1 py-3"
            >
              <Text variant="body" weight="semibold" className="underline">
                {langExpanded ? "Vis mindre" : "Vis mer"}
              </Text>
              <Icon
                name={langExpanded ? "chevron-up" : "chevron-down"}
                size="sm"
                tone="ink"
              />
            </UIPressable>
          </View>
        </Section>
      </>
    );
  }, [draft.languages, langExpanded]);
  const accessSection = useMemo(
    () => (
      <>
        {/* Tilgjengelighetsfunksjoner — collapsed, grouped (benchmark F7).
            pt-4 + the row's own py-2: 24 above its title like every section
            (sheets review 2026-12-24: it was 16). */}
        <View className="border-t border-line pb-2 pt-4">
          <Accordion
            title="Tilgjengelighetsfunksjoner"
            heading
            subtitle="Oppgitt av stedet"
            meta={pickedMeta(draft.accessibility.length)}
            lazy
          >
            <View className="gap-4">
              {ACCESSIBILITY_GROUPS.map((g) => (
                <View key={g.title}>
                  <Text variant="label">{g.title}</Text>
                  {g.items.map((a, i) => (
                    <CheckboxRow
                      key={a}
                      label={a}
                      icon={ACCESSIBILITY_ICONS[a] ?? DEFAULT_CHIP_ICON}
                      divider={i < g.items.length - 1}
                      checked={draft.accessibility.includes(a)}
                      onToggle={() =>
                        setDraft((d) => ({
                          ...d,
                          accessibility: toggleIn(d.accessibility, a),
                        }))
                      }
                    />
                  ))}
                </View>
              ))}
            </View>
          </Accordion>
        </View>
        {/* Mat (F28): the onboarding's 24 diet answers, read against each
            venue's own menu labels. */}
        <View className="border-t border-line pb-2 pt-4">
          <Accordion
            title="Mat"
            subtitle="Merket av stedet"
            heading
            meta={pickedMeta(draft.diet.length)}
            lazy
          >
            <View className="gap-4">
              {DIET_GROUPS.map((g) => (
                <View key={g.title}>
                  <Text variant="label">{g.title}</Text>
                  {g.items.map((o, i) => (
                    <CheckboxRow
                      key={o.label}
                      label={o.label}
                      divider={i < g.items.length - 1}
                      checked={draft.diet.includes(o.label)}
                      onToggle={() =>
                        setDraft((d) => ({
                          ...d,
                          diet: toggleIn(d.diet, o.label),
                        }))
                      }
                    />
                  ))}
                </View>
              ))}
            </View>
          </Accordion>
        </View>
      </>
    ),
    [draft.accessibility, draft.diet],
  );
  const availabilitySection = useMemo(
    () => (
      <>
        {/* Open now and free spots, first after the search rows (controls
            review 2026-12-24 item 33): the quickest narrowing, and its title no
            longer reads like Tilgjengelighetsfunksjoner (accessibility). */}
        <Section title="Åpent og ledig">
          <View>
            <CheckboxRow
              label="Åpent nå"
              divider
              checked={draft.openNowOnly}
              onToggle={() =>
                setDraft((d) => ({ ...d, openNowOnly: !d.openNowOnly }))
              }
            />
            <CheckboxRow
              label="Ledige plasser"
              hint="Gjelder opplevelser"
              checked={draft.hasSpots}
              onToggle={() =>
                setDraft((d) => ({ ...d, hasSpots: !d.hasSpots }))
              }
            />
          </View>
        </Section>
      </>
    ),
    [draft.openNowOnly, draft.hasSpots],
  );

  return (
    <View className="flex-1 gap-4">
      <ScrollView
        className="flex-1"
        contentContainerStyle={SCROLL_CONTENT}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* pb-2: 24 above the first divider, like each section's (8 + gap 16). */}
        <View className="pb-2">{searchRows}</View>

        {/* The first screen mounts with the sheet; the rest once its slide
            has landed (user 2026-11-24: on production JS the whole body took
            ~0.4 s to render before the slide began). Phase 10's fixed 400 ms
            timer is not back: the rest waits only for the slide, and a commit
            at rest is safe inside the Modal. */}
        <>
          {availabilitySection}
          {kategoriSection}
          {typeSection}
          {timeOfDaySection}
        </>
        {settled ? (
          <>
            {expTypeSection}
            {audienceSection}
            {priceSection}
            {durationSection}
            {distanceSection}
            {vibeSection}
            {tagsSection}
            {ratingSection}
            {languageSection}
            {accessSection}
          </>
        ) : null}
      </ScrollView>

      {/* Sticky footer. While "Når" is open it steps the flow (benchmark W5):
          Hopp over / Neste, with Nullstill once a date is picked. Otherwise the
          reset link + "Vis N resultater". */}
      {openSection === "when" ? (
        <View className="flex-row items-center gap-4 border-t border-line pt-3">
          <UIPressable
            accessibilityRole="button"
            onPress={() =>
              hasDate
                ? setDraft((d) => ({
                    ...d,
                    time: null,
                    dateStart: null,
                    dateEnd: null,
                    dateFlex: 0,
                    // Undo "I kveld" whole: its "Kveld" under Tid på dagen
                    // stayed ticked and kept filtering (found in Phase 19).
                    timeOfDay: kveldOnly(d) ? [] : d.timeOfDay,
                  }))
                : setOpenSection("who")
            }
            // Flush with the gutter; the slop keeps the target wide
            // (sheets review 2026-12-24: px-2 pushed it in).
            hitSlop={LINK_SLOP}
            contentClassName="py-3"
          >
            <Text variant="body" weight="semibold" className="underline">
              {hasDate ? "Nullstill" : "Hopp over"}
            </Text>
          </UIPressable>
          {/* The same width as "Vis N resultater" below, so the button does
              not jump when Når closes (a bare Button stretched past the edge). */}
          <View className="flex-1">
            <Button
              label="Neste"
              variant="ink"
              rounded="full"
              onPress={() => setOpenSection("who")}
            />
          </View>
        </View>
      ) : (
        <View className="flex-row items-center gap-4 border-t border-line pt-3">
          <UIPressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canClear }}
            disabled={!canClear}
            // The muted label says it; a dim on top hid it (~1.6:1).
            dimWhenDisabled={false}
            onPress={() => {
              setDraft(cleared);
              setLangExpanded(false);
              setOpenSection(null);
            }}
            hitSlop={LINK_SLOP}
            contentClassName="py-3"
          >
            <Text
              variant="body"
              weight="semibold"
              tone={canClear ? "ink" : "muted"}
              className={canClear ? "underline" : undefined}
            >
              Fjern alt
            </Text>
          </UIPressable>
          <View className="flex-1">
            <Button
              label={footerLabel}
              variant="ink"
              rounded="full"
              disabled={resultCount === 0}
              onPress={() => {
                onApply(draft);
                onClose();
              }}
            />
          </View>
        </View>
      )}
    </View>
  );
}
