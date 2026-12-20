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
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Keyboard,
  Pressable,
  ScrollView,
  TextInput,
  View,
  type ImageSourcePropType,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  useLargeText,
  Chip,
  FadeSwap,
  Field,
  Icon,
  IconButton,
  type IconName,
  pageBody,
  Pressable as UIPressable,
  Screen,
  SearchBar,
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
import { foldText } from "@/components/map/services/mapSearch";
import { ShareSheet } from "@/components/actions/ActionSheets";
import {
  EditLinks,
  ExperiencePage,
  type ExperiencePart,
  HeroGallery,
} from "@/components/experience/ExperiencePage";
import { Gallery } from "@/components/map/Gallery";
import { useFocusOnMount } from "@/hooks/useFocusOnMount";
import { membersLabel } from "@/lib/format";
import { showToast } from "@/components/Toast";
import { nextQuarter, TimeSteppers } from "@/components/pickers/TimeSteppers";
import { SteppedSlider } from "@/components/SteppedSlider";
import { SceneView } from "@/features/onboarding/art/SceneView";
import type { SceneName } from "@/features/onboarding/art/scenes.generated";
import { haptics } from "@/lib/haptics";
import { pickGalleryPhoto } from "@/lib/photoPicker";
import { getMyProfile } from "@/lib/myProfile";
import { myGroups } from "@/lib/groupMembership";
import { goBackOr } from "@/lib/navigation";
import { useIsNewAccount } from "@/lib/newAccount";
import { PinPreview } from "@/components/map/PinPreview";
import { setAddFlowOpen } from "@/lib/addFlow";
import { useStepBack } from "@/lib/useStepBack";
import { areaFor } from "@/components/experience/experienceMeta";
import { AreaChips } from "@/components/pickers/AreaChips";
import { InterestPicker } from "@/components/pickers/InterestPicker";
import { PlacePicker } from "@/components/pickers/Pickers";
import {
  ACCESSIBILITY_OPTIONS,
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
  chatById,
  sessionsFor,
  type MockChatAccess,
  type MockExperience,
  type MockGroup,
} from "@/fixtures";
import {
  buildExperience,
  createExperience,
  createGroup,
  createdGroups,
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
  capacityOk,
  type StepKey,
  stepsFor,
} from "./types";
import {
  CategoryTiles,
  ChoiceCards,
  ChoiceTiles,
  CountStepper,
  IdeaTiles,
  RevealContext,
  LevelMeter,
  MoreOptions,
  OwnTags,
  StepTimeline,
  type Choice,
  type Idea,
} from "./controls";
import { PLACE_CATEGORIES, placeKinds } from "./placeKinds";
import {
  clearAddDraft,
  saveAddDraft,
  takeAddDraft,
  useAddDraft,
} from "./draftStore";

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

// A change to the draft, or one worked out from the draft as it is then (an
// «Angre» that runs seconds later must not undo what was typed since).
type DraftPatch = Partial<AddDraft> | ((d: AddDraft) => Partial<AddDraft>);

type RemovedStep = { step: string; text: string; photo: number | null };

/** Angre after «Fjern steg»: the step goes back in its place, unless the
 *  list has filled up since (HIG review CREATE-11, 0840). */
/** Moves step `from` to `to`, its text and photo with it (HIG review
 *  CREATE-10). */
export function moveStep(
  d: AddDraft,
  from: number,
  to: number,
): Partial<AddDraft> {
  const n = d.steps.length;
  if (from === to || from < 0 || to < 0 || from >= n || to >= n) return {};
  function shift<T>(xs: readonly T[], fill: T) {
    const out = d.steps.map((_, j) => xs[j] ?? fill);
    const [x] = out.splice(from, 1);
    out.splice(to, 0, x as T);
    return out;
  }
  return {
    steps: shift(d.steps, ""),
    stepTexts: shift(d.stepTexts, ""),
    stepPhotos: shift<number | null>(d.stepPhotos, null),
  };
}

export function restoreStep(
  d: AddDraft,
  i: number,
  r: RemovedStep,
): Partial<AddDraft> {
  if (d.steps.length >= MAX_STEPS) return {};
  const at = Math.min(i, d.steps.length);
  function put<T>(xs: readonly T[], x: T, fill: T) {
    const out = d.steps.map((_, j) => xs[j] ?? fill);
    out.splice(at, 0, x);
    return out;
  }
  return {
    steps: put(d.steps, r.step, ""),
    stepTexts: put(d.stepTexts, r.text, ""),
    stepPhotos: put<number | null>(d.stepPhotos, r.photo, null),
  };
}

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

const ideaNamed = (title: string) => GROUP_IDEAS.find((i) => i.name === title);

// «Har åpningstider» was a tick with no hours behind it (critique 2026-12-16,
// slice 6): it went until opening hours have a contract.
const PLACE_FEATURES = [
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

// The library photos a kind offers: a group's gallery keeps library keys.
const GROUP_THUMBS = GROUP_POOL.map((k) => libThumb(k));
function photoPool(kind: AddDraft["kind"]): ImageSourcePropType[] {
  return kind === "group" ? GROUP_THUMBS : PHOTO_POOL;
}

// A draft photo by index: the kind's pool first, then the phone's picks.
function draftPhoto(draft: AddDraft, i: number): ImageSourcePropType {
  const pool = photoPool(draft.kind);
  return i < pool.length
    ? pool[i]!
    : { uri: draft.ownPhotos[i - pool.length]! };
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
    stepTexts: draft.stepTexts,
    stepPhotos: draft.steps.map((_, i) => {
      const p = draft.stepPhotos[i];
      return p == null ? undefined : draftPhoto(draft, p);
    }),
    accessibility: draft.accessibility,
    // Only a group the viewer is still in (a copied one may not be).
    groupId: myGroups().some((g) => g.id === draft.groupId)
      ? draft.groupId
      : "",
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
  // Close the keyboard before the step changes, while its field is still
  // mounted (phone check 2026-12-16: dismissing after the commit found no
  // focused field, and the keyboard stayed over the next step).
  const goToStep = useCallback((to: number | ((i: number) => number)) => {
    Keyboard.dismiss();
    setStepIndex(to);
  }, []);
  // A step's keyboard closes with it (review 2026-11-18 O1: the numeric
  // keyboard from Fødselsdag stayed open on the next steps).
  // «Neste» on an unfinished step (Add review 2026-12-15): it stays
  // pressable, says what is missing in red above it, marks the field and
  // scrolls the step to its top, where the missing part starts.
  // Kept per step, so the next step starts calm.
  const [nudgedAt, setNudgedAt] = useState<string | null>(null);
  const nudgeKey = `s${stepIndex}`;
  const nudged = nudgedAt === nudgeKey;
  // A new listing starts calm: the nudge from one left on the menu does not
  // carry over (phone walk 2026-12-17: Sted opened with «Minst 3 tegn.» red
  // after Neste on an empty Gruppe).
  const [nudgeKind, setNudgeKind] = useState(draft.kind);
  if (nudgeKind !== draft.kind) {
    setNudgeKind(draft.kind);
    setNudgedAt(null);
  }
  const scrollRef = useRef<ScrollView>(null);
  const scrollY = useRef(0);
  // A section opened under the keyboard showed no change (critique
  // 2026-12-16): bring its top up under the header.
  const reveal = useCallback((node: View | null) => {
    const list = scrollRef.current as unknown as View | null;
    if (!node || !list) return;
    setTimeout(() => {
      list.measureInWindow((_x, listTop) => {
        node.measureInWindow((_nx, top) => {
          if (typeof top !== "number" || typeof listTop !== "number") return;
          scrollRef.current?.scrollTo({
            y: Math.max(0, scrollY.current + top - listTop - 16),
            animated: true,
          });
        });
      });
    }, 50);
  }, []);
  useEffect(() => {
    Keyboard.dismiss();
  }, [stepIndex]);
  const [submitted, setSubmitted] = useState(false);
  // The tab bar steps aside while a listing is being filled in
  // (src/lib/addFlow.ts); the chooser and the success page keep it.
  const flowOpen = !!draft.kind && !submitted;
  useEffect(() => {
    setAddFlowOpen(flowOpen);
  }, [flowOpen]);
  useEffect(() => () => setAddFlowOpen(false), []);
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
  const [askSave, setAskSave] = useState(false);
  // «Endre» on the last step opened this step (review PR-07, 0525): its
  // button and back return to the preview, not to the next or previous step.
  const [fromReview, setFromReview] = useState(false);
  // A Rediger or Importer request while a listing is being written asks
  // first (review 2026-12-19, Legg til #1: it replaced the draft).
  const [pendingSeed, setPendingSeed] = useState<SeedRequest | null>(null);
  const seed = (req: SeedRequest) => {
    const source = req.edit ? experienceById(req.edit) : undefined;
    if (!req.edit && req.link) {
      const start: AddDraft = { ...EMPTY_DRAFT, kind: "experience" };
      setDraft({ ...start, summary: req.link });
      setBaseline(start);
      setEditing(false);
    } else if (source) {
      const start = editOf(source);
      setDraft(start);
      setBaseline(start);
      setEditing(true);
    } else return;
    goToStep(0);
    setSubmitted(false);
    // Nothing from the listing before carries over (#2).
    setFromReview(false);
    setNudgedAt(null);
    setCreated({});
  };
  if (editKey && editKey !== seeded) {
    setSeeded(editKey);
    const dirty =
      !submitted &&
      !!draft.kind &&
      JSON.stringify(draft) !== JSON.stringify(baseline);
    if (dirty) setPendingSeed({ edit, link });
    else seed({ edit, link });
  }

  const steps = stepsFor(draft.kind);
  const step = steps[Math.min(stepIndex, steps.length - 1)] ?? "kind";
  const patch = (p: DraftPatch) => {
    // A pick closes the keyboard (critique 2026-12-16: it stayed up while
    // chips were picked, leaving about 500 px of the step).
    if (
      typeof p !== "function" &&
      Object.keys(p).some((k) => PICK_KEYS.has(k as keyof AddDraft))
    )
      Keyboard.dismiss();
    setDraft((d) => ({ ...d, ...(typeof p === "function" ? p(d) : p) }));
  };

  const reset = () => {
    setDraft(EMPTY_DRAFT);
    goToStep(0);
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
    goToStep(steps.indexOf("review"));
  };
  const editPart = (asked: StepKey) => {
    // Pris sits on the places step (critique 2026-12-16).
    const part = asked === "price" ? "frame" : asked;
    const i = steps.indexOf(part);
    if (i < 0) return;
    setFromReview(true);
    goToStep(i);
  };
  const back = () => {
    if (fromReview && step !== "review") return toReview();
    if (stepIndex > 0) return goToStep((i) => i - 1);
    if (JSON.stringify(draft) !== JSON.stringify(baseline)) {
      // A new listing can be kept as a draft (critique 2026-12-16,
      // slice 8); an edit of a published experience only asks to discard.
      if (editing) setAskDiscard(true);
      else setAskSave(true);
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
        onResume={() => {
          const d = takeAddDraft();
          if (!d?.kind) return;
          setDraft(d);
          setBaseline({ ...EMPTY_DRAFT, kind: d.kind });
          goToStep(firstOpenStep(d));
          setEditing(false);
          setFromReview(false);
        }}
        onPick={(kind) => {
          setDraft({ ...EMPTY_DRAFT, kind });
          setBaseline({ ...EMPTY_DRAFT, kind });
          goToStep(0);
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
    if (!isLast) return goToStep((i) => i + 1);
    if (draft.kind === "group") {
      setCreated(
        createGroup({
          name: draft.title,
          about: draft.summary,
          interests: draft.interests,
          area: draft.area ?? "Oslo",
          photos: draft.photos.map((i) =>
            i < GROUP_POOL.length
              ? GROUP_POOL[i]!
              : { uri: draft.ownPhotos[i - GROUP_POOL.length]! },
          ),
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
        street: draft.street,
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
            keyboardDismissMode="on-drag"
            onScroll={(e) => {
              scrollY.current = e.nativeEvent.contentOffset.y;
            }}
            scrollEventThrottle={32}
          >
            <RevealContext.Provider value={reveal}>
              <StepBody
                step={step}
                draft={draft}
                patch={patch}
                onEdit={editPart}
                nudged={nudged}
              />
            </RevealContext.Provider>
          </ScrollView>
        </FadeSwap>

        {/* No tab bar under the steps: the footer keeps the bottom inset. */}
        <StickyFooter safeBottom>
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
            // The one big moment of every flow, the same in all three
            // (critique 2026-12-16: only Publiser opplevelsen had it).
            variant={isLast ? "ember" : "ink"}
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
      <SaveDraftSheet
        visible={pendingSeed !== null}
        onStay={() => setPendingSeed(null)}
        onSave={() => {
          const req = pendingSeed;
          setPendingSeed(null);
          saveAddDraft(draft);
          if (req) setTimeout(() => seed(req), 240);
        }}
        onDiscard={() => {
          const req = pendingSeed;
          setPendingSeed(null);
          if (req) setTimeout(() => seed(req), 240);
        }}
      />
      <SaveDraftSheet
        visible={askSave}
        onStay={() => setAskSave(false)}
        onSave={() => {
          setAskSave(false);
          saveAddDraft(draft);
          setTimeout(leaveFirstStep, 240);
        }}
        onDiscard={() => {
          setAskSave(false);
          setTimeout(leaveFirstStep, 240);
        }}
      />
    </Screen>
  );
}

type SeedRequest = { edit?: string; link?: string };

// Draft fields set by a pick (chips, tiles, cards, steppers), never by
// typing: patching one closes the keyboard.
const PICK_KEYS = new Set<keyof AddDraft>([
  "category",
  "area",
  "photos",
  "ownPhotos",
  "season",
  "date",
  "startTime",
  "duration",
  "repeat",
  "paid",
  "access",
  "cancellation",
  "energy",
  "groupAccess",
]);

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

// A saved draft opens where it still needs something: the first step whose
// «Neste» would ask for more, or Se over when nothing is missing.
function firstOpenStep(d: AddDraft): number {
  const steps = stepsFor(d.kind);
  const open = steps.findIndex((s) => s !== "review" && advanceHint(s, d));
  return open >= 0 ? open : Math.max(0, steps.indexOf("review"));
}

const KIND_LABEL: Record<AddKind, string> = {
  place: "Sted",
  experience: "Opplevelse",
  group: "Gruppe",
};

function SaveDraftSheet({
  visible,
  onSave,
  onDiscard,
  onStay,
}: {
  visible: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onStay: () => void;
}) {
  const kept = useAddDraft() !== null;
  return (
    <Sheet visible={visible} onClose={onStay} title="Lagre som utkast?">
      <Text variant="label" weight="regular">
        {kept
          ? "Det erstatter utkastet du har fra før. Du finner det igjen under Legg til så lenge appen er åpen."
          : "Du finner det igjen under Legg til så lenge appen er åpen."}
      </Text>
      <View className="mt-1 gap-2">
        <Button label="Lagre utkast" variant="ink" onPress={onSave} />
        <Button label="Forkast" variant="danger" onPress={onDiscard} />
        <Button
          label="Fortsett å redigere"
          variant="secondary"
          onPress={onStay}
        />
      </View>
    </Sheet>
  );
}

// «Fortsett på utkastet» at the top of the menu, with its kind and name,
// and a way to delete it (asked first).
function DraftCard({
  draft,
  onResume,
}: {
  draft: AddDraft;
  onResume: () => void;
}) {
  const [askDelete, setAskDelete] = useState(false);
  if (!draft.kind) return null;
  const name = draft.title.trim() || "Uten navn";
  const line = `${KIND_LABEL[draft.kind]} · ${name}`;
  return (
    <>
      <View className="flex-row items-center gap-3 rounded-md border border-line bg-surface p-4">
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={`Fortsett på utkastet. ${line}`}
          onPress={onResume}
          className="flex-1"
          contentClassName="flex-row items-center gap-3"
        >
          <Icon name="document-text-outline" size="md" tone="ink" />
          <View className="flex-1">
            <Text variant="label" weight="semibold">
              Fortsett på utkastet
            </Text>
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {line}
            </Text>
          </View>
        </UIPressable>
        <IconButton
          icon="trash-outline"
          label="Slett utkastet"
          onPress={() => setAskDelete(true)}
        />
      </View>
      <Sheet
        visible={askDelete}
        onClose={() => setAskDelete(false)}
        title="Slette utkastet?"
      >
        <Text variant="label" weight="regular">
          Det kan ikke hentes tilbake.
        </Text>
        <View className="mt-1 gap-2">
          <Button
            label="Slett"
            variant="danger"
            onPress={() => {
              setAskDelete(false);
              setTimeout(clearAddDraft, 240);
            }}
          />
          <Button
            label="Avbryt"
            variant="secondary"
            onPress={() => setAskDelete(false)}
          />
        </View>
      </Sheet>
    </>
  );
}

function KindMenu({
  onPick,
  onResume,
}: {
  onPick: (k: AddKind) => void;
  onResume: () => void;
}) {
  const insets = useSafeAreaInsets();
  const saved = useAddDraft();
  // At large text each card stacks: its words over the full width, the
  // drawing under them, and the page scrolls (HIG review PHONE-01, 0837:
  // «Opplevelse» broke mid-word and the arrow was cut off).
  const large = useLargeText();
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
      // A place is suggested, not owned (spec §8 «Users can suggest real
      // places»; ownership is a separate claim): critique 2026-12-16, slice 6.
      hint: "Foreslå en kafé, en park eller et utsiktspunkt",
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
      <KindMenuBody scroll={large}>
        <Text variant="h1" className="pb-1">
          Hva vil du legge til?
        </Text>
        {saved ? <DraftCard draft={saved} onResume={onResume} /> : null}
        {rows.map((r) => (
          <UIPressable
            key={r.kind}
            accessibilityRole="button"
            accessibilityLabel={`${r.label}. ${r.hint}`}
            // Every kind opens its steps (user 2026-12-17: an experience
            // is step pages, not the short page).
            onPress={() => onPick(r.kind)}
            className={large ? undefined : "flex-1"}
            fill={!large}
            contentClassName={`${
              large ? "" : "flex-1 flex-row "
            }overflow-hidden rounded-md border border-line bg-surfaceMuted`}
            pressedScale={0.98}
          >
            <View
              className={
                large ? "z-10 gap-3 p-4" : "z-10 flex-1 justify-between p-4"
              }
            >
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
            <View
              className={large ? "items-end" : "w-1/2 items-end justify-end"}
            >
              <SceneView
                name={KIND_ART[r.kind].scene}
                on={KIND_ART[r.kind].on}
                style={large ? LARGE_KIND_ART : { width: "100%" }}
              />
            </View>
          </UIPressable>
        ))}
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
      </KindMenuBody>
    </View>
  );
}

/** A stacked card's drawing: as tall as a card's words, from the right. */
const LARGE_KIND_ART = { height: 140 } as const;

/** The kinds fill the screen at normal size; at large text they scroll. */
function KindMenuBody({
  scroll,
  children,
}: {
  scroll: boolean;
  children: ReactNode;
}) {
  return scroll ? (
    <ScrollView
      className="flex-1"
      contentContainerClassName="gap-3 px-gutter pb-6 pt-4"
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  ) : (
    <View className="flex-1 gap-3 px-gutter pb-6 pt-4">{children}</View>
  );
}

function StepBody({
  step,
  draft,
  patch,
  onEdit,
  nudged,
}: {
  step: StepKey;
  draft: AddDraft;
  patch: (p: DraftPatch) => void;
  onEdit: (step: StepKey) => void;
  nudged: boolean;
}) {
  const Shell = FullStep;
  const isPlace = draft.kind === "place";
  // The field «Neste» points at, once pressed on an unfinished step.
  const nameError =
    nudged && draft.title.trim().length < 3 ? "Minst 3 tegn." : undefined;
  const isGroup = draft.kind === "group";
  const [picker, setPicker] = useState(false);
  const [startFrom, setStartFrom] = useState(false);
  // «Annet tidspunkt» is open (A2): also for an edited experience whose
  // time is not one of the quick ones.
  const [customTime, setCustomTime] = useState(
    () => !!draft.startTime && !START_TIMES.includes(draft.startTime),
  );
  const [newItem, setNewItem] = useState("");
  const addItem = () => {
    const item = newItem.trim();
    if (item.length < 2) return;
    // Once each: a repeat gave two chips with one key, and Fjern took both
    // (#8).
    if (!draft.included.some((x) => foldText(x) === foldText(item)))
      patch({ included: [...draft.included, item] });
    setNewItem("");
  };
  // The return key says where it goes (HIG review CREATE-01, 0838): from a
  // name to the text under it, from a step to its description; a field
  // with nothing typed after it says «Ferdig» and puts the keyboard away.
  const summaryRef = useRef<TextInput>(null);
  const stepTextRefs = useRef<(TextInput | null)[]>([]);
  const fresh = useIsNewAccount();
  // «Betalt» picked before an amount is typed; a typed amount is paid too.
  const paid = draft.paid;
  const pickedPlace = draft.area
    ? places.find((p) => p.name === draft.area)
    : undefined;
  const pickedArea =
    draft.area && !pickedPlace
      ? AREAS.find((a) => a.name === draft.area)
      : undefined;
  switch (step) {
    case "about":
      if (isGroup)
        return (
          <Shell
            title="Om gruppen"
            subtitle="Hva heter gruppen, og hva gjør dere?"
          >
            {/* The ideas stay while the name is empty or still an idea's,
                so another one can be picked; typing a name is starting
                from scratch (critique 2026-12-16). */}
            {/* A host starts a new group from one they made (critique
                2026-12-16: duplicate existed only for experiences). */}
            {!draft.title && !draft.summary && createdGroups().length > 0 ? (
              <StartFromCard
                title="Start fra en tidligere gruppe"
                hint="Beskrivelsen, interessene og reglene blir fylt inn. Du gir den et nytt navn."
                onPress={() => setStartFrom(true)}
              />
            ) : null}
            <StartFromGroupSheet
              visible={startFrom}
              onClose={() => setStartFrom(false)}
              onPick={(g) => patch(groupCopyOf(g))}
            />
            {!draft.title || ideaNamed(draft.title) ? (
              <Field label="Start fra en idé">
                <IdeaTiles
                  ideas={GROUP_IDEAS}
                  picked={ideaNamed(draft.title)?.name}
                  onPick={(idea) => {
                    const was = ideaNamed(draft.title)?.interest;
                    patch({
                      title: idea.name,
                      interests: [
                        idea.interest,
                        ...draft.interests.filter(
                          (i) => i !== was && i !== idea.interest,
                        ),
                      ],
                    });
                  }}
                />
              </Field>
            ) : null}
            <Input
              label="Navn"
              clearable
              placeholder="F.eks. «Løpegjengen på Løkka»"
              value={draft.title}
              onChangeText={(t) => patch({ title: t })}
              maxLength={50}
              error={nameError}
              returnKeyType="next"
              onSubmitEditing={() => summaryRef.current?.focus()}
            />
            <Input
              label="Beskrivelse"
              placeholder="Hva gjør dere sammen?"
              inputRef={summaryRef}
              value={draft.summary}
              onChangeText={(t) => patch({ summary: t })}
              helper={`${draft.summary.length}/280`}
              multiline
              maxLength={280}
            />
            {/* Phase 18 (screen benchmark): the group's rules, in the
                creator's words; shown on the group page. With the text it
                belongs to (phone walk 2026-12-16: it sat under Flere valg
                on Se over, the only field there). */}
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
      return (
        <Shell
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
            <StartFromCard
              title="Start fra en tidligere opplevelse"
              hint="Det du skrev sist blir fylt inn. Du velger ny tid."
              onPress={() => setStartFrom(true)}
            />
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
            clearable
            placeholder={
              isPlace
                ? "F.eks. «Hemmelig takterrasse»"
                : "F.eks. «Kaffekurs: Latte art for nybegynnere»"
            }
            value={draft.title}
            onChangeText={(t) => patch({ title: t })}
            maxLength={60}
            error={nameError}
            returnKeyType="next"
            onSubmitEditing={() => summaryRef.current?.focus()}
          />
          {/* Kategori as tiles with the category's drawing (user
              2026-12-16), then every other kind or one of your own (A2). */}
          <Field label="Kategori">
            <CategoryTiles
              common={isPlace ? PLACE_CATEGORIES : EXPERIENCE_CATEGORIES}
              kinds={isPlace ? placeKinds() : undefined}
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
            inputRef={summaryRef}
          />
          {!isPlace ? (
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
          {!isPlace ? (
            <GroupField
              value={draft.groupId}
              onChange={(id) => patch({ groupId: id })}
            />
          ) : null}
        </Shell>
      );

    case "topic":
      return (
        <Shell
          title="Hva samles dere om?"
          subtitle="Velg én eller flere interesser."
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
              line={placeLine(draft)}
            />
          ) : null}
          {/* One area control in all three flows (critique 2026-12-16:
              the 48 chips took several screens here, one row on
              Opplevelse). */}
          <AreaField
            label="Område"
            value={draft.area}
            onChange={(name) => patch({ area: name })}
          />
          {isPlace ? (
            <Input
              label="Adresse"
              placeholder="F.eks. «Thorvald Meyers gate 12»"
              helper="Valgfritt"
              value={draft.street}
              onChangeText={(t) => patch({ street: t })}
              maxLength={80}
              autoComplete="street-address"
              returnKeyType="done"
            />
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
          {/* Hvor stays short (phone check of 0792: the 48 area chips took
              several screens; of 0804: they pushed Flere valg far down):
              one row opening them, on the steps too. */}
          <AreaField
            value={draft.area}
            onChange={(name) => patch({ area: name })}
          />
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
              returnKeyType="done"
            />
          </MoreOptions>
          {/* At an area nothing is known about access, so the page leaves
              Tilgjengelighet out unless the host ticks it here (user
              2026-12-17); a place brings its own. */}
          {draft.area && !pickedPlace ? (
            <MoreOptions
              names={["Tilgjengelighet"]}
              filled={draft.accessibility.length > 0}
            >
              <Field label="Tilgjengelighet">
                <View className="flex-row flex-wrap gap-2">
                  {ACCESSIBILITY_OPTIONS.map((a) => (
                    <Chip
                      key={a}
                      role="checkbox"
                      label={a}
                      selected={draft.accessibility.includes(a)}
                      onPress={() =>
                        patch({ accessibility: toggle(draft.accessibility, a) })
                      }
                    />
                  ))}
                </View>
              </Field>
            </MoreOptions>
          ) : null}
        </Shell>
      );

    case "photos": {
      // One photo step in every flow (critique 2026-12-16): your own
      // photos first, the library folded under «Eksempelbilder» for when
      // you have none yet; one photo is enough.
      const pool = photoPool(draft.kind);
      const tile = (src: ImageSourcePropType, i: number, label: string) => {
        const pos = draft.photos.indexOf(i);
        return (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={label}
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
            {/* Its blurred preview paints at once, so the grid holds its
                shape while the photos decode (0471). */}
            <LoadingImage
              source={src}
              thumb
              contentFit="cover"
              style={{ aspectRatio: 1, width: "100%", borderRadius: 8 }}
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
      };
      return (
        <Shell
          title={isPlace ? "Vis det frem" : "Bilder"}
          subtitle="Legg til minst ett bilde. Første bilde blir hovedbildet."
        >
          <View className="flex-row flex-wrap gap-2">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Legg til bilde fra telefonen"
              onPress={() => {
                void pickGalleryPhoto().then((r) => {
                  if (r.status === "picked") {
                    const i = pool.length + draft.ownPhotos.length;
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
            {draft.ownPhotos.map((uri, j) =>
              tile({ uri }, pool.length + j, `Ditt bilde ${j + 1}`),
            )}
          </View>
          <MoreOptions
            title="Eksempelbilder"
            names={["Til du har egne bilder"]}
            filled={draft.photos.some((i) => i < pool.length)}
          >
            <View className="flex-row flex-wrap gap-2">
              {pool.map((src, i) => tile(src, i, `Bilde ${i + 1}`))}
            </View>
          </MoreOptions>
          {draft.photos.length > 1 ? (
            <PhotoOrder
              photos={draft.photos}
              sourceOf={(i) => draftPhoto(draft, i)}
              onChange={(photos) => patch({ photos })}
            />
          ) : null}
        </Shell>
      );
    }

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
          <QuickDate value={draft.date} onChange={(d) => patch({ date: d })} />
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
          <MoreOptions
            names={["Gjentas"]}
            filled={draft.repeat !== EMPTY_DRAFT.repeat}
          >
            <Field label="Gjentas">
              <Segmented
                label="Gjentas"
                options={REPEATS}
                index={Math.max(0, REPEATS.indexOf(draft.repeat as never))}
                onChange={(i) => patch({ repeat: REPEATS[i] ?? draft.repeat })}
              />
            </Field>
          </MoreOptions>
        </Shell>
      );

    case "frame":
      return (
        <Shell
          title="Plasser og pris"
          subtitle="Hvor mange, hvem som kan bli med, og hva det koster."
        >
          <Field label="Kapasitet">
            <CountStepper
              label="Kapasitet"
              unit="plasser"
              presets={CAPACITY_PRESETS}
              value={draft.capacity}
              onChange={(t) => patch({ capacity: t })}
              error={
                nudged && !capacityOk(draft)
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
          {/* Gratis or Betalt first, the amount only for Betalt (Add review
              2026-12-15: «leave it empty if free» was the only way to say
              free). */}
          <Field label="Pris">
            <Segmented
              label="Pris"
              options={PRICE_KINDS}
              index={paid ? 1 : 0}
              onChange={(i) =>
                patch(i === 1 ? { paid: true } : { paid: false, price: "" })
              }
            />
            {paid ? (
              <Input
                label="Pris per person"
                placeholder="F.eks. 350"
                keyboardType="number-pad"
                value={draft.price}
                error={
                  nudged && !canAdvance("price", draft)
                    ? "Skriv beløpet i kroner."
                    : undefined
                }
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
              onMove={(from, to) => patch((d) => moveStep(d, from, to))}
              onRemove={(i) => {
                const removed: RemovedStep = {
                  step: draft.steps[i] ?? "",
                  text: draft.stepTexts[i] ?? "",
                  photo: draft.stepPhotos[i] ?? null,
                };
                patch({
                  steps: draft.steps.filter((_, j) => j !== i),
                  stepTexts: draft.stepTexts.filter((_, j) => j !== i),
                  stepPhotos: draft.stepPhotos.filter((_, j) => j !== i),
                });
                // A step with something in it can be put back (HIG review
                // CREATE-11, 0840); an empty one just goes.
                if (removed.step || removed.text || removed.photo)
                  showToast({
                    title: `Steg ${i + 1} er fjernet`,
                    icon: "trash-outline",
                    action: {
                      label: "Angre",
                      onPress: () => patch((d) => restoreStep(d, i, removed)),
                    },
                  });
              }}
              renderField={(i) => (
                <View className="gap-2">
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
                    returnKeyType="next"
                    onSubmitEditing={() => stepTextRefs.current[i]?.focus()}
                  />
                  {/* The step's text on the page (user 2026-12-17: every
                      detail the page shows). */}
                  <Input
                    label={`Beskrivelse av steg ${i + 1}`}
                    placeholder="Hva skjer i dette steget?"
                    inputRef={(r) => {
                      stepTextRefs.current[i] = r;
                    }}
                    value={draft.stepTexts[i] ?? ""}
                    onChangeText={(t) => {
                      const texts = draft.steps.map(
                        (_, j) => draft.stepTexts[j] ?? "",
                      );
                      texts[i] = t;
                      patch({ stepTexts: texts });
                    }}
                    helper={`Valgfritt · ${(draft.stepTexts[i] ?? "").length}/200`}
                    multiline
                    maxLength={200}
                  />
                  <StepPhotoRow
                    step={i}
                    draft={draft}
                    onChange={(p) => {
                      const next = draft.steps.map(
                        (_, j) => draft.stepPhotos[j] ?? null,
                      );
                      next[i] = p;
                      patch({ stepPhotos: next });
                    }}
                    onAdd={(uri) => {
                      const idx =
                        photoPool(draft.kind).length + draft.ownPhotos.length;
                      const next = draft.steps.map(
                        (_, j) => draft.stepPhotos[j] ?? null,
                      );
                      next[i] = idx;
                      patch({
                        ownPhotos: [...draft.ownPhotos, uri],
                        stepPhotos: next,
                      });
                    }}
                  />
                </View>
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
                  returnKeyType="done"
                  onSubmitEditing={addItem}
                />
              </View>
              <View className="pb-1">
                <Button
                  label="Legg til"
                  variant="secondary"
                  disabled={newItem.trim().length < 2}
                  onPress={addItem}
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

    case "review":
      return <ReviewStep draft={draft} patch={patch} onEdit={onEdit} />;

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
  patch,
  onEdit,
}: {
  draft: AddDraft;
  patch: (p: Partial<AddDraft>) => void;
  onEdit: (step: StepKey) => void;
}) {
  if (draft.kind === "experience") {
    return <ExperiencePreview draft={draft} onEdit={onEdit} />;
  }
  return <SummaryReview draft={draft} patch={patch} onEdit={onEdit} />;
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
      title="Se over"
      subtitle="Slik ser andre opplevelsen. Trykk Endre for å rette noe."
    >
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
  patch,
  onEdit,
}: {
  draft: AddDraft;
  patch: (p: Partial<AddDraft>) => void;
  onEdit: (step: StepKey) => void;
}) {
  const isGroup = draft.kind === "group";
  const photos = draft.photos.map((i) => draftPhoto(draft, i));
  const area = areaNameLabel(draft.area ?? "");
  // One title on every flow's last step (critique 2026-12-16), and each
  // review shaped like the page others will open.
  return (
    <Shell
      title="Se over"
      subtitle={`Slik ser andre ${isGroup ? "gruppen" : "stedet"}. Trykk Endre for å rette noe.`}
    >
      {isGroup ? (
        <>
          {/* The group page: its name in the header, the gallery, the
              description, the interests and who is in it. */}
          <View className="gap-3">
            <Text variant="h1" accessibilityRole="header">
              {draft.title}
            </Text>
            {photos.length > 0 ? (
              <Gallery photos={photos} height={200} label={draft.title} />
            ) : null}
            <EditLinks
              links={[{ label: "bildene", onPress: () => onEdit("photos") }]}
            />
            {draft.summary ? (
              <Text variant="caption" tone="muted">
                {draft.summary}
              </Text>
            ) : null}
            {draft.interests.length > 0 ? (
              <View className="flex-row flex-wrap gap-2">
                {draft.interests.map((t) => (
                  <Chip key={t} label={t} size="sm" />
                ))}
              </View>
            ) : null}
            <Text variant="caption" tone="muted">
              {`${membersLabel(1)} · ${area}`}
            </Text>
          </View>
          <EditLinks
            links={[
              { label: "teksten", onPress: () => onEdit("about") },
              { label: "interessene", onPress: () => onEdit("topic") },
              { label: "området", onPress: () => onEdit("where") },
            ]}
          />
          {/* Hvem kan bli med is chosen here, on Se over (critique
              2026-12-16): it was a step of its own. */}
          <Field label="Hvem kan bli med?">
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
          </Field>
          {/* The rules as the group page shows them; written on Om
              gruppen. */}
          {draft.groupRules.trim() ? (
            <View className="gap-1">
              <Text variant="label" weight="semibold">
                Regler
              </Text>
              <Text variant="label" weight="regular">
                {draft.groupRules.trim()}
              </Text>
              <EditLinks
                links={[{ label: "reglene", onPress: () => onEdit("about") }]}
              />
            </View>
          ) : null}
        </>
      ) : (
        <>
          {/* The place page: the gallery, then its centred title block
              with small grey tags. What was picked under Detaljer is
              among the tags (phone sweep 2026-11-26), in its own order. */}
          {photos.length > 0 ? (
            <HeroGallery title={draft.title} photos={photos} />
          ) : null}
          <EditLinks
            links={[{ label: "bildene", onPress: () => onEdit("photos") }]}
          />
          <View className="items-center gap-3 px-2">
            <Text
              variant="display"
              weight="semibold"
              className="text-center"
              accessibilityRole="header"
            >
              {draft.title}
            </Text>
            {draft.summary ? (
              <Text
                variant="label"
                weight="regular"
                tone="muted"
                className="text-center"
              >
                {draft.summary}
              </Text>
            ) : null}
            <View className="mt-1 flex-row flex-wrap justify-center gap-2">
              {[draft.category ?? "", area, ...draft.features]
                .filter(Boolean)
                .map((c, i) => (
                  <View
                    key={`${i}-${c}`}
                    className="rounded-sm bg-surfaceMuted px-2 py-1"
                  >
                    <Text variant="caption" weight="medium" tone="muted">
                      {c}
                    </Text>
                  </View>
                ))}
            </View>
          </View>
          {draft.street.trim() ? (
            <View className="flex-row items-center gap-2">
              <Icon name="location" size="sm" tone="ink" />
              <Text variant="label" className="flex-1">
                {placeLine(draft)}
              </Text>
            </View>
          ) : null}
          <EditLinks
            links={[
              { label: "teksten", onPress: () => onEdit("about") },
              { label: "området", onPress: () => onEdit("where") },
            ]}
          />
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
  const doneRef = useFocusOnMount();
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
          <Text
            variant="label"
            weight="semibold"
            tone="success"
            // Said as the page swaps in (HIG review CREATE-14, 0841).
            accessibilityLiveRegion="polite"
            ref={doneRef}
          >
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

// A place's address line: «Gate 12, Område», or the area alone.
function placeLine(d: AddDraft): string {
  const area = d.area ? areaNameLabel(d.area) : "";
  const street = d.street.trim();
  return street && area ? `${street}, ${area}` : street || area;
}

// The «Start fra en tidligere …» row, for experiences and groups.
function StartFromCard({
  title,
  hint,
  onPress,
}: {
  title: string;
  hint: string;
  onPress: () => void;
}) {
  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityHint="Fyller inn fra en du har laget før"
      onPress={onPress}
      contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-4"
      pressedScale={0.99}
    >
      <View className="h-10 w-10 items-center justify-center rounded-full bg-surfaceMuted">
        <Icon name="copy-outline" size="md" tone="ink" />
      </View>
      <View className="flex-1">
        <Text variant="label" weight="semibold">
          {title}
        </Text>
        <Text variant="caption" tone="muted">
          {hint}
        </Text>
      </View>
      <Icon name="chevron-forward" size="md" tone="muted" />
    </UIPressable>
  );
}

// «Start fra en tidligere gruppe»: what the group says, not its name (two
// groups with one name read as the same group) or photos (picked again).
function groupCopyOf(g: MockGroup): Partial<AddDraft> {
  const access = g.chatId ? chatById(g.chatId)?.access : undefined;
  return {
    summary: g.about,
    interests: g.interests.flatMap((id) => {
      const i = interestById(id);
      return i ? [i.label] : [];
    }),
    groupRules: g.rules ?? "",
    ...(access ? { groupAccess: access } : {}),
  };
}

function StartFromGroupSheet({
  visible,
  onClose,
  onPick,
}: {
  visible: boolean;
  onClose: () => void;
  onPick: (g: MockGroup) => void;
}) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Start fra en tidligere">
      <View className="gap-2">
        {createdGroups().map((g) => (
          <UIPressable
            key={g.id}
            accessibilityRole="button"
            accessibilityLabel={g.name}
            onPress={() => {
              onClose();
              onPick(g);
            }}
            contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-3"
            pressedScale={0.99}
          >
            <Image
              source={smallImage(g.cover)}
              contentFit="cover"
              style={{ width: 48, height: 48, borderRadius: 8 }}
              accessible={false}
            />
            <Text
              variant="label"
              weight="semibold"
              numberOfLines={1}
              className="flex-1"
            >
              {g.name}
            </Text>
          </UIPressable>
        ))}
      </View>
    </Sheet>
  );
}

// "Start fra en tidligere opplevelse": the copy, with the photos that are
// in the pool and the place (or area) it happened in.
function copyOf(e: MockExperience): AddDraft {
  const place = e.placeId ? places.find((p) => p.id === e.placeId) : undefined;
  return withStepPhotos(
    draftCopyOf(e, {
      area: place?.name ?? areaFor(e.meetingPoint.coord),
      ...draftPhotosOf(e.photos),
    }),
    e,
  );
}

// Rediger: the same fields, and the date and time of its next session.
function editOf(e: MockExperience): AddDraft {
  const place = e.placeId ? places.find((p) => p.id === e.placeId) : undefined;
  return withStepPhotos(
    draftFromExperience(e, {
      area: place?.name ?? areaFor(e.meetingPoint.coord),
      ...draftPhotosOf(e.photos),
      next: sessionsFor(e)[0]?.start ?? null,
    }),
    e,
  );
}

// A step whose photo is not the listing's photo in turn kept its own: find
// it in the pool or the phone's picks (adding it there), else null.
export function withStepPhotos(d: AddDraft, e: MockExperience): AddDraft {
  const own = [...d.ownPhotos];
  const n = e.photos.length;
  const stepPhotos = e.itinerary.map((s, i) => {
    if (n > 0 && s.photo === e.photos[i % n]) return null;
    const p = PHOTO_POOL.indexOf(s.photo);
    if (p >= 0) return p;
    const src = s.photo as { uri?: string } | null;
    if (src && typeof src === "object" && src.uri) {
      const j = own.indexOf(src.uri);
      if (j >= 0) return PHOTO_POOL.length + j;
      own.push(src.uri);
      return PHOTO_POOL.length + own.length - 1;
    }
    return null;
  });
  return { ...d, ownPhotos: own, stepPhotos };
}

// A step's photo (user 2026-12-17: «match the images or add to each step»):
// one of the listing's own photos, or a new one from the phone. Nothing
// picked = the listing's photos in turn; the picked one again clears it.
function StepPhotoRow({
  step,
  draft,
  onChange,
  onAdd,
}: {
  step: number;
  draft: AddDraft;
  onChange: (photo: number | null) => void;
  onAdd: (uri: string) => void;
}) {
  const picked = draft.stepPhotos[step] ?? null;
  // The listing's photos, then a step-only one picked from the phone.
  const choices =
    picked != null && !draft.photos.includes(picked)
      ? [...draft.photos, picked]
      : draft.photos;
  return (
    <View className="gap-2">
      <Text variant="label" weight="medium">
        {`Bilde til steg ${step + 1}`}
      </Text>
      {/* A step field may still have focus: "handled" lets the first tap
          pick a photo instead of only closing that field (phone check of
          0831: the first tap after the keyboard closed was lost). */}
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Legg til bilde til steg ${step + 1} fra telefonen`}
          onPress={() => {
            void pickGalleryPhoto().then((r) => {
              if (r.status === "picked") onAdd(r.uri);
              else if (r.status === "unavailable")
                showToast({
                  title: "Fikk ikke åpnet bildene på telefonen",
                  icon: "alert-circle-outline",
                });
            });
          }}
        >
          <View
            className="items-center justify-center rounded-sm border border-dashed border-line"
            style={{ width: 64, height: 64 }}
          >
            <Icon name="camera-outline" size="md" />
          </View>
        </Pressable>
        {choices.map((p, k) => {
          const on = picked === p;
          return (
            <Pressable
              key={p}
              accessibilityRole="radio"
              accessibilityLabel={`Bilde ${k + 1} til steg ${step + 1}`}
              accessibilityState={{ checked: on }}
              onPress={() => onChange(on ? null : p)}
            >
              {/* Picked: a thick ink ring and a tick, so it reads at a
                  glance (phone check of 0831: a 2 px ring was missed). */}
              <View
                className={
                  on
                    ? "rounded-sm border-4 border-ink"
                    : "rounded-sm border-4 border-transparent"
                }
              >
                <LoadingImage
                  source={draftPhoto(draft, p)}
                  thumb
                  contentFit="cover"
                  style={{ width: 56, height: 56, borderRadius: 4 }}
                />
              </View>
              {on ? (
                <View className="absolute right-1 top-1 h-6 w-6 items-center justify-center rounded-full bg-ink">
                  <Icon name="checkmark" size="sm" tone="onInk" />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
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

// The area as one row in every flow: the area chips open in a sheet with a
// search on top, one pick closes it. A picked place (not an area) shows as
// not chosen here; the place shows in the preview above.
function AreaField({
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
    <View className="gap-2">
      <Text variant="label">{label}</Text>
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
      <Sheet visible={open} onClose={close} title="Velg område">
        <View className="gap-4">
          <SearchBar
            autoCapitalize="none"
            placeholder="Søk etter område"
            accessibilityLabel="Søk etter område"
            value={query}
            onChangeText={setQuery}
            maxLength={40}
          />
          <AreaChips
            value={area}
            query={query}
            hitsLabel="Treff"
            onChange={(a) => {
              onChange(a.name);
              close();
            }}
          />
        </View>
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

// A step on its own page: the title, then its questions with room between
// them (user 2026-12-16: the fields ran together at the title's gap).
function FullStep({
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

// The group an experience belongs to (user 2026-12-17: the page's Gruppe
// row). Only the viewer's own groups, and only when there is one; the same
// pick again clears it.
function GroupField({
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
          selected ? "border-ink bg-ink" : "border-edge"
        }`}
      />
    </Pressable>
  );
}

// The experience's date (critique 2026-12-16): the coming week as chips,
// the calendar only behind «Annen dato».
function QuickDate({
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
      return { iso, label };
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
