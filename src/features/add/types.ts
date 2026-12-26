// Local draft shape for the Add flows (PDF p10–p12, Gruppe added 2026-11-06). DEMO-ONLY: nothing here
// maps to a canonical entity, DTO, or publish/moderation/pricing/capacity rule
// (BLOCKED_NOT_V22_CERTIFIED / BLOCKED_CONTRACT_GAP). All state is in-memory and
// discarded on reload — there is no backend to submit or publish to.

import type { MockChatAccess, MockExperience } from "@/fixtures";
import { interestById, interestForLabel } from "@/fixtures/catalog/interests";
import { clockValue, isoDay } from "@/lib/dates";

// The Add menu (PDF p10 "Hva vil du legge til?") offers Sted and Opplevelse;
// Gruppe was added by the founder (2026-11-06).
export type AddKind = "place" | "experience" | "group";

export type AddDraft = {
  kind: AddKind | null;
  title: string;
  summary: string;
  category: string | null;
  // Place: chosen Oslo area. Experience: a place name or "Annet sted: <area>".
  area: string | null;
  // Place: the street address, optional and as typed (critique 2026-12-16:
  // an area alone can't place a café). No geocoding: BLOCKED_CONTRACT_GAP.
  street: string;
  meetingPoint: string;
  // Indexes into the demo photo pool (bundled sample art); first = hovedbilde.
  // Indexes from the pool's length on are `ownPhotos` (A3).
  photos: number[];
  // Photos picked from the phone (A3, phone review 2026-12-15): file uris that
  // stay on the phone and in memory; nothing is uploaded
  // (BLOCKED_CONTRACT_GAP: no media upload contract).
  ownPhotos: string[];
  // Place "Detaljer" (p11).
  features: string[];
  season: string;
  // Experience "Når skjer det?" (p11).
  date: string | null; // ISO yyyy-mm-dd
  startTime: string | null;
  duration: string;
  repeat: string;
  // Experience "Rammene" (p12).
  capacity: string;
  // Betalt chosen on Pris (critique 2026-12-16: Betalt with no amount
  // published as Gratis); the amount is `price`.
  paid: boolean;
  price: string;
  access: string;
  cancellation: string;
  // Experience "Sett stemningen" (p12).
  vibes: string[];
  energy: string | null;
  languages: string[];
  // Experience "Plan" (optional; feeds the page's "Hva er inkludert" row and
  // "Hva dere skal gjøre" section).
  included: string[];
  steps: string[];
  // What happens in each step, by the same index (optional; user 2026-12-17:
  // the wizard covers what the experience page shows).
  stepTexts: string[];
  // Each step's photo by the same index: a draft photo index (the pool, then
  // ownPhotos), or null for the listing's photos in turn (user 2026-12-17).
  stepPhotos: (number | null)[];
  // Experience: the viewer's group it belongs to ("" = none), so its page
  // shows the Gruppe row and the group lists it (user 2026-12-17).
  groupId: string;
  // Experience at an area: Tilgjengelighet the host ticks (a place has its
  // own; user 2026-12-17).
  accessibility: string[];
  // Group: interests and who can join.
  interests: string[];
  groupAccess: MockChatAccess;
  // Phase 18: the group's rules in its creator's words (optional).
  groupRules: string;
};

export const EMPTY_DRAFT: AddDraft = {
  kind: null,
  title: "",
  summary: "",
  category: null,
  area: null,
  street: "",
  meetingPoint: "",
  photos: [],
  ownPhotos: [],
  features: [],
  season: "Hele året",
  date: null,
  startTime: null,
  duration: "2 timer",
  repeat: "Gjentas ikke",
  capacity: "",
  paid: false,
  price: "",
  access: "Alle",
  cancellation: "Gratis frem til 24 t før",
  vibes: [],
  energy: null,
  languages: ["Norsk"],
  included: [],
  steps: [],
  stepTexts: [],
  stepPhotos: [],
  groupId: "",
  accessibility: [],
  interests: [],
  groupAccess: "open",
  groupRules: "",
};

export type StepKey =
  | "kind"
  | "about"
  | "where"
  | "photos"
  | "details"
  | "when"
  | "frame"
  // Gratis or Betalt, the price and refunds (A2: its own step).
  | "price"
  | "mood"
  | "plan"
  | "access"
  // A group's interests (A2: off «Om gruppen», which kept the whole picker).
  | "topic"
  | "review";

// Step order per the design: place 5 steps (p10–p11), experience 7 (p11–p12)
// plus the optional "plan" step (what's included, what you'll do), group 5.
// An experience is step pages, never one page (user 2026-12-17).
export function stepsFor(kind: AddKind | null): StepKey[] {
  if (kind === "place")
    return ["about", "where", "photos", "details", "review"];
  // Required first, then the optional-feeling ones (critique 2026-12-16):
  // photos follow Hvor; places and price share one step.
  if (kind === "experience")
    return [
      "about",
      "when",
      "where",
      "photos",
      "frame",
      "mood",
      "plan",
      "review",
    ];
  if (kind === "group")
    // Hvem kan bli med sits on Se over (critique 2026-12-16): 5 steps.
    return ["about", "topic", "where", "photos", "review"];
  return ["kind"];
}

/** Photos a kind needs: a group shows a gallery, so at least two. */
// One photo in every flow (critique 2026-12-16: a group's two was our own
// choice in 0242, not a spec rule).
export const minPhotos = (_kind: AddKind | null) => 1;

// Kalender "Rediger" opens the experience flow pre-filled with everything
// the experience says: what a copy keeps (place, photos, vibes, frame, plan)
// plus when it next happens (review 2026-11-18 JR5: date, place, vibes and
// photos were empty). The category too (0464): without it Kategori was
// empty and Neste stayed disabled on the first step.
export function draftFromExperience(
  e: Parameters<typeof draftCopyOf>[0],
  extra: {
    area: string | null;
    photos: number[];
    ownPhotos?: string[];
    next: Date | null;
  },
): AddDraft {
  return {
    ...draftCopyOf(e, extra),
    date: extra.next ? isoDay(extra.next) : null,
    startTime: extra.next ? clockValue(extra.next) : null,
  };
}

// "Start fra en tidligere opplevelse" (Phase 16, after the section benchmark:
// Meetup copies an event, Airbnb duplicates a listing): a new draft with what
// one of your experiences says, except when it happens, so the host only
// picks a new time. `photos` are indexes into the wizard's pool, `area` the
// place or area it happened in.
export function draftCopyOf(
  e: Pick<
    MockExperience,
    | "title"
    | "about"
    | "category"
    | "meetingPoint"
    | "duration"
    | "repeat"
    | "capacity"
    | "priceNok"
    | "access"
    | "cancellation"
    | "vibes"
    | "energy"
    | "energyUnset"
    | "languages"
    | "included"
    | "itinerary"
    | "groupId"
    | "accessibility"
    | "interestId"
  >,
  extra: { area: string | null; photos: number[]; ownPhotos?: string[] },
): AddDraft {
  return {
    ...EMPTY_DRAFT,
    kind: "experience",
    title: e.title,
    summary: e.about,
    category: e.category,
    area: extra.area,
    meetingPoint: e.meetingPoint.name === extra.area ? "" : e.meetingPoint.name,
    photos: extra.photos,
    ownPhotos: extra.ownPhotos ?? [],
    duration: e.duration,
    repeat: e.repeat,
    capacity: String(e.capacity),
    paid: (e.priceNok ?? 0) > 0,
    price: e.priceNok ? String(e.priceNok) : "",
    access: e.access,
    cancellation: e.cancellation,
    vibes: [...e.vibes],
    energy: e.energyUnset ? null : e.energy,
    languages: [...e.languages],
    included: [...e.included],
    steps: e.itinerary.map((s) => s.title),
    stepTexts: e.itinerary.map((s) => s.text),
    groupId: e.groupId,
    accessibility: [...(e.accessibility ?? [])],
    // Only an interest picked on purpose, not the category's own one.
    interests:
      e.interestId && interestForLabel(e.category)?.id !== e.interestId
        ? [interestById(e.interestId)?.label ?? ""].filter(Boolean)
        : [],
  };
}

// Minimal per-step validation, so "Neste" only enables when the step is filled.
/** Kapasitet is a whole number above 0. */
export const capacityOk = (d: AddDraft) =>
  /^\d+$/.test(d.capacity.trim()) && Number(d.capacity) > 0;

/** Today, at a time already gone (review 2026-12-19, Legg til #3). Other
 *  days are not checked: Dato offers today onwards. */
export function startsInPast(
  d: Pick<AddDraft, "date" | "startTime">,
  now: Date = new Date(),
): boolean {
  if (!d.date || !d.startTime) return false;
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
  if (d.date !== today) return false;
  const [h = 0, m = 0] = d.startTime.split(":").map(Number);
  return h * 60 + m <= now.getHours() * 60 + now.getMinutes();
}

export function canAdvance(step: StepKey, d: AddDraft): boolean {
  switch (step) {
    case "kind":
      return d.kind !== null;
    case "about":
      return (
        d.title.trim().length >= 3 &&
        (d.kind === "group" || d.category !== null)
      );
    case "topic":
      return d.interests.length > 0;
    case "where":
      return d.area !== null;
    case "photos":
      return d.photos.length >= minPhotos(d.kind);
    case "when":
      return d.date !== null && d.startTime !== null && !startsInPast(d);
    case "frame":
      return capacityOk(d) && canAdvance("price", d);
    case "mood":
      return d.vibes.length > 0;
    case "price":
      return !d.paid || Number(d.price) > 0;
    default:
      return true;
  }
}

/** A required question on a step, named so «Neste» can scroll to it. */
export type FieldKey =
  | "title"
  | "category"
  | "interests"
  | "area"
  | "photos"
  | "date"
  | "startTime"
  | "capacity"
  | "price"
  | "vibes";

/** The required questions still empty on a step, in the order the step
 *  shows them (same checks as canAdvance; controls review 2026-12-24, item 62:
 *  «Neste» scrolled to the top instead of to what was missing). */
export function missingFields(step: StepKey, d: AddDraft): FieldKey[] {
  const out: FieldKey[] = [];
  switch (step) {
    case "about":
      if (d.title.trim().length < 3) out.push("title");
      if (d.kind !== "group" && d.category === null) out.push("category");
      break;
    case "topic":
      if (d.interests.length === 0) out.push("interests");
      break;
    case "where":
      if (d.area === null) out.push("area");
      break;
    case "photos":
      if (d.photos.length < minPhotos(d.kind)) out.push("photos");
      break;
    case "when":
      if (d.date === null) out.push("date");
      if (d.startTime === null || startsInPast(d)) out.push("startTime");
      break;
    case "frame":
      if (!capacityOk(d)) out.push("capacity");
      if (!canAdvance("price", d)) out.push("price");
      break;
    case "price":
      if (!canAdvance("price", d)) out.push("price");
      break;
    case "mood":
      if (d.vibes.length === 0) out.push("vibes");
      break;
    default:
      break;
  }
  return out;
}

/** The line under a required question left empty, for questions whose
 *  control has no error line of its own. Said as the field's state, so it
 *  does not repeat the footer's instruction (advanceHint) word for word. */
export const FIELD_ERRORS: Record<FieldKey, string> = {
  title: "Minst 3 tegn.",
  category: "Ingen kategori valgt.",
  interests: "Ingen interesse valgt.",
  area: "Ikke noe sted eller område valgt.",
  photos: "Ingen bilder ennå.",
  date: "Ingen dato valgt.",
  startTime: "Ikke noe starttidspunkt valgt.",
  capacity: "Velg hvor mange som kan bli med.",
  price: "Skriv beløpet i kroner.",
  vibes: "Ingen stemning valgt.",
};

// Why "Neste" is off, in one line (same checks as canAdvance), so a disabled
// button never leaves the user guessing. Null when the step can advance.
export function advanceHint(step: StepKey, d: AddDraft): string | null {
  if (canAdvance(step, d)) return null;
  switch (step) {
    case "kind":
      return "Velg hva du vil legge til.";
    case "about":
      return d.title.trim().length < 3
        ? "Navnet trenger minst 3 tegn."
        : "Velg en kategori.";
    case "topic":
      return "Velg minst én interesse.";
    case "where":
      return d.kind === "experience"
        ? "Velg et sted eller et område."
        : "Velg et område.";
    case "photos":
      return "Legg til minst ett bilde.";
    case "when":
      return startsInPast(d)
        ? "Tidspunktet har passert. Velg et senere."
        : "Velg dato og starttid.";
    case "frame":
      return capacityOk(d)
        ? "Skriv en pris, eller velg Gratis."
        : "Velg hvor mange som kan bli med.";
    case "price":
      return "Skriv en pris, eller velg Gratis.";
    case "mood":
      return "Velg minst én stemning.";
    default:
      return null;
  }
}
