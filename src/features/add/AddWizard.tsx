import { Image } from "expo-image";
import {
  router,
  useFocusEffect,
  useLocalSearchParams,
  type Href,
} from "expo-router";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Keyboard,
  Pressable,
  ScrollView,
  View,
  type ImageSourcePropType,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  FadeSwap,
  Field,
  Icon,
  IconButton,
  type IconName,
  pageBody,
  Pressable as UIPressable,
  Screen,
  Sheet,
  StepContent,
  StepHeader,
  StickyFooter,
  Text,
  KeyboardAvoider,
  Button,
  Input,
  LoadingImage,
  Segmented,
  type PinGlyphName,
} from "@/components/ui";
import { interestById } from "@/fixtures/catalog/interests";
import { DiscardChangesSheet } from "@/components/DiscardChangesSheet";
import { ShareSheet } from "@/components/actions/ActionSheets";
import {
  EditLinks,
  ExperiencePage,
  type ExperiencePart,
} from "@/components/experience/ExperiencePage";
import { showToast } from "@/components/Toast";
import { nextQuarter, TimeSteppers } from "@/components/pickers/TimeSteppers";
import { SteppedSlider } from "@/components/SteppedSlider";
import { SceneView } from "@/features/onboarding/art/SceneView";
import type { SceneName } from "@/features/onboarding/art/scenes.generated";
import { haptics } from "@/lib/haptics";
import { pickGalleryPhoto } from "@/lib/photoPicker";
import { getMyProfile } from "@/lib/myProfile";
import { goBackOr } from "@/lib/navigation";
import { useIsNewAccount } from "@/lib/newAccount";
import { PinPreview } from "@/components/map/PinPreview";
import { useStepBack } from "@/lib/useStepBack";
import { areaFor } from "@/components/experience/experienceMeta";
import { AreaChips } from "@/components/pickers/AreaChips";
import { InterestPicker } from "@/components/pickers/InterestPicker";
import { PlacePicker } from "@/components/pickers/Pickers";
import {
  CANCELLATION_OPTIONS,
  CHAT_ACCESS_LABEL,
  DURATION_OPTIONS,
  ENERGY_LEVELS,
  EXPERIENCE_CATEGORIES,
  EXPERIENCE_LANGUAGES,
  EXPERIENCE_VIBES,
  experienceById,
  experiences,
  AREAS,
  areaNameLabel,
  places,
  REPEAT_OPTIONS,
  sessionsFor,
  type MockChatAccess,
  type MockExperience,
} from "@/fixtures";
import {
  buildExperience,
  createExperience,
  createGroup,
  durationMinutes,
  hostedExperiences,
  submitPlace,
  updateExperience,
  type NewExperienceInput,
} from "@/fixtures/created";
import { libThumb, smallImage, type LibraryKey } from "@/fixtures/images";

import {
  type AddDraft,
  type AddKind,
  advanceHint,
  canAdvance,
  draftCopyOf,
  draftFromExperience,
  EMPTY_DRAFT,
  minPhotos,
  QUICK_PARTS,
  type StepKey,
  stepsFor,
} from "./types";
import {
  CategoryTiles,
  ChoiceCards,
  ChoiceTiles,
  CountStepper,
  IdeaTiles,
  LevelMeter,
  MoreOptions,
  OwnTags,
  StepTimeline,
  type Choice,
  type Idea,
} from "./controls";

// Bundled sample art reused as the demo photo pool (MOCK — no media contract).
const PHOTO_POOL = experiences.flatMap((e) => e.photos).slice(0, 9);
// A group's gallery uses library photos (groups store library keys).
const GROUP_POOL: LibraryKey[] = [
  "group-coffee",
  "group-books",
  "group-wine",
  "group-run",
  "group-climb",
  "venue-cafe",
  "venue-books",
  "venue-outdoor",
  "venue-gallery",
];
// Who can join a group: the chat access modes with the chat's own labels
// (the group chat header shows the same word).
const GROUP_ACCESS: { value: MockChatAccess; title: string; hint: string }[] = [
  { value: "open", title: CHAT_ACCESS_LABEL.open, hint: "Alle kan bli med." },
  {
    value: "closed",
    title: CHAT_ACCESS_LABEL.closed,
    hint: "Du godkjenner nye medlemmer.",
  },
  {
    value: "invite_only",
    title: CHAT_ACCESS_LABEL.invite_only,
    hint: "Bare de du inviterer, kan bli med.",
  },
];
const MAX_STEPS = 5;

// A group's ideas to start from (A2 plan 2026-12-16): a name to change and
// the catalogue interest it is about, with that interest's own glyph.
const GROUP_IDEAS: Idea[] = (
  [
    ["Løpegruppe", "loping"],
    ["Bokklubb", "litteratur"],
    ["Brettspillkveld", "brettspill"],
    ["Fotoklubb", "fotografi"],
    ["Turgjeng", "friluftsliv"],
    ["Matklubb", "matlaging"],
  ] as const
).flatMap(([name, id]) => {
  const i = interestById(id);
  return i ? [{ name, interest: i.label, glyph: i.glyph as PinGlyphName }] : [];
});

const PLACE_CATEGORIES = [
  "Kafé",
  "Bar",
  "Restaurant",
  "Utendørs",
  "Kultur",
  "Verksted",
];
const PLACE_FEATURES = [
  "Har åpningstider",
  "Rullestolvennlig",
  "Nær kollektivtransport",
  "Parkering tilgjengelig",
];
const START_TIMES = ["10:00", "14:00", "18:00", "20:00"];

// Each question's own control (user 2026-12-16): the choices with the icon
// and line their card or tile shows.
const START_CHOICES: Choice[] = [
  { value: "10:00", hint: "Formiddag", icon: "partly-sunny-outline" },
  { value: "14:00", hint: "Ettermiddag", icon: "sunny-outline" },
  { value: "18:00", hint: "Tidlig kveld", icon: "cloudy-night-outline" },
  { value: "20:00", hint: "Kveld", icon: "moon-outline" },
];
const ACCESS_CHOICES: Choice[] = [
  { value: "Alle", hint: "Hvem som helst kan bli med.", icon: "earth-outline" },
  {
    value: "Godkjennes av deg",
    hint: "Du bestemmer hvem som blir med.",
    icon: "checkmark-circle-outline",
  },
  {
    value: "Kun invitasjon",
    hint: "Bare de du inviterer.",
    icon: "mail-outline",
  },
];
const VIBE_ICONS: Record<string, IconName> = {
  Rolig: "leaf-outline",
  Lærerikt: "school-outline",
  Sosialt: "people-outline",
  "Hands-on": "hand-left-outline",
  Koselig: "cafe-outline",
  Kreativt: "color-palette-outline",
};
const FEATURE_ICONS: Record<string, IconName> = {
  "Har åpningstider": "time-outline",
  Rullestolvennlig: "accessibility-outline",
  "Nær kollektivtransport": "bus-outline",
  "Parkering tilgjengelig": "car-outline",
};
const SEASON_CHOICES: Choice[] = [
  { value: "Hele året", icon: "calendar-outline" },
  { value: "Sommer", icon: "sunny-outline" },
  { value: "Vinter", icon: "snow-outline" },
];
const CAPACITY_PRESETS = [4, 8, 12, 20];
// A2 (phone review 2026-12-15): any other time, in 15-minute steps.
const OTHER_TIME = "Annet tidspunkt";

// A draft photo by index: the pool first, then the phone's picks (A3).
function draftPhoto(draft: AddDraft, i: number): ImageSourcePropType {
  return i < PHOTO_POOL.length
    ? PHOTO_POOL[i]!
    : { uri: draft.ownPhotos[i - PHOTO_POOL.length]! };
}

// An experience's photos back into draft indexes: pool photos by their
// place in the pool, picked ones (a file uri) after it.
function draftPhotosOf(photos: readonly ImageSourcePropType[]) {
  const own: string[] = [];
  const idx: number[] = [];
  for (const p of photos) {
    const i = PHOTO_POOL.indexOf(p);
    if (i >= 0) idx.push(i);
    else if (p && typeof p === "object" && "uri" in p && p.uri) {
      idx.push(PHOTO_POOL.length + own.length);
      own.push(p.uri);
    }
  }
  return { photos: idx, ownPhotos: own };
}
// What a creator can enter for an experience: the same option lists the
// fixtures use, so every experience page section has a source.
const DURATIONS = DURATION_OPTIONS;
const REPEATS = REPEAT_OPTIONS;
const CANCELLATION = CANCELLATION_OPTIONS;
const VIBES = EXPERIENCE_VIBES;
const ENERGY = ENERGY_LEVELS;
const LANGUAGES = EXPERIENCE_LANGUAGES;
const PRICE_KINDS = ["Gratis", "Betalt"] as const;
// Places a host could pick for an experience (MOCK — no ownership model).
const HOST_PLACES = places.slice(0, 2);

const toggle = (list: string[], v: string) =>
  list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

const MONTHS = [
  "januar",
  "februar",
  "mars",
  "april",
  "mai",
  "juni",
  "juli",
  "august",
  "september",
  "oktober",
  "november",
  "desember",
];
const WEEKDAYS = [
  "Søndag",
  "Mandag",
  "Tirsdag",
  "Onsdag",
  "Torsdag",
  "Fredag",
  "Lørdag",
];
function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y ?? 0, (m ?? 1) - 1, d ?? 1);
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()}. ${MONTHS[date.getMonth()]}`;
}

// The Add flows, per the design (PDF p10–p12). "Hva vil du legge til?" offers
/** What an experience draft publishes as: the preview builds the page from
 *  this, and publishing saves the same thing (review PR-07, 0525). */
function experienceInput(draft: AddDraft): NewExperienceInput {
  return {
    title: draft.title,
    about: draft.summary,
    category: draft.category ?? "Sosialt",
    area: draft.area ?? "Grünerløkka",
    meetingPoint: draft.meetingPoint,
    photos: draft.photos.map((i) => draftPhoto(draft, i)),
    date: draft.date ?? "",
    startTime: draft.startTime ?? "18:00",
    duration: draft.duration,
    repeat: draft.repeat,
    capacity: Number(draft.capacity) || 1,
    priceNok: Number(draft.price) || 0,
    access: draft.access,
    cancellation: draft.cancellation,
    vibes: draft.vibes,
    energy: draft.energy,
    languages: draft.languages,
    included: draft.included,
    steps: draft.steps,
    interest: draft.interests[0],
    hostName: getMyProfile().name,
  };
}

// Sted or Opplevelse. A place takes 5 steps and ends in "Send inn til
// vurdering" (places are reviewed manually); an experience takes 7 steps and
// ends in "Publiser opplevelsen". The end state confirms in product voice
// (founder decision 2026-11-06); BLOCKED_CONTRACT_GAP: nothing is persisted.
export function AddWizard() {
  const [draft, setDraft] = useState<AddDraft>(EMPTY_DRAFT);
  const [stepIndex, setStepIndex] = useState(0);
  // A step's keyboard closes with it (review 2026-11-18 O1: the numeric
  // keyboard from Fødselsdag stayed open on the next steps).
  // «Neste» on an unfinished step (Add review 2026-12-15): it stays
  // pressable, says what is missing in red above it, marks the field and
  // scrolls the step to its top, where the missing part starts.
  // Kept per step and way (quick or steps), so the next step, and the steps
  // opened from the quick page, start calm.
  const [nudgedAt, setNudgedAt] = useState<string | null>(null);
  const nudgeKey = `${draft.quick ? "q" : "s"}${stepIndex}`;
  const nudged = nudgedAt === nudgeKey;
  const scrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    Keyboard.dismiss();
  }, [stepIndex]);
  const [submitted, setSubmitted] = useState(false);
  // Ids of what the submit created (group + its chat, or the experience).
  const [created, setCreated] = useState<{
    groupId?: string;
    chatId?: string;
    experienceId?: string;
  }>({});
  // Kalender "Rediger" → /add?edit=<id>&at=<stamp>: seed the draft once per
  // request (the tab stays mounted, so a stamp tells repeat taps apart).
  // Importer innhold → /add?link=<url>&at=<stamp>: a new experience draft
  // with the link in Beskrivelse (Add review 2026-12-15: it toasted
  // «Importert» and opened the menu with nothing filled in).
  const { edit, link, at } = useLocalSearchParams<{
    edit?: string;
    link?: string;
    at?: string;
  }>();
  const editKey = edit
    ? `${edit}:${at ?? ""}`
    : link
      ? `link:${link}:${at ?? ""}`
      : undefined;
  const [seeded, setSeeded] = useState<string | undefined>(undefined);
  const [editing, setEditing] = useState(false);
  // What the draft started as (a kind just picked, or the experience being
  // edited): the first step's back asks before dropping anything typed
  // since (review 2026-11-18 E-06/IJ11).
  const [baseline, setBaseline] = useState<AddDraft>(EMPTY_DRAFT);
  const [askDiscard, setAskDiscard] = useState(false);
  // «Endre» on the last step opened this step (review PR-07, 0525): its
  // button and back return to the preview, not to the next or previous step.
  const [fromReview, setFromReview] = useState(false);
  if (editKey && editKey !== seeded) {
    setSeeded(editKey);
    const source = edit ? experienceById(edit) : undefined;
    if (!edit && link) {
      const start: AddDraft = { ...EMPTY_DRAFT, kind: "experience" };
      setDraft({ ...start, summary: link });
      setBaseline(start);
      setStepIndex(0);
      setSubmitted(false);
      setEditing(false);
      setFromReview(false);
    } else if (source) {
      const start = editOf(source);
      setDraft(start);
      setBaseline(start);
      setStepIndex(0);
      setSubmitted(false);
      setEditing(true);
    }
  }

  const steps = stepsFor(draft.kind, draft.quick);
  const step = steps[Math.min(stepIndex, steps.length - 1)] ?? "kind";
  const patch = (p: Partial<AddDraft>) => setDraft((d) => ({ ...d, ...p }));

  const reset = () => {
    setDraft(EMPTY_DRAFT);
    setStepIndex(0);
    setSubmitted(false);
    setEditing(false);
    setCreated({});
    setFromReview(false);
  };

  const clear = () => {
    setDraft(EMPTY_DRAFT);
    setEditing(false);
    setFromReview(false);
  };
  // Back from the first step: a new draft returns to "Hva vil du legge til?";
  // an edit came from Kalender's «Rediger», so it goes back there (0582).
  const leaveFirstStep = () => {
    const wasEditing = editing;
    clear();
    if (wasEditing) goBackOr("/map");
  };
  const toReview = () => {
    setFromReview(false);
    setStepIndex(steps.indexOf("review"));
  };
  const editPart = (part: StepKey) => {
    // The quick way (A1): its parts are all on its one page; Stemning and
    // Underveis are not, so «Endre» there turns it into the steps, at that
    // step, with everything kept.
    if (draft.quick && QUICK_PARTS.includes(part)) {
      setFromReview(true);
      setStepIndex(0);
      return;
    }
    if (draft.quick) {
      patch({ quick: false });
      setFromReview(false);
      setStepIndex(stepsFor("experience").indexOf(part));
      return;
    }
    const i = steps.indexOf(part);
    if (i < 0) return;
    setFromReview(true);
    setStepIndex(i);
  };
  const back = () => {
    if (fromReview && step !== "review") return toReview();
    if (stepIndex > 0) return setStepIndex((i) => i - 1);
    if (JSON.stringify(draft) !== JSON.stringify(baseline)) {
      setAskDiscard(true);
      return;
    }
    leaveFirstStep();
  };
  // System back goes to the step before, like the header ←; on the first
  // step it returns to "Hva vil du legge til?" (0454), or out of an edit to
  // where «Rediger» was pressed (0582). Called before the
  // early returns so the hook order stays fixed.
  useStepBack(!submitted && !!draft.kind, back);
  // Leaving the success screen ends it (0464): the tab stays mounted, so the
  // next tap on Legg til showed the old "sendt inn" screen again. The edit
  // request stays seeded, so its params don't fill the wizard again.
  useFocusEffect(
    useCallback(() => {
      if (!submitted) return undefined;
      return () => {
        setDraft(EMPTY_DRAFT);
        setStepIndex(0);
        setSubmitted(false);
        setEditing(false);
        setCreated({});
      };
    }, [submitted]),
  );

  if (submitted && draft.kind) {
    return (
      <SubmittedState
        draft={draft}
        editing={editing}
        created={created}
        onReset={reset}
      />
    );
  }

  if (step === "kind") {
    return (
      <KindMenu
        onPick={(kind, quick = false) => {
          setDraft({ ...EMPTY_DRAFT, kind, quick });
          setBaseline({ ...EMPTY_DRAFT, kind, quick });
          setStepIndex(0);
          setEditing(false);
          setFromReview(false);
        }}
      />
    );
  }

  const isLast = step === "review";
  // Underveis is optional: while nothing is in it, its button says so
  // (Add review 2026-12-15, the onboarding's «Hopp over» pattern).
  const skippable =
    step === "plan" &&
    !fromReview &&
    draft.included.length === 0 &&
    draft.steps.every((x) => !x.trim());
  const hint = advanceHint(step, draft);
  const next = () => {
    if (hint) {
      setNudgedAt(nudgeKey);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    if (!isLast && fromReview) return toReview();
    if (!isLast) return setStepIndex((i) => i + 1);
    if (draft.kind === "group") {
      setCreated(
        createGroup({
          name: draft.title,
          about: draft.summary,
          interests: draft.interests,
          area: draft.area ?? "Oslo",
          photos: draft.photos.map((i) => GROUP_POOL[i]!),
          access: draft.groupAccess,
          rules: draft.groupRules,
          hostName: getMyProfile().name,
        }),
      );
    } else if (draft.kind === "place") {
      submitPlace(draft.title, draft.area, {
        category: draft.category,
        about: draft.summary,
        photos: draft.photos.map((i) => draftPhoto(draft, i)),
        features: draft.features,
        season: draft.season,
      });
    } else if (draft.kind === "experience" && editing && edit) {
      updateExperience(edit, experienceInput(draft));
      setCreated({ experienceId: edit });
    } else if (draft.kind === "experience") {
      setCreated({ experienceId: createExperience(experienceInput(draft)) });
    }
    // Published, created or sent in: a real local completion, so the
    // success tick (user 2026-11-09: haptics where it makes sense).
    haptics.success();
    setSubmitted(true);
  };

  return (
    <Screen edges={["top"]}>
      <StepHeader
        current={stepIndex}
        total={steps.length}
        onBack={back}
        label={`Steg ${stepIndex + 1} av ${steps.length}`}
      />

      {/* Edge-to-edge Android does not resize for the keyboard, so the step
          and its footer move up themselves (padding on both platforms). */}
      <KeyboardAvoider>
        {/* New step: fresh scroll at its top, faded in. */}
        <FadeSwap swapKey={step} style={{ flex: 1 }}>
          <ScrollView
            ref={scrollRef}
            contentContainerClassName={pageBody.sections}
            keyboardShouldPersistTaps="handled"
          >
            <StepBody
              step={step}
              draft={draft}
              patch={patch}
              onEdit={editPart}
              nudged={nudged}
            />
          </ScrollView>
        </FadeSwap>

        <StickyFooter>
          {nudged && hint ? (
            <View
              accessibilityLiveRegion="polite"
              className="flex-row items-center gap-2"
            >
              <Icon name="alert-circle-outline" size="sm" tone="danger" />
              <Text variant="label" tone="danger" className="flex-1">
                {hint}
              </Text>
            </View>
          ) : null}
          <Button
            label={
              !isLast
                ? fromReview
                  ? "Tilbake til forhåndsvisningen"
                  : skippable
                    ? "Hopp over"
                    : "Neste"
                : editing
                  ? "Lagre endringer"
                  : draft.kind === "place"
                    ? "Send inn til vurdering"
                    : draft.kind === "group"
                      ? "Opprett gruppen"
                      : "Publiser opplevelsen"
            }
            variant={isLast && draft.kind === "experience" ? "ember" : "ink"}
            softDisabled={!!hint}
            accessibilityHint={hint ?? undefined}
            onPress={next}
          />
          {hint && !nudged ? (
            <Text variant="caption" tone="muted" className="text-center">
              {hint}
            </Text>
          ) : null}
        </StickyFooter>
      </KeyboardAvoider>
      <DiscardChangesSheet
        visible={askDiscard}
        onStay={() => setAskDiscard(false)}
        onDiscard={() => {
          setAskDiscard(false);
          // After the sheet's exit, so the step does not swap under it.
          setTimeout(leaveFirstStep, 240);
        }}
      />
    </Screen>
  );
}

// The two ways to make an experience (user 2026-12-15, A1): one page with
// what publishing needs, or the design's steps with everything.
const EXPERIENCE_WAYS: {
  quick: boolean;
  label: string;
  hint: string;
  icon: IconName;
}[] = [
  {
    quick: true,
    label: "Raskt",
    hint: "Navn, tid, sted, plasser og bilde på én side.",
    icon: "flash-outline",
  },
  {
    quick: false,
    label: "Steg for steg",
    hint: "Alt om opplevelsen, også stemning og program.",
    icon: "list-outline",
  },
];

// Each kind's drawing, from the approved onboarding set (A2 plan
// 2026-12-16): a shopfront with our pin for a place, a room set up with
// bunting and tables for an experience, the big shared picnic for a group.
// The menu's cards and each flow's first step show it.
const KIND_ART: Record<
  AddKind,
  { scene: SceneName; on: Record<string, boolean> }
> = {
  place: { scene: "welcome", on: {} },
  experience: { scene: "room", on: { Ekstrovert: true } },
  group: { scene: "picnic", on: { l: true } },
};

function KindMenu({
  onPick,
}: {
  onPick: (k: AddKind, quick?: boolean) => void;
}) {
  const insets = useSafeAreaInsets();
  const [ways, setWays] = useState(false);
  // Each kind is a tall card with its drawing (user 2026-12-16: "use more
  // of the whole screen, more interesting"; A2: "fitting illustrations").
  const rows: {
    kind: AddKind;
    label: string;
    hint: string;
  }[] = [
    {
      kind: "place",
      label: "Sted",
      hint: "Del en kafé, en park eller et utsiktspunkt",
    },
    {
      kind: "experience",
      label: "Opplevelse",
      hint: "Arranger noe, stort eller lite",
    },
    {
      kind: "group",
      label: "Gruppe",
      hint: "Samle folk rundt noe dere liker",
    },
  ];
  return (
    // Starts at the top like every page (it sat at the bottom, leaving
    // half the screen empty above it).
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="flex-1 gap-3 px-gutter pb-6 pt-4">
        <Text variant="h1" className="pb-1">
          Hva vil du legge til?
        </Text>
        {rows.map((r) => (
          <UIPressable
            key={r.kind}
            accessibilityRole="button"
            accessibilityLabel={`${r.label}. ${r.hint}`}
            onPress={() =>
              r.kind === "experience" ? setWays(true) : onPick(r.kind)
            }
            className="flex-1"
            fill
            contentClassName="flex-1 flex-row overflow-hidden rounded-md border border-line bg-surfaceMuted"
            pressedScale={0.98}
          >
            <View className="z-10 flex-1 justify-between p-4">
              <View className="gap-1">
                <Text variant="h2">{r.label}</Text>
                <Text variant="caption" tone="muted">
                  {r.hint}
                </Text>
              </View>
              <View className="h-9 w-9 items-center justify-center rounded-full bg-ink">
                <Icon name="arrow-forward" size="sm" tone="onInk" />
              </View>
            </View>
            <View className="w-1/2 items-end justify-end">
              <SceneView
                name={KIND_ART[r.kind].scene}
                on={KIND_ART[r.kind].on}
                style={{ width: "100%" }}
              />
            </View>
          </UIPressable>
        ))}
        <Sheet
          visible={ways}
          onClose={() => setWays(false)}
          title="Hvordan vil du lage den?"
        >
          <View className="gap-3">
            {EXPERIENCE_WAYS.map((w) => (
              <UIPressable
                key={w.label}
                accessibilityRole="button"
                onPress={() => {
                  setWays(false);
                  onPick("experience", w.quick);
                }}
                contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-4"
                pressedScale={0.99}
              >
                <View className="h-11 w-11 items-center justify-center rounded-full bg-surfaceMuted">
                  <Icon name={w.icon} size="lg" tone="ink" />
                </View>
                <View className="flex-1">
                  <Text variant="body" weight="semibold">
                    {w.label}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {w.hint}
                  </Text>
                </View>
                <Icon name="chevron-forward" size="md" tone="muted" />
              </UIPressable>
            ))}
          </View>
        </Sheet>
        {/* Under the three kinds, with what it does (Add review
            2026-12-15: a lone link above them read as unrelated). */}
        <View className="gap-1 pt-2">
          <Text variant="caption" tone="muted">
            Har du det allerede på en annen side?
          </Text>
          <UIPressable
            hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
            accessibilityRole="button"
            onPress={() => router.push("/import")}
            className="self-start"
            contentClassName="flex-row items-center gap-2 py-1"
          >
            <Icon name="link-outline" size="sm" tone="ember" />
            <Text variant="label" weight="semibold" tone="ember">
              Importer fra lenke
            </Text>
          </UIPressable>
        </View>
      </View>
    </View>
  );
}

function StepBody({
  step,
  draft,
  patch,
  onEdit,
  nudged,
  compact = false,
}: {
  step: StepKey;
  draft: AddDraft;
  patch: (p: Partial<AddDraft>) => void;
  onEdit: (step: StepKey) => void;
  nudged: boolean;
  // A part of the quick page (A1): a section under the page's one title,
  // without the fields that have a default or are optional extras.
  compact?: boolean;
}) {
  const Shell = compact ? QuickSection : FullStep;
  const isPlace = draft.kind === "place";
  // The field «Neste» points at, once pressed on an unfinished step.
  const nameError =
    nudged && draft.title.trim().length < 3 ? "Minst 3 tegn." : undefined;
  const isGroup = draft.kind === "group";
  const [picker, setPicker] = useState(false);
  const [startFrom, setStartFrom] = useState(false);
  // «Fra bunnen av» was pressed on a group's ideas (A2).
  const [skipIdeas, setSkipIdeas] = useState(false);
  // «Annet tidspunkt» is open (A2): also for an edited experience whose
  // time is not one of the quick ones.
  const [customTime, setCustomTime] = useState(
    () => !!draft.startTime && !START_TIMES.includes(draft.startTime),
  );
  const [newItem, setNewItem] = useState("");
  const fresh = useIsNewAccount();
  // «Betalt» picked before an amount is typed; a typed amount is paid too.
  const [paidChosen, setPaidChosen] = useState(false);
  const paid = paidChosen || draft.price !== "";
  const pickedPlace = draft.area
    ? places.find((p) => p.name === draft.area)
    : undefined;
  const pickedArea =
    draft.area && !pickedPlace
      ? AREAS.find((a) => a.name === draft.area)
      : undefined;
  switch (step) {
    case "quick":
      return (
        <StepContent
          title="Ny opplevelse"
          subtitle="Det som trengs for å publisere, på én side."
        >
          {QUICK_PARTS.map((part) => (
            <StepBody
              key={part}
              step={part}
              draft={draft}
              patch={patch}
              onEdit={onEdit}
              nudged={nudged}
              compact
            />
          ))}
          {/* Everything typed is kept; the steps start at the first one. */}
          <View className="gap-1 pt-2">
            <Text variant="caption" tone="muted">
              Vil du fylle inn mer, som stemning, program eller oppmøtested?
            </Text>
            <UIPressable
              hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
              accessibilityRole="button"
              onPress={() => patch({ quick: false })}
              className="self-start"
              contentClassName="flex-row items-center gap-2 py-1"
            >
              <Icon name="list-outline" size="sm" tone="ink" />
              <Text variant="label" weight="semibold">
                Gå steg for steg
              </Text>
            </UIPressable>
          </View>
        </StepContent>
      );
    case "about":
      if (isGroup)
        return (
          <Shell
            art="group"
            title="Om gruppen"
            subtitle="Hva heter gruppen, og hva gjør dere?"
          >
            {!draft.title && draft.interests.length === 0 && !skipIdeas ? (
              <Field label="Start fra en idé">
                <IdeaTiles
                  ideas={GROUP_IDEAS}
                  onPick={(idea) =>
                    patch({ title: idea.name, interests: [idea.interest] })
                  }
                  onSkip={() => setSkipIdeas(true)}
                />
              </Field>
            ) : null}
            <Input
              label="Navn"
              placeholder="F.eks. «Løpegjengen på Løkka»"
              value={draft.title}
              onChangeText={(t) => patch({ title: t })}
              maxLength={50}
              error={nameError}
            />
            <Input
              label="Beskrivelse"
              placeholder="Hva gjør dere sammen?"
              value={draft.summary}
              onChangeText={(t) => patch({ summary: t })}
              helper={`${draft.summary.length}/280`}
              multiline
              maxLength={280}
            />
          </Shell>
        );
      return (
        <Shell
          art={draft.kind}
          title={isPlace ? "Fortell om stedet" : "Hva skjer?"}
          subtitle={
            isPlace
              ? "Hva heter det, og hva slags sted er det?"
              : "Grunnleggende om opplevelsen din."
          }
        >
          {/* Phase 16: hosts start from one of their experiences instead of
              typing it again; offered while the step is still empty. */}
          {!isPlace &&
          !draft.title &&
          !draft.summary &&
          hostedExperiences().length > 0 ? (
            <UIPressable
              accessibilityRole="button"
              accessibilityHint="Fyller inn fra en du har holdt før"
              onPress={() => setStartFrom(true)}
              contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-4"
              pressedScale={0.99}
            >
              <View className="h-10 w-10 items-center justify-center rounded-full bg-surfaceMuted">
                <Icon name="copy-outline" size="md" tone="ink" />
              </View>
              <View className="flex-1">
                <Text variant="label" weight="semibold">
                  Start fra en tidligere opplevelse
                </Text>
                <Text variant="caption" tone="muted">
                  Det du skrev sist blir fylt inn. Du velger ny tid.
                </Text>
              </View>
              <Icon name="chevron-forward" size="md" tone="muted" />
            </UIPressable>
          ) : null}
          <StartFromSheet
            visible={startFrom}
            onClose={() => setStartFrom(false)}
            onPick={(e) => {
              patch(copyOf(e));
            }}
          />
          <Input
            label="Navn"
            placeholder={
              isPlace
                ? "F.eks. «Hemmelig takterrasse»"
                : "F.eks. «Kaffekurs: Latte art for nybegynnere»"
            }
            value={draft.title}
            onChangeText={(t) => patch({ title: t })}
            maxLength={60}
            error={nameError}
          />
          {/* Kategori as tiles with the category's drawing (user
              2026-12-16), then every other kind or one of your own (A2). */}
          <Field label="Kategori">
            <CategoryTiles
              common={isPlace ? PLACE_CATEGORIES : EXPERIENCE_CATEGORIES}
              value={draft.category}
              onChange={(c) => patch({ category: c })}
            />
          </Field>
          <Input
            label="Beskrivelse"
            placeholder={
              isPlace
                ? "Hva gjør dette stedet spesielt?"
                : "Hva skal dere gjøre, og hva er inkludert?"
            }
            value={draft.summary}
            onChangeText={(t) => patch({ summary: t })}
            helper={`${draft.summary.length}/280`}
            multiline
            maxLength={280}
          />
          {!isPlace && !compact ? (
            <MoreOptions
              names={["Interesse"]}
              filled={draft.interests.length > 0}
            >
              <InterestField
                value={draft.interests[0] ?? null}
                onChange={(i) => patch({ interests: i ? [i] : [] })}
              />
            </MoreOptions>
          ) : null}
        </Shell>
      );

    case "topic":
      return (
        <Shell
          title="Hva samles dere om?"
          subtitle="Velg én eller flere interesser. Folk finner gruppen gjennom dem."
        >
          <InterestPicker
            value={draft.interests}
            onToggle={(i) => patch({ interests: toggle(draft.interests, i) })}
          />
        </Shell>
      );

    case "where":
      return isPlace || isGroup ? (
        <Shell
          title={isGroup ? "Hvor holder dere til?" : "Hvor er det?"}
          subtitle={
            isGroup
              ? "Velg området gruppen møtes i."
              : "Velg området stedet ligger i."
          }
        >
          {/* Where it will sit, once an area is picked (Add review
              2026-12-15: the design draws a map with a pin here). A drawn
              tile, like business onboarding's: no address search or exact
              spot exists (BLOCKED_CONTRACT_GAP: no geocoding). */}
          {isPlace && draft.area ? (
            <WherePreview
              name={draft.title.trim() || "Stedet ditt"}
              category={draft.category}
              line={areaNameLabel(draft.area)}
            />
          ) : null}
          <AreaChips
            value={draft.area || null}
            onChange={(a) => patch({ area: a.name })}
          />
          {isGroup && draft.area ? (
            <View className="flex-row items-center gap-2">
              <Icon name="location" size="sm" tone="ink" />
              <Text variant="label">{areaNameLabel(draft.area)}</Text>
            </View>
          ) : null}
        </Shell>
      ) : (
        <Shell
          title="Hvor skjer det?"
          subtitle="Velg et sted, eller et område."
        >
          {pickedPlace || pickedArea ? (
            <WherePreview
              name={pickedPlace?.name ?? areaNameLabel(pickedArea!.name)}
              category={pickedPlace?.category ?? null}
              line={
                pickedPlace
                  ? pickedPlace.address
                  : `Området ${areaNameLabel(pickedArea!.name)}`
              }
            />
          ) : null}
          {/* Sample venues only for the demo person: a new account has
              no places of its own (Add review 2026-12-15). */}
          {(fresh ? [] : HOST_PLACES).map((p) => (
            <SelectRow
              key={p.id}
              icon="cafe-outline"
              title={p.name}
              hint={p.address}
              selected={draft.area === p.name}
              onPress={() => patch({ area: p.name })}
            />
          ))}
          <UIPressable
            accessibilityRole="button"
            onPress={() => setPicker(true)}
            contentClassName="flex-row items-center gap-2 rounded-md border border-line bg-surface p-4"
            pressedScale={0.99}
          >
            <Icon name="search" size="sm" tone="muted" />
            <Text variant="caption" tone="muted" className="flex-1">
              {draft.area &&
              !HOST_PLACES.some((p) => p.name === draft.area) &&
              !AREAS.some((a) => a.name === draft.area)
                ? `Valgt: ${draft.area}`
                : "Søk etter et sted …"}
            </Text>
          </UIPressable>
          {picker ? (
            <PlacePicker
              onPick={(pl) => patch({ area: pl.name })}
              onClose={() => setPicker(false)}
            />
          ) : null}
          {/* The quick page keeps Hvor short (phone check of 0792: the 48
              area chips took several screens): one row opening them. */}
          {compact ? (
            <AreaField
              value={draft.area}
              onChange={(name) => patch({ area: name })}
            />
          ) : (
            <Field label="Eller velg et område">
              <AreaChips
                value={draft.area || null}
                onChange={(a) => patch({ area: a.name })}
              />
            </Field>
          )}
          {compact ? null : (
            <MoreOptions
              names={["Eget oppmøtested"]}
              filled={!!draft.meetingPoint}
            >
              <Input
                label="Eget oppmøtested"
                placeholder="F.eks. «Møt ved inngangen»"
                value={draft.meetingPoint}
                onChangeText={(t) => patch({ meetingPoint: t })}
                maxLength={80}
              />
            </MoreOptions>
          )}
        </Shell>
      );

    case "photos":
      return (
        <Shell
          title={isPlace ? "Vis det frem" : "Bilder"}
          subtitle={
            minPhotos(draft.kind) > 1
              ? "Legg til minst to bilder. Første bilde blir hovedbildet."
              : "Legg til minst ett bilde. Første bilde blir hovedbildet."
          }
        >
          <View className="flex-row flex-wrap gap-2">
            {/* A3 (phone review 2026-12-15; Luma and Meetup start from your
                own photo): the phone's photo picker first. A group keeps
                the library (its gallery stores library photos). */}
            {isGroup ? null : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Legg til bilde fra telefonen"
                onPress={() => {
                  void pickGalleryPhoto().then((r) => {
                    if (r.status === "picked") {
                      const i = PHOTO_POOL.length + draft.ownPhotos.length;
                      patch({
                        ownPhotos: [...draft.ownPhotos, r.uri],
                        photos: [...draft.photos, i],
                      });
                    } else if (r.status === "unavailable") {
                      showToast({
                        title: "Fikk ikke åpnet bildene på telefonen",
                        icon: "alert-circle-outline",
                      });
                    }
                  });
                }}
                className="w-[31.5%]"
              >
                <View
                  className="items-center justify-center gap-1 rounded-sm border border-dashed border-line"
                  style={{ aspectRatio: 1, width: "100%" }}
                >
                  <Icon name="camera-outline" size="lg" />
                  <Text variant="caption" weight="semibold">
                    Fra telefonen
                  </Text>
                </View>
              </Pressable>
            )}
            {(isGroup
              ? GROUP_POOL.map((k) => libThumb(k))
              : [...PHOTO_POOL, ...draft.ownPhotos.map((uri) => ({ uri }))]
            ).map((src, i) => {
              const pos = draft.photos.indexOf(i);
              return (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  accessibilityLabel={`Bilde ${i + 1}`}
                  accessibilityState={{ selected: pos >= 0 }}
                  onPress={() =>
                    patch({
                      photos:
                        pos >= 0
                          ? draft.photos.filter((x) => x !== i)
                          : [...draft.photos, i],
                    })
                  }
                  className="w-[31.5%]"
                >
                  {/* Its blurred preview paints at once, so the grid
                        holds its shape while the photos decode (0471). */}
                  <LoadingImage
                    source={src}
                    thumb
                    contentFit="cover"
                    style={{
                      aspectRatio: 1,
                      width: "100%",
                      borderRadius: 8,
                    }}
                  />
                  {pos >= 0 ? (
                    <View className="absolute right-1.5 top-1.5 h-6 min-w-6 items-center justify-center rounded-full bg-ink px-2">
                      <Text variant="caption" weight="bold" tone="onInk">
                        {pos + 1}
                      </Text>
                    </View>
                  ) : null}
                  {pos === 0 ? (
                    <View className="absolute bottom-1.5 left-1.5 rounded-full bg-ink px-2 py-1">
                      <Text variant="caption" weight="semibold" tone="onInk">
                        Hovedbilde
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
          <Text variant="caption" tone="muted">
            {minPhotos(draft.kind) > 1
              ? "Minst 2 bilder påkrevd · JPG, PNG · maks 10 MB"
              : "Minst 1 bilde påkrevd · JPG, PNG · maks 10 MB"}
          </Text>
          {draft.photos.length > 1 ? (
            <PhotoOrder
              photos={draft.photos}
              sourceOf={(i) =>
                isGroup ? libThumb(GROUP_POOL[i]!) : draftPhoto(draft, i)
              }
              onChange={(photos) => patch({ photos })}
            />
          ) : null}
        </Shell>
      );

    case "details":
      return (
        <Shell
          title="Detaljer"
          subtitle="Hjelp folk å vite hva de kan forvente."
        >
          <Field label="Fasiliteter">
            <ChoiceTiles
              label="Fasiliteter"
              multiple
              columns={2}
              choices={PLACE_FEATURES.map((f) => ({
                value: f,
                icon: FEATURE_ICONS[f],
              }))}
              selected={draft.features}
              onPress={(f) => patch({ features: toggle(draft.features, f) })}
            />
            <OwnTags
              base={PLACE_FEATURES}
              selected={draft.features}
              onChange={(features) => patch({ features })}
              label="Egen fasilitet"
              placeholder="F.eks. «Hundevennlig»"
            />
          </Field>
          <MoreOptions
            names={["Sesong"]}
            filled={draft.season !== EMPTY_DRAFT.season}
          >
            <Field label="Sesong">
              <ChoiceTiles
                label="Sesong"
                choices={SEASON_CHOICES}
                selected={[draft.season]}
                onPress={(v) => patch({ season: v })}
              />
            </Field>
          </MoreOptions>
        </Shell>
      );

    case "when":
      return (
        <Shell title="Når skjer det?">
          <WhenDate value={draft.date} onChange={(d) => patch({ date: d })} />
          <Field label="Starter">
            {/* The four usual times as times of day, then «Annet
                tidspunkt» for any time in 15-minute steps (A2). */}
            <ChoiceTiles
              label="Starter"
              columns={2}
              choices={START_CHOICES}
              selected={customTime || !draft.startTime ? [] : [draft.startTime]}
              onPress={(t) => {
                setCustomTime(false);
                patch({ startTime: t });
              }}
            />
            <UIPressable
              accessibilityRole="radio"
              accessibilityState={{ checked: customTime }}
              onPress={() => {
                setCustomTime(true);
                if (!draft.startTime || START_TIMES.includes(draft.startTime))
                  patch({ startTime: nextQuarter(draft.startTime) });
              }}
              pressedScale={0.99}
              contentClassName={`flex-row items-center gap-3 rounded-md border px-4 py-3 ${
                customTime
                  ? "border-ink bg-surfaceMuted"
                  : "border-line bg-surface"
              }`}
            >
              <Icon name="time-outline" size="md" tone="ink" />
              <Text variant="body" weight="semibold" className="flex-1">
                {OTHER_TIME}
              </Text>
              {customTime && draft.startTime ? (
                <Text variant="body" weight="semibold">
                  {draft.startTime}
                </Text>
              ) : (
                <Icon name="chevron-forward" size="md" tone="muted" />
              )}
            </UIPressable>
            {customTime && draft.startTime ? (
              <TimeSteppers
                value={draft.startTime}
                onChange={(t) => patch({ startTime: t })}
              />
            ) : null}
          </Field>
          <Field label="Varighet">
            <SteppedSlider
              labels={[...DURATIONS]}
              index={Math.max(0, DURATIONS.indexOf(draft.duration as never))}
              onChange={(i) =>
                patch({ duration: DURATIONS[i] ?? draft.duration })
              }
              tapLabels
            />
            {/* The end time follows the slider, so it sits under it. */}
            {draft.date && draft.startTime ? (
              <View className="flex-row items-center gap-3 rounded-md bg-surfaceMuted px-4 py-3">
                <Icon name="calendar-outline" size="md" tone="ink" />
                <Text variant="label" weight="semibold" className="flex-1">
                  {whenSummary(draft.date, draft.startTime, draft.duration)}
                </Text>
              </View>
            ) : null}
          </Field>
          {compact ? null : (
            <MoreOptions
              names={["Gjentas"]}
              filled={draft.repeat !== EMPTY_DRAFT.repeat}
            >
              <Field label="Gjentas">
                <Segmented
                  label="Gjentas"
                  options={REPEATS}
                  index={Math.max(0, REPEATS.indexOf(draft.repeat as never))}
                  onChange={(i) =>
                    patch({ repeat: REPEATS[i] ?? draft.repeat })
                  }
                />
              </Field>
            </MoreOptions>
          )}
        </Shell>
      );

    case "frame":
      return (
        <Shell
          title="Hvem og hvor mange?"
          subtitle="Plasser, og hvem som kan bli med."
        >
          <Field label="Kapasitet">
            <CountStepper
              label="Kapasitet"
              unit="plasser"
              presets={CAPACITY_PRESETS}
              value={draft.capacity}
              onChange={(t) => patch({ capacity: t })}
              error={
                nudged && !canAdvance("frame", draft)
                  ? "Velg hvor mange som kan bli med."
                  : undefined
              }
            />
          </Field>
          {/* What each choice means sits on its card (it was a legend under
              the chips). */}
          <Field label="Hvem kan bli med?">
            <ChoiceCards
              label="Hvem kan bli med?"
              choices={ACCESS_CHOICES}
              value={draft.access}
              onChange={(a) => patch({ access: a })}
            />
          </Field>
        </Shell>
      );

    case "price":
      return (
        <Shell
          title="Hva koster det?"
          subtitle="Gratis, eller en pris per person."
        >
          {/* Gratis or Betalt first, the amount only for Betalt (Add review
              2026-12-15: «leave it empty if free» was the only way to say
              free). */}
          <Field label="Pris">
            <Segmented
              label="Pris"
              options={PRICE_KINDS}
              index={paid ? 1 : 0}
              onChange={(i) => {
                setPaidChosen(i === 1);
                if (i === 0) patch({ price: "" });
              }}
            />
            {paid ? (
              <Input
                label="Pris per person"
                placeholder="F.eks. 350"
                keyboardType="numeric"
                value={draft.price}
                onChangeText={(t) => patch({ price: t.replace(/\D/g, "") })}
                maxLength={5}
                trailing={<Unit>kr</Unit>}
              />
            ) : null}
          </Field>
          {/* Refund terms only mean something when it costs money. */}
          {paid ? (
            <Field label="Avbestilling">
              <ChoiceCards
                label="Avbestilling"
                choices={CANCELLATION.map((c) => ({ value: c }))}
                value={draft.cancellation}
                onChange={(c) => patch({ cancellation: c })}
              />
            </Field>
          ) : null}
        </Shell>
      );

    case "mood":
      return (
        <Shell
          title="Sett stemningen"
          subtitle="Vibes hjelper folk å finne opplevelser som passer dem."
        >
          <Field label="Vibes">
            <ChoiceTiles
              label="Vibes"
              multiple
              choices={VIBES.map((v) => ({ value: v, icon: VIBE_ICONS[v] }))}
              selected={draft.vibes}
              onPress={(v) => patch({ vibes: toggle(draft.vibes, v) })}
            />
            <OwnTags
              base={VIBES}
              selected={draft.vibes}
              onChange={(vibes) => patch({ vibes })}
              label="Egen vibe"
              placeholder="F.eks. «Lekent»"
            />
          </Field>
          <MoreOptions
            names={["Energinivå", "Språk"]}
            filled={
              draft.energy !== null ||
              draft.languages.join() !== EMPTY_DRAFT.languages.join()
            }
          >
            <Field label="Energinivå">
              <LevelMeter
                label="Energinivå"
                options={ENERGY}
                value={draft.energy}
                onChange={(e) => patch({ energy: e })}
              />
            </Field>
            <Field label="Språk">
              <ChoiceTiles
                label="Språk"
                multiple
                columns={2}
                choices={LANGUAGES.map((l) => ({
                  value: l,
                  icon: "chatbubbles-outline" as IconName,
                }))}
                selected={draft.languages}
                onPress={(l) =>
                  patch({ languages: toggle(draft.languages, l) })
                }
              />
              <OwnTags
                base={LANGUAGES}
                selected={draft.languages}
                onChange={(languages) => patch({ languages })}
                label="Annet språk"
                placeholder="F.eks. «Arabisk»"
              />
            </Field>
          </MoreOptions>
        </Shell>
      );

    case "plan":
      return (
        <Shell
          title="Hva skjer underveis?"
          subtitle="Valgfritt. Vises på siden til opplevelsen."
        >
          <Field label="Hva dere skal gjøre">
            <StepTimeline
              steps={draft.steps}
              max={MAX_STEPS}
              onChange={(steps) => patch({ steps })}
              renderField={(i) => (
                <Input
                  label={`Steg ${i + 1}`}
                  placeholder="F.eks. «Vi hilser på hverandre»"
                  value={draft.steps[i] ?? ""}
                  onChangeText={(t) =>
                    patch({
                      steps: draft.steps.map((x, j) => (j === i ? t : x)),
                    })
                  }
                  maxLength={60}
                />
              )}
            />
          </Field>
          <MoreOptions
            names={["Hva er inkludert"]}
            filled={draft.included.length > 0}
          >
            <View className="flex-row items-end gap-2">
              <View className="flex-1">
                <Input
                  label="Hva er inkludert"
                  placeholder="F.eks. «En kopp kaffe»"
                  value={newItem}
                  onChangeText={setNewItem}
                  maxLength={50}
                />
              </View>
              <View className="pb-1">
                <Button
                  label="Legg til"
                  variant="secondary"
                  disabled={newItem.trim().length < 2}
                  onPress={() => {
                    patch({ included: [...draft.included, newItem.trim()] });
                    setNewItem("");
                  }}
                />
              </View>
            </View>
            {draft.included.length ? (
              <View className="flex-row flex-wrap gap-2">
                {draft.included.map((it) => (
                  <UIPressable
                    key={it}
                    accessibilityRole="button"
                    accessibilityLabel={`Fjern ${it}`}
                    onPress={() =>
                      patch({
                        included: draft.included.filter((x) => x !== it),
                      })
                    }
                    contentClassName="flex-row items-center gap-2 rounded-full bg-surfaceMuted px-3 py-2"
                  >
                    <Text variant="caption" weight="medium">
                      {it}
                    </Text>
                    <Icon name="close" size="sm" tone="muted" />
                  </UIPressable>
                ))}
              </View>
            ) : null}
          </MoreOptions>
        </Shell>
      );

    case "access":
      return (
        <Shell
          title="Hvem kan bli med?"
          subtitle="Velg hvem som kan bli med i gruppen."
        >
          <ChoiceCards
            label="Hvem kan bli med?"
            choices={GROUP_ACCESS.map((a) => ({
              value: a.value,
              title: a.title,
              hint: a.hint,
              icon:
                a.value === "open"
                  ? "earth-outline"
                  : a.value === "closed"
                    ? "checkmark-circle-outline"
                    : "mail-outline",
            }))}
            value={draft.groupAccess}
            onChange={(v) => patch({ groupAccess: v as MockChatAccess })}
          />
          {/* Phase 18 (screen benchmark): the group's rules, in the
              creator's words; shown on the group page. */}
          <MoreOptions names={["Regler"]} filled={!!draft.groupRules}>
            <Input
              label="Regler for gruppen"
              placeholder="Det som gjelder hos dere"
              value={draft.groupRules}
              onChangeText={(t) => patch({ groupRules: t })}
              helper={`${draft.groupRules.length}/500`}
              multiline
              maxLength={500}
            />
          </MoreOptions>
        </Shell>
      );

    case "review":
      return <ReviewStep draft={draft} onEdit={onEdit} />;

    default:
      return null;
  }
}

// The last step (review PR-07, 0525: «Se før du publiserer»). An experience
// shows its real page, built from the draft the way publishing builds it,
// with nothing on it that acts and «Endre» on each part. A place (it has no
// public page until it is approved) and a group keep a summary, with «Endre»
// on each part. «Endre» opens that step; its button returns here.
function ReviewStep({
  draft,
  onEdit,
}: {
  draft: AddDraft;
  onEdit: (step: StepKey) => void;
}) {
  if (draft.kind === "experience") {
    return <ExperiencePreview draft={draft} onEdit={onEdit} />;
  }
  return <SummaryReview draft={draft} onEdit={onEdit} />;
}

function ExperiencePreview({
  draft,
  onEdit,
}: {
  draft: AddDraft;
  onEdit: (step: StepKey) => void;
}) {
  const exp = buildExperience(experienceInput(draft));
  // The page's parts are the wizard's step keys.
  const edit = (part: ExperiencePart) => onEdit(part);
  return (
    <Shell
      title="Klar til å publisere?"
      subtitle="Slik ser andre opplevelsen. Trykk Endre for å rette noe."
    >
      {draft.quick ? (
        <UIPressable
          accessibilityRole="button"
          accessibilityHint="Åpner Sett stemningen"
          onPress={() => onEdit("mood")}
          contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-4"
          pressedScale={0.99}
        >
          <Icon name="add-circle-outline" size="md" tone="ink" />
          <View className="flex-1">
            <Text variant="label" weight="semibold">
              Legg til stemning og program
            </Text>
            <Text variant="caption" tone="muted">
              Valgfritt. Hjelper folk å se om den passer dem.
            </Text>
          </View>
          <Icon name="chevron-forward" size="md" tone="muted" />
        </UIPressable>
      ) : null}
      <ExperiencePage
        exp={exp}
        onOpen={() => {}}
        onNavigate={() => {}}
        preview={{ onEdit: edit }}
      />
    </Shell>
  );
}

function SummaryReview({
  draft,
  onEdit,
}: {
  draft: AddDraft;
  onEdit: (step: StepKey) => void;
}) {
  const isGroup = draft.kind === "group";
  const first = draft.photos[0];
  const cover =
    first === undefined
      ? null
      : isGroup
        ? libThumb(GROUP_POOL[first]!)
        : draftPhoto(draft, first);
  return (
    <Shell title={isGroup ? "Se over gruppen" : "Se over og send inn"}>
      {cover ? (
        <Image
          source={cover}
          contentFit="cover"
          style={{ height: 176, width: "100%", borderRadius: 14 }}
        />
      ) : null}
      <EditLinks
        links={[{ label: "bildene", onPress: () => onEdit("photos") }]}
      />
      <View className="gap-1">
        <Text variant="title">{draft.title}</Text>
        <Text variant="caption" tone="muted">
          {isGroup
            ? `Gruppe · ${areaNameLabel(draft.area ?? "")}`
            : `${draft.category} · ${areaNameLabel(draft.area ?? "")}`}
        </Text>
        {draft.summary ? (
          <Text variant="label" weight="regular" className="pt-1">
            {draft.summary}
          </Text>
        ) : null}
      </View>
      <EditLinks
        links={[
          { label: "teksten", onPress: () => onEdit("about") },
          { label: "området", onPress: () => onEdit("where") },
        ]}
      />
      {isGroup ? (
        <>
          <Fact
            icon="people-outline"
            value={
              GROUP_ACCESS.find((a) => a.value === draft.groupAccess)?.title ??
              ""
            }
          />
          {draft.groupRules.trim() ? (
            <View className="gap-1">
              <Text variant="label" weight="semibold">
                Regler
              </Text>
              <Text variant="caption" tone="muted">
                {draft.groupRules.trim()}
              </Text>
            </View>
          ) : null}
          <EditLinks
            links={[{ label: "tilgangen", onPress: () => onEdit("access") }]}
          />
          <View className="flex-row flex-wrap gap-2">
            {draft.interests.map((v) => (
              <View key={v} className="rounded-full bg-surfaceMuted px-3 py-1">
                <Text variant="caption" weight="medium">
                  {v}
                </Text>
              </View>
            ))}
          </View>
          <EditLinks
            links={[{ label: "interessene", onPress: () => onEdit("topic") }]}
          />
        </>
      ) : (
        <>
          {/* What was picked under Detaljer (phone sweep 2026-11-26: the
              review left it out), in the step's own order. */}
          {draft.features.length > 0 ? (
            <View className="flex-row flex-wrap gap-2">
              {PLACE_FEATURES.filter((f) => draft.features.includes(f)).map(
                (f) => (
                  <View
                    key={f}
                    className="rounded-full bg-surfaceMuted px-3 py-1"
                  >
                    <Text variant="caption" weight="medium">
                      {f}
                    </Text>
                  </View>
                ),
              )}
            </View>
          ) : null}
          {draft.season ? (
            <Text variant="caption" tone="muted">
              {`Sesong: ${draft.season}`}
            </Text>
          ) : null}
          <EditLinks
            links={[{ label: "detaljene", onPress: () => onEdit("details") }]}
          />
        </>
      )}
    </Shell>
  );
}

function Fact({ icon, value }: { icon: IconName; value: string }) {
  return (
    <View className="flex-1 gap-1 rounded-md border border-line bg-surface p-3">
      <Icon name={icon} size="sm" tone="ink" />
      <Text variant="caption" weight="medium" numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function SubmittedState({
  draft,
  editing,
  created,
  onReset,
}: {
  draft: AddDraft;
  editing: boolean;
  created: { groupId?: string; chatId?: string; experienceId?: string };
  onReset: () => void;
}) {
  const isPlace = draft.kind === "place";
  const isGroup = draft.kind === "group";
  const [sharing, setSharing] = useState(false);
  // «Del» (review PR-07, 0525): what was just made, by its own link. A
  // place waits for approval, so it has nothing to share yet.
  const shareSlug =
    isGroup && created.groupId
      ? `group/${created.groupId}`
      : created.experienceId
        ? `experience/${created.experienceId}`
        : null;
  return (
    <Screen edges={["top"]}>
      <View className="flex-1 items-center justify-center gap-6 p-gutter">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-success/15">
          <Icon name="checkmark" size="xl" tone="success" />
        </View>
        <View className="items-center gap-2">
          <Text variant="label" weight="semibold" tone="success">
            {editing
              ? "Endringene er lagret"
              : isPlace
                ? "Stedet er sendt inn"
                : isGroup
                  ? "Gruppen er opprettet"
                  : "Opplevelsen er publisert"}
          </Text>
          <Text
            variant="h2"
            weight="bold"
            className="text-center"
            accessibilityRole="text"
          >
            {draft.title}
          </Text>
          {editing ? null : (
            <Text variant="body" tone="muted" className="px-6 text-center">
              {isPlace
                ? "Du kan følge stedet under Innleveringer."
                : isGroup
                  ? "Gruppechatten ligger under Chat."
                  : "Del den med folk du vil ha med."}
            </Text>
          )}
        </View>
        <View className="w-full gap-3 pt-2">
          {isGroup && created.groupId ? (
            <>
              <Button
                label="Se gruppen"
                variant="ink"
                onPress={() => router.push(`/group/${created.groupId}` as Href)}
              />
              <Button
                label="Til gruppechatten"
                variant="secondary"
                onPress={() => router.push(`/chat/${created.chatId}` as Href)}
              />
            </>
          ) : null}
          {!isGroup && !isPlace && created.experienceId ? (
            <Button
              label="Se opplevelsen"
              variant="ink"
              onPress={() =>
                router.push(`/experience/${created.experienceId}` as Href)
              }
            />
          ) : null}
          {shareSlug && !editing ? (
            <Button
              label="Del"
              variant={isGroup ? "ghost" : "secondary"}
              onPress={() => setSharing(true)}
            />
          ) : null}
          {isPlace ? (
            <Button
              label="Se innleveringer"
              variant="ink"
              onPress={() => router.push("/submissions")}
            />
          ) : null}
          {/* One main button; the rest step back (Add review 2026-12-15:
              three equal bars). */}
          <Button
            label="Legg til noe nytt"
            variant={
              isPlace || (isGroup && created.groupId) || created.experienceId
                ? "ghost"
                : "ink"
            }
            onPress={onReset}
          />
        </View>
      </View>
      {sharing && shareSlug ? (
        <ShareSheet
          title={draft.title}
          slug={shareSlug}
          onClose={() => setSharing(false)}
        />
      ) : null}
    </Screen>
  );
}

// "Start fra en tidligere opplevelse": the copy, with the photos that are
// in the pool and the place (or area) it happened in.
function copyOf(e: MockExperience): AddDraft {
  const place = e.placeId ? places.find((p) => p.id === e.placeId) : undefined;
  return draftCopyOf(e, {
    area: place?.name ?? areaFor(e.meetingPoint.coord),
    ...draftPhotosOf(e.photos),
  });
}

// Rediger: the same fields, and the date and time of its next session.
function editOf(e: MockExperience): AddDraft {
  const place = e.placeId ? places.find((p) => p.id === e.placeId) : undefined;
  return draftFromExperience(e, {
    area: place?.name ?? areaFor(e.meetingPoint.coord),
    ...draftPhotosOf(e.photos),
    next: sessionsFor(e)[0]?.start ?? null,
  });
}

// A short choice, so a sheet: the experiences you host, newest first.
function StartFromSheet({
  visible,
  onClose,
  onPick,
}: {
  visible: boolean;
  onClose: () => void;
  onPick: (e: MockExperience) => void;
}) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Start fra en tidligere">
      <View className="gap-2">
        {hostedExperiences().map((e) => (
          <UIPressable
            key={e.id}
            accessibilityRole="button"
            accessibilityLabel={`${e.title}, ${e.category}, ${e.when}`}
            onPress={() => {
              onClose();
              onPick(e);
            }}
            contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-3"
            pressedScale={0.99}
          >
            <Image
              source={smallImage(e.photos[0])}
              contentFit="cover"
              style={{ width: 48, height: 48, borderRadius: 8 }}
              accessible={false}
            />
            <View className="flex-1">
              <Text variant="label" weight="semibold" numberOfLines={1}>
                {e.title}
              </Text>
              <Text variant="caption" tone="muted" numberOfLines={1}>
                {e.category} · {e.when}
              </Text>
            </View>
          </UIPressable>
        ))}
      </View>
    </Sheet>
  );
}

// The picked spot as a pin on a drawn map tile, with its address or area.
function WherePreview({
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
        <Text variant="label" className="flex-1">
          {line}
        </Text>
      </View>
    </View>
  );
}

// Wizard step body (design-system StepContent).
const Shell = StepContent;

// «Eller velg et område» as one row on the quick page: the area chips open
// in a sheet, one pick closes it. A picked place (not an area) shows as
// not chosen here; the place shows in the preview above.
function AreaField({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const area = value && AREAS.some((a) => a.name === value) ? value : null;
  return (
    <View className="gap-2">
      <Text variant="label">Eller velg et område</Text>
      <UIPressable
        accessibilityRole="button"
        accessibilityLabel={`Område, ${area ? areaNameLabel(area) : "ikke valgt"}`}
        accessibilityHint="Åpner Velg område"
        onPress={() => setOpen(true)}
        pressedScale={0.99}
        contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface px-4 py-3"
      >
        <Icon name="map-outline" size="md" tone="muted" />
        <Text variant="body" tone={area ? "ink" : "muted"} className="flex-1">
          {area ? areaNameLabel(area) : "Velg et område"}
        </Text>
        <Icon name="chevron-forward" size="md" tone="muted" />
      </UIPressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title="Velg område">
        <AreaChips
          value={area}
          onChange={(a) => {
            onChange(a.name);
            setOpen(false);
          }}
        />
      </Sheet>
    </View>
  );
}

// The picked photos in their order, with up and down (Add review
// 2026-12-15: the order was the order of taps, so changing the main photo
// meant unpicking them all). The first is the main photo.
function PhotoOrder({
  photos,
  sourceOf,
  onChange,
}: {
  photos: number[];
  sourceOf: (i: number) => ImageSourcePropType;
  onChange: (photos: number[]) => void;
}) {
  const move = (from: number, to: number) => {
    const next = [...photos];
    [next[from], next[to]] = [next[to]!, next[from]!];
    onChange(next);
  };
  return (
    <Field label="Rekkefølge">
      <View className="gap-2">
        {photos.map((i, pos) => {
          const name = pos === 0 ? "Hovedbilde" : `Bilde ${pos + 1}`;
          return (
            <View key={i} className="flex-row items-center gap-3">
              <LoadingImage
                source={sourceOf(i)}
                thumb
                contentFit="cover"
                style={{ width: 56, height: 56, borderRadius: 8 }}
              />
              <Text
                variant="label"
                weight={pos === 0 ? "semibold" : undefined}
                className="flex-1"
              >
                {name}
              </Text>
              <IconButton
                icon="arrow-up"
                label={
                  pos === 1
                    ? "Gjør til hovedbilde"
                    : `Flytt ${name.toLowerCase()} opp`
                }
                size="sm"
                disabled={pos === 0}
                onPress={() => move(pos, pos - 1)}
              />
              <IconButton
                icon="arrow-down"
                label={`Flytt ${name.toLowerCase()} ned`}
                size="sm"
                disabled={pos === photos.length - 1}
                onPress={() => move(pos, pos + 1)}
              />
            </View>
          );
        })}
      </View>
    </Field>
  );
}

// One part of the quick page (A1): the step's title as a section heading.
// A step on its own page: the title, then its questions with room between
// them (user 2026-12-16: the fields ran together at the title's gap).
function FullStep({
  title,
  subtitle,
  art,
  children,
}: {
  title: string;
  subtitle?: string;
  // The kind's drawing, small above the title on the flow's first step, so
  // the flow keeps the menu card's face (A2).
  art?: AddKind | null;
  children: ReactNode;
}) {
  return (
    <View className="gap-4">
      {art ? (
        <SceneView
          name={KIND_ART[art].scene}
          on={KIND_ART[art].on}
          style={{ width: 132 }}
        />
      ) : null}
      <StepContent title={title} subtitle={subtitle}>
        <View className="gap-6">{children}</View>
      </StepContent>
    </View>
  );
}

function QuickSection({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  art?: AddKind | null;
  children: ReactNode;
}) {
  return (
    <View className="gap-6 border-t border-line pt-6">
      <View className="gap-1">
        <Text variant="h2">{title}</Text>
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

// The one interest an experience is for (Add review 2026-12-15: a new
// experience had none, so its pin took the fallback icon and For deg never
// put it first for someone who picked that interest). Optional; the
// category's own interest is used when it has one. The shared picker in a
// sheet; one pick closes it, the same one again clears it.
function InterestField({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (label: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View className="gap-2">
      <Text variant="label">Interesse (valgfritt)</Text>
      <UIPressable
        accessibilityRole="button"
        accessibilityLabel={`Interesse, ${value ?? "ikke valgt"}`}
        accessibilityHint="Åpner Velg interesse"
        onPress={() => setOpen(true)}
        pressedScale={0.99}
        contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface px-4 py-3"
      >
        <Icon name="heart-outline" size="md" tone="muted" />
        <Text variant="body" tone={value ? "ink" : "muted"} className="flex-1">
          {value ?? "Velg en interesse"}
        </Text>
        <Icon name="chevron-down" size="md" tone="muted" />
      </UIPressable>
      <Text variant="caption" tone="muted">
        Hjelper folk med samme interesse å finne den.
      </Text>
      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Velg interesse"
      >
        <InterestPicker
          value={value ? [value] : []}
          onToggle={(l) => {
            onChange(l === value ? null : l);
            setOpen(false);
          }}
        />
      </Sheet>
    </View>
  );
}

// A unit inside a number field's right edge («plasser», «kr»), so it stays
// in view once a number is typed (Add review 2026-12-15).
function Unit({ children }: { children: string }) {
  return (
    <Text variant="body" tone="muted" className="pr-4" accessible={false}>
      {children}
    </Text>
  );
}

function SelectRow({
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
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className={`flex-row items-center gap-3 rounded-md border bg-surface p-4 ${
        selected ? "border-ink" : "border-line"
      }`}
    >
      <Icon name={icon} size="md" tone="ink" />
      <View className="flex-1">
        <Text variant="body" weight="semibold">
          {title}
        </Text>
        <Text variant="caption" tone="muted">
          {hint}
        </Text>
      </View>
      <View
        className={`h-5 w-5 rounded-full border-2 ${
          selected ? "border-ink bg-ink" : "border-line"
        }`}
      />
    </Pressable>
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
      pressedScale={0.99}
      contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-4"
    >
      <Icon name="calendar-outline" size="md" tone="ink" />
      <Text variant="body" weight="semibold" className="flex-1">
        {formatDate(value)}
      </Text>
      <Text variant="label" weight="semibold" className="underline">
        Endre
      </Text>
    </UIPressable>
  );
}

// «Tirsdag 16. desember · 18:00–20:00» (the end from Varighet; a whole day
// has no end time).
function whenSummary(date: string, start: string, duration: string) {
  const [h, m] = start.split(":").map(Number);
  const mins = durationMinutes(duration);
  if (duration === "Hele dagen" || h === undefined || m === undefined)
    return `${formatDate(date)} · ${start}`;
  const end = (((h * 60 + m + mins) % 1440) + 1440) % 1440;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${formatDate(date)} · ${start}–${pad(Math.floor(end / 60))}:${pad(end % 60)}`;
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
    <View className="gap-2 rounded-md border border-line bg-surface p-3">
      <View className="flex-row items-center justify-between">
        <IconButton
          icon="chevron-back"
          label="Forrige måned"
          size="sm"
          disabled={atStart}
          onPress={() => shift(-1)}
        />
        <Text variant="label" weight="semibold" className="capitalize">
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
                className={`h-9 w-9 items-center justify-center rounded-full ${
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
    </View>
  );
}

// A day is a 48 dp touch (review 2026-11-18 CMP-04: about 35 before).
const DAY_CELL = { height: 48 };

function isoOf(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
