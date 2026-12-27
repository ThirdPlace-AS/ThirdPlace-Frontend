import { type ReactNode, useEffect, useMemo, useState } from "react";
import { ScrollView, View } from "react-native";

import {
  cardClass,
  Card,
  Chip,
  Field,
  Icon,
  IconButton,
  type IconName,
  Loader,
  LoadingImage,
  Pressable as UIPressable,
  RadioMark,
  SearchBar,
  Sheet,
  Skeleton,
  SortableList,
  StepContent,
  Text,
} from "@/components/ui";
import { useLoadPhase } from "@/hooks/useLoadPhase";
import { myGroups } from "@/lib/groupMembership";
import { PinPreview } from "@/components/map/PinPreview";
import { AreaChips } from "@/components/pickers/AreaChips";
import { InterestPicker } from "@/components/pickers/InterestPicker";
import { AREAS, areaNameLabel } from "@/fixtures";
import { durationMinutes } from "@/fixtures/created";

import { MoreOptions, PickedFrame } from "./controls";
import { formatDate, MONTHS, WEEKDAYS } from "./wizardData";
import { showClock } from "@/lib/dates";

import type { PhotoSource } from "@/fixtures/photoSource";
// The picked spot as a pin on a drawn map tile, with its address or area.
export function WherePreview({
  name,
  category,
  line,
}: {
  name: string;
  category: string | null;
  line: string;
}) {
  return (
    <View className="gap-2">
      <PinPreview name={name} category={category} />
      <View className="flex-row items-center gap-2">
        <Icon name="location" size="sm" tone="ink" />
        <Text variant="label" weight="medium" className="flex-1">
          {line}
        </Text>
      </View>
    </View>
  );
}

// Wizard step body (design-system StepContent).
export const Shell = StepContent;

// The area as one row in every flow: the area chips open in a sheet with a
// search on top, one pick closes it. A picked place (not an area) shows as
// not chosen here; the place shows in the preview above.
export function AreaField({
  value,
  onChange,
  label = "Eller velg et område",
}: {
  value: string | null;
  onChange: (name: string) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const area = value && AREAS.some((a) => a.name === value) ? value : null;
  const close = () => {
    setOpen(false);
    setQuery("");
  };
  return (
    <Field label={label}>
      <UIPressable
        accessibilityRole="button"
        accessibilityLabel={`Område, ${area ? areaNameLabel(area) : "ikke valgt"}`}
        accessibilityHint="Åpner Velg område"
        onPress={() => setOpen(true)}
        press="card"
        contentClassName={`${cardClass} flex-row items-center gap-3 px-4 py-3`}
      >
        <Icon name="map-outline" size="md" tone="muted" />
        <Text variant="body" tone={area ? "ink" : "muted"} className="flex-1">
          {area ? areaNameLabel(area) : "Velg et område"}
        </Text>
        <Icon name="chevron-forward" size="md" tone="muted" />
      </UIPressable>
      {/* The long-picker template (sheets review 2026-12-24): tall, the
          search pinned, the areas scrolling under it. */}
      <Sheet visible={open} onClose={close} title="Velg område" fullHeight>
        <View className="flex-1 gap-3">
          <SearchBar
            size="sm"
            autoCapitalize="none"
            placeholder="Søk etter område"
            accessibilityLabel="Søk etter område"
            value={query}
            onChangeText={setQuery}
            maxLength={40}
          />
          <ScrollView
            className="flex-1"
            contentContainerClassName="pb-4"
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <AreaChips
              value={area}
              query={query}
              hitsLabel="Treff"
              onChange={(a) => {
                onChange(a.name);
                close();
              }}
            />
          </ScrollView>
        </View>
      </Sheet>
    </Field>
  );
}

// The picked photos in their order (Add review 2026-12-15: the order was
// the order of taps). Controls review 2026-12-24, item 71: dragged by the handle
// like Festet chats (SortableList; a screen reader gets Flytt opp / ned),
// with «Gjør til hovedbilde» and «Fjern» on each row. The first is the
// main photo and says so. Generic over what a photo is: the wizard's
// photo numbers, Ny listing's file uris.
export function PhotoOrder<T extends string | number>({
  photos,
  sourceOf,
  onChange,
  label = "Rekkefølge",
}: {
  photos: readonly T[];
  sourceOf: (p: T) => PhotoSource;
  onChange: (photos: T[]) => void;
  label?: string;
}) {
  const nameOf = (p: T) => {
    const pos = photos.indexOf(p);
    return pos === 0 ? "hovedbildet" : `bilde ${pos + 1}`;
  };
  return (
    <Field label={label}>
      <SortableList
        data={photos}
        keyOf={(p) => String(p)}
        nameOf={nameOf}
        onReorder={onChange}
        renderItem={(p) => {
          const pos = photos.indexOf(p);
          return (
            <View className="flex-row items-center gap-3">
              <LoadingImage
                source={sourceOf(p)}
                thumb
                contentFit="cover"
                style={{ width: 56, height: 56, borderRadius: 8 }}
              />
              <Text
                variant="label"
                weight={pos === 0 ? undefined : "regular"}
                className="flex-1"
              >
                {pos === 0 ? "Hovedbilde" : `Bilde ${pos + 1}`}
              </Text>
              {pos > 0 ? (
                <IconButton
                  icon="star-outline"
                  label={`Gjør bilde ${pos + 1} til hovedbilde`}
                  size="sm"
                  onPress={() =>
                    onChange([p, ...photos.filter((x) => x !== p)])
                  }
                />
              ) : null}
              <IconButton
                icon="close"
                label={`Fjern ${nameOf(p)}`}
                size="sm"
                onPress={() => onChange(photos.filter((x) => x !== p))}
              />
            </View>
          );
        }}
      />
    </Field>
  );
}

// A step on its own page: the title, then its questions with room between
// them (user 2026-12-16: the fields ran together at the title's gap).
export function FullStep({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  // The kinds' drawings show only on the kind menu (user 2026-12-16).
  return (
    <StepContent title={title} subtitle={subtitle}>
      <View className="gap-6">{children}</View>
    </StepContent>
  );
}

// The Gruppe step's interests (design audit 2026-12-25, walk 3): the step's
// title and a skeleton paint at once and the picker's 84 chips mount on the
// frame after, so the page no longer stays blank for seconds on first entry
// while they render. The skeleton's pulse runs on the UI thread, so it keeps
// moving while the chips mount; past 2 s the loader takes its place (the
// loading rule, useLoadPhase).
export function StepInterestPicker({
  value,
  onToggle,
}: {
  value: readonly string[];
  onToggle: (label: string) => void;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Two frames: the first commits the title and skeleton, the second runs
    // after they have painted.
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setReady(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);
  const phase = useLoadPhase(!ready);
  if (ready) return <InterestPicker value={value} onToggle={onToggle} />;
  if (phase === "loader") return <Loader label="Laster interesser" />;
  return (
    <View
      accessible
      accessibilityLabel="Laster interesser"
      accessibilityState={{ busy: true }}
      className="gap-4"
    >
      <Skeleton height={48} rounded="full" />
      <Skeleton height={16} width="30%" />
      <View className="flex-row flex-wrap gap-2">
        {SKELETON_CHIPS.map((w, i) => (
          <Skeleton key={i} height={40} width={w} rounded="full" />
        ))}
      </View>
    </View>
  );
}
// Chip-like widths for the skeleton rows (the interests' labels vary).
const SKELETON_CHIPS = [72, 64, 84, 96, 92, 104, 88, 56, 68, 80, 112, 76];

// The group an experience belongs to (user 2026-12-17: the page's Gruppe
// row). Only the viewer's own groups, and only when there is one; the same
// pick again clears it.
export function GroupField({
  value,
  onChange,
}: {
  value: string;
  onChange: (id: string) => void;
}) {
  const mine = myGroups();
  if (mine.length === 0) return null;
  return (
    <MoreOptions names={["Gruppe"]} filled={!!value}>
      <Field label="Gruppe">
        <View className="flex-row flex-wrap gap-2">
          {mine.map((g) => (
            <Chip
              key={g.id}
              role="radio"
              label={g.name}
              selected={value === g.id}
              onPress={() => onChange(value === g.id ? "" : g.id)}
            />
          ))}
        </View>
      </Field>
    </MoreOptions>
  );
}

// The one interest an experience is for (Add review 2026-12-15: a new
// experience had none, so its pin took the fallback icon and For deg never
// put it first for someone who picked that interest). Optional; the
// category's own interest is used when it has one. The shared picker in a
// sheet; one pick closes it, the same one again clears it.
export function InterestField({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (label: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Field label="Interesse (valgfritt)">
      <UIPressable
        accessibilityRole="button"
        accessibilityLabel={`Interesse, ${value ?? "ikke valgt"}`}
        accessibilityHint="Åpner Velg interesse"
        onPress={() => setOpen(true)}
        press="card"
        contentClassName={`${cardClass} flex-row items-center gap-3 px-4 py-3`}
      >
        <Icon name="heart-outline" size="md" tone="muted" />
        <Text variant="body" tone={value ? "ink" : "muted"} className="flex-1">
          {value ?? "Velg en interesse"}
        </Text>
        <Icon name="chevron-forward" size="md" tone="muted" />
      </UIPressable>
      <Text variant="caption" tone="muted">
        Hjelper folk med samme interesse å finne den.
      </Text>
      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Velg interesse"
        fullHeight
      >
        <InterestPicker
          fill
          value={value ? [value] : []}
          onToggle={(l) => {
            onChange(l === value ? null : l);
            setOpen(false);
          }}
        />
      </Sheet>
    </Field>
  );
}

// A unit inside a number field's right edge («plasser», «kr»), so it stays
// in view once a number is typed (Add review 2026-12-15).
export function Unit({ children }: { children: string }) {
  return (
    <Text variant="body" tone="muted" className="pr-4" accessible={false}>
      {children}
    </Text>
  );
}

export function SelectRow({
  icon,
  title,
  hint,
  selected,
  onPress,
}: {
  icon: IconName;
  title: string;
  hint: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <UIPressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      press="card"
      contentClassName={`flex-row items-center gap-3 rounded-md border bg-surface p-4 ${
        selected ? "border-ink" : "border-line"
      }`}
    >
      <Icon name={icon} size="md" tone="ink" />
      <View className="flex-1">
        <Text variant="body" weight="semibold">
          {title}
        </Text>
        <Text variant="label" weight="regular" tone="muted">
          {hint}
        </Text>
      </View>
      <RadioMark checked={selected} />
      <PickedFrame on={selected} />
    </UIPressable>
  );
}

// The experience's date (critique 2026-12-16): the coming week as chips,
// the calendar only behind «Annen dato».
export function QuickDate({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (iso: string) => void;
}) {
  const days = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      const iso = isoOf(d.getFullYear(), d.getMonth(), d.getDate());
      const label =
        i === 0
          ? "I dag"
          : i === 1
            ? "I morgen"
            : `${WEEKDAYS[d.getDay()]!.slice(0, 3)} ${d.getDate()}.`;
      // Read whole: TalkBack said «Lør 26.» (walk 0996). Today and tomorrow
      // name their date too.
      const full = `${WEEKDAYS[d.getDay()]} ${d.getDate()}. ${MONTHS[d.getMonth()]}`;
      const spoken = i < 2 ? `${label}, ${full.toLocaleLowerCase("nb")}` : full;
      return { iso, label, spoken };
    });
  }, []);
  const inWeek = !!value && days.some((d) => d.iso === value);
  const [other, setOther] = useState(!!value && !inWeek);
  return (
    <Field label="Dato">
      <View className="flex-row flex-wrap gap-2">
        {days.map((d) => (
          <Chip
            key={d.iso}
            role="radio"
            label={d.label}
            accessibilityLabel={d.spoken}
            selected={!other && value === d.iso}
            onPress={() => {
              setOther(false);
              onChange(d.iso);
            }}
          />
        ))}
        <Chip
          role="radio"
          label="Annen dato"
          icon="calendar-outline"
          selected={other}
          onPress={() => setOther(true)}
        />
      </View>
      {other ? (
        <WhenDate value={inWeek ? null : value} onChange={onChange} />
      ) : null}
    </Field>
  );
}

// The day, then a row once one is picked (Add review 2026-12-15: the open
// month took about 60 % of the screen and pushed Starter, Varighet and
// Gjentas under the footer). «Endre» opens the month again.
function WhenDate({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (iso: string) => void;
}) {
  const [open, setOpen] = useState(!value);
  if (open || !value)
    return (
      <MonthPicker
        value={value}
        onChange={(d) => {
          onChange(d);
          setOpen(false);
        }}
      />
    );
  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={`Dato, ${formatDate(value)}`}
      accessibilityHint="Åpner kalenderen"
      onPress={() => setOpen(true)}
      press="card"
      contentClassName={`${cardClass} flex-row items-center gap-3 p-4`}
    >
      <Icon name="calendar-outline" size="md" tone="ink" />
      <Text variant="body" weight="semibold" className="flex-1">
        {formatDate(value)}
      </Text>
      <Text variant="label">Endre</Text>
    </UIPressable>
  );
}

// «Tirsdag 16. desember · 18:00–20:00» (the end from Varighet; a whole day
// has no end time).
export function whenSummary(date: string, start: string, duration: string) {
  const [h, m] = start.split(":").map(Number);
  const mins = durationMinutes(duration);
  if (duration === "Hele dagen" || h === undefined || m === undefined)
    return `${formatDate(date)} · ${showClock(start)}`;
  const end = (((h * 60 + m + mins) % 1440) + 1440) % 1440;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${formatDate(date)} · ${showClock(start)}–${pad(Math.floor(end / 60))}.${pad(end % 60)}`;
}

// Single-month date picker (PDF p11: "‹ Juli 2026 ›" grid, selected day = ink
// circle). Past days are disabled. Local demo state only.
function MonthPicker({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (iso: string) => void;
}) {
  const now = new Date();
  const todayIso = isoOf(now.getFullYear(), now.getMonth(), now.getDate());
  const [cursor, setCursor] = useState(() => {
    const [y, m] = (value ?? "").split("-").map(Number);
    return y && m
      ? { y, m: m - 1 }
      : { y: now.getFullYear(), m: now.getMonth() };
  });
  // A tap on a past day says why nothing happened (Add review 2026-12-15).
  const [pastTapped, setPastTapped] = useState(false);
  const first = new Date(cursor.y, cursor.m, 1);
  const lead = (first.getDay() + 6) % 7; // Monday-first
  const days = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);
  const atStart = cursor.y === now.getFullYear() && cursor.m === now.getMonth();
  const shift = (d: number) =>
    setCursor(({ y, m }) => {
      const n = new Date(y, m + d, 1);
      return { y: n.getFullYear(), m: n.getMonth() };
    });
  const label = `${MONTHS[cursor.m]} ${cursor.y}`;
  return (
    <Card className="gap-2" padding="compact">
      <View className="flex-row items-center justify-between">
        <IconButton
          icon="chevron-back"
          label="Forrige måned"
          size="sm"
          disabled={atStart}
          onPress={() => shift(-1)}
        />
        <Text variant="label" className="capitalize">
          {label}
        </Text>
        <IconButton
          icon="chevron-forward"
          label="Neste måned"
          size="sm"
          onPress={() => shift(1)}
        />
      </View>
      <View className="flex-row">
        {["Ma", "Ti", "On", "To", "Fr", "Lø", "Sø"].map((d) => (
          <Text
            key={d}
            variant="caption"
            tone="muted"
            className="flex-1 text-center"
          >
            {d}
          </Text>
        ))}
      </View>
      <View className="flex-row flex-wrap">
        {cells.map((d, i) => {
          if (d === null)
            return <View key={i} className="w-[14.28%]" style={DAY_CELL} />;
          const iso = isoOf(cursor.y, cursor.m, d);
          const past = iso < todayIso;
          const selected = iso === value;
          return (
            <UIPressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={`${d}. ${label}`}
              accessibilityState={{ selected, disabled: past }}
              onPress={() => {
                setPastTapped(past);
                if (!past) onChange(iso);
              }}
              className="w-[14.28%]"
              contentClassName="items-center justify-center"
              contentStyle={DAY_CELL}
            >
              <View
                className={`h-8 w-8 items-center justify-center rounded-full ${
                  selected ? "bg-ink" : ""
                }`}
              >
                <Text
                  variant="label"
                  weight={selected ? "semibold" : "regular"}
                  tone={selected ? "onInk" : past ? "muted" : "ink"}
                  className={past && !selected ? "opacity-50" : undefined}
                >
                  {d}
                </Text>
              </View>
            </UIPressable>
          );
        })}
      </View>
      {pastTapped ? (
        <Text
          variant="caption"
          tone="muted"
          className="text-center"
          accessibilityLiveRegion="polite"
        >
          Velg en dato fra i dag og fremover.
        </Text>
      ) : null}
    </Card>
  );
}

// A day is a 48 dp touch (review 2026-11-18 CMP-04: about 35 before).
const DAY_CELL = { height: 48 };

function isoOf(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
