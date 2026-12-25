import { type IconName, type PinGlyphName } from "@/components/ui";
import { interestById } from "@/fixtures/catalog/interests";
import { getMyProfile } from "@/lib/myProfile";
import { myGroups } from "@/lib/groupMembership";
import {
  CANCELLATION_OPTIONS,
  CHAT_ACCESS_LABEL,
  DURATION_OPTIONS,
  ENERGY_LEVELS,
  EXPERIENCE_LANGUAGES,
  EXPERIENCE_VIBES,
  experiences,
  places,
  REPEAT_OPTIONS,
  type MockChatAccess,
} from "@/fixtures";
import { type NewExperienceInput } from "@/fixtures/created";
import { libThumb, type LibraryKey } from "@/fixtures/images";

import { type AddDraft } from "./types";
import { type Choice, type Idea } from "./controls";

import type { PhotoSource } from "@/fixtures/photoSource";
// Bundled sample art reused as the demo photo pool (MOCK — no media contract).
export const PHOTO_POOL = experiences.flatMap((e) => e.photos).slice(0, 9);

// A group's gallery uses library photos (groups store library keys).
export const GROUP_POOL: LibraryKey[] = [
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
export const GROUP_ACCESS: {
  value: MockChatAccess;
  title: string;
  hint: string;
}[] = [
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

export const MAX_STEPS = 5;

// A change to the draft, or one worked out from the draft as it is then (an
// «Angre» that runs seconds later must not undo what was typed since).
export type DraftPatch =
  | Partial<AddDraft>
  | ((d: AddDraft) => Partial<AddDraft>);

export type RemovedStep = { step: string; text: string; photo: number | null };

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
export const GROUP_IDEAS: Idea[] = (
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

export const ideaNamed = (title: string) =>
  GROUP_IDEAS.find((i) => i.name === title);

// «Har åpningstider» was a tick with no hours behind it (critique 2026-12-16,
// slice 6): it went until opening hours have a contract.
export const PLACE_FEATURES = [
  "Rullestolvennlig",
  "Nær kollektivtransport",
  "Parkering tilgjengelig",
];

export const START_TIMES = ["10:00", "14:00", "18:00", "20:00"];

// Each question's own control (user 2026-12-16): the choices with the icon
// and line their card or tile shows.
// Shown with the full stop, as the steppers below show a time (DESIGN_SYSTEM
// Numbers: «kl. 12.00»); the stored value stays HH:MM.
export const START_CHOICES: Choice[] = [
  {
    value: "10:00",
    title: "10.00",
    hint: "Formiddag",
    icon: "partly-sunny-outline",
  },
  {
    value: "14:00",
    title: "14.00",
    hint: "Ettermiddag",
    icon: "sunny-outline",
  },
  {
    value: "18:00",
    title: "18.00",
    hint: "Tidlig kveld",
    icon: "cloudy-night-outline",
  },
  { value: "20:00", title: "20.00", hint: "Kveld", icon: "moon-outline" },
];

export const ACCESS_CHOICES: Choice[] = [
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

export const VIBE_ICONS: Record<string, IconName> = {
  Rolig: "leaf-outline",
  Lærerikt: "school-outline",
  Sosialt: "people-outline",
  "Hands-on": "hand-left-outline",
  Koselig: "cafe-outline",
  Kreativt: "color-palette-outline",
};

export const FEATURE_ICONS: Record<string, IconName> = {
  Rullestolvennlig: "accessibility-outline",
  "Nær kollektivtransport": "bus-outline",
  "Parkering tilgjengelig": "car-outline",
};

export const SEASON_CHOICES: Choice[] = [
  { value: "Hele året", icon: "calendar-outline" },
  { value: "Sommer", icon: "sunny-outline" },
  { value: "Vinter", icon: "snow-outline" },
];

export const CAPACITY_PRESETS = [4, 8, 12, 20];

// A2 (phone review 2026-12-15): any other time, in 15-minute steps.
export const OTHER_TIME = "Annet tidspunkt";

// The library photos a kind offers: a group's gallery keeps library keys.
const GROUP_THUMBS = GROUP_POOL.map((k) => libThumb(k));

export function photoPool(kind: AddDraft["kind"]): PhotoSource[] {
  return kind === "group" ? GROUP_THUMBS : PHOTO_POOL;
}

// A draft photo by index: the kind's pool first, then the phone's picks.
export function draftPhoto(draft: AddDraft, i: number): PhotoSource {
  const pool = photoPool(draft.kind);
  return i < pool.length
    ? pool[i]!
    : { uri: draft.ownPhotos[i - pool.length]! };
}

// An experience's photos back into draft indexes: pool photos by their
// place in the pool, picked ones (a file uri) after it.
export function draftPhotosOf(photos: readonly PhotoSource[]) {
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
export const DURATIONS = DURATION_OPTIONS;

export const REPEATS = REPEAT_OPTIONS;

export const CANCELLATION = CANCELLATION_OPTIONS;

export const VIBES = EXPERIENCE_VIBES;

export const ENERGY = ENERGY_LEVELS;

export const LANGUAGES = EXPERIENCE_LANGUAGES;

export const PRICE_KINDS = ["Gratis", "Betalt"] as const;

// Places a host could pick for an experience (MOCK — no ownership model).
export const HOST_PLACES = places.slice(0, 2);

export const toggle = (list: string[], v: string) =>
  list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

export const MONTHS = [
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

export const WEEKDAYS = [
  "Søndag",
  "Mandag",
  "Tirsdag",
  "Onsdag",
  "Torsdag",
  "Fredag",
  "Lørdag",
];

export function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y ?? 0, (m ?? 1) - 1, d ?? 1);
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()}. ${MONTHS[date.getMonth()]}`;
}

// The Add flows, per the design (PDF p10–p12). "Hva vil du legge til?" offers
/** What an experience draft publishes as: the preview builds the page from
 *  this, and publishing saves the same thing (review PR-07, 0525). */
export function experienceInput(draft: AddDraft): NewExperienceInput {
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
