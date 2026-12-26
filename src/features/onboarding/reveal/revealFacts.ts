/* The reveal pages (v67c, user 2026-12-08: «discovery after each part").
   After each of the first four parts a page shows places and experiences its
   answers open up: one card per answer that narrows (a middle answer narrows
   nothing), at most three (two on «Om deg»), each with one fact chip the place
   or experience really has, in Filtre's words. Every card passes the Filtre
   pre-sets the answers have made so far, through the map's own applyFilters /
   applyExperienceFilters, so it is on the map the person opens. Order: the
   picked interests, then the picked kinds, then the rest, nearest the origin
   first. Nothing already shown (the stack, «Her er noen steder», an earlier
   page) comes back. Plain lookups: nothing is ranked, scored or counted.
   Pure: no React, no stores (the caller passes the origin and what was shown).
   BLOCKED_NOT_V22_CERTIFIED: the fixtures are MOCK. */

import {
  applyExperienceFilters,
  applyFilters,
  DEFAULT_FILTERS,
  menuLabelsOf,
  timeOfDayFor,
  type MapFilters,
} from "@/components/map/services/mapFilters";
import { placeTypeLabel } from "@/components/map/services/itemType";
import {
  ACCESSIBILITY_OPTIONS,
  experiences as allExperiences,
  placeById,
  places as allPlaces,
  type MockExperience,
  type MockPlace,
} from "@/fixtures";
import { interestById } from "@/fixtures/catalog/interests";
import type { MenuLabel } from "@/fixtures/menus";
import { DIET_NONE, dietMenuLabels } from "@/lib/diet";
import { distanceMeters, formatDistance } from "@/lib/distance";
import { isOpenAt } from "@/lib/openingHours";

import type { OnbAnswers } from "../draft";

/** Reveal page → the part it closes (flow.ts REVEAL). */
export type RevealStepId = 36 | 37 | 38 | 39;

export type RevealItem =
  | { kind: "place"; key: string; place: MockPlace }
  | { kind: "experience"; key: string; exp: MockExperience };

export type RevealCard = {
  item: RevealItem;
  /** The one fact, in Filtre's words. [F] */
  chip: string;
  /** «Har ikke alt du valgte» when no item has every access need. [F] */
  note: string;
  /** The chip says the distance already; the row leaves it out. */
  noDist: boolean;
  /** The chip reads the venue's own menu labels (footnote under the list). */
  menu: boolean;
};

export type RevealInput = {
  answers: OnbAnswers;
  picks: readonly string[]; // interest ids
  kinds: readonly string[]; // interest categories
  /** The area picked on Område, if any: its name and coord. */
  area: { name: string; coord: [number, number] } | null;
  /** Where distances are measured from (the area, or the app's default). */
  origin: [number, number];
  /** Keys («place:id» / «experience:id») shown before the reveal pages. */
  shown: readonly string[];
  /** The week opening hours are read over starts here (tests pass a fixed day). */
  now?: Date;
  /** Fill only this page (the others stay empty), for a page built from the
   *  answers given before it. */
  only?: RevealStepId;
};

// The Avstand stops (Filtre's, MapFilterSheet DISTANCE_STEPS); the last is no cap.
export const DIST_STOPS_M: (number | null)[] = [
  1000,
  5000,
  10000,
  25000,
  50000,
  null,
];

// Filtre's «Tid på dagen» keys for Tid's answers.
const TOD: Record<string, "morgen" | "ettermiddag" | "kveld"> = {
  Morgen: "morgen",
  Ettermiddag: "ettermiddag",
  Kveld: "kveld",
};
// One hour inside each window, as the facts export read them.
const TOD_HOUR = { morgen: 9, ettermiddag: 14, kveld: 19 } as const;
// [F] «kveld» / «kvelder»
const TOD_WORD = {
  morgen: ["morgen", "morgener"],
  ettermiddag: ["ettermiddag", "ettermiddager"],
  kveld: ["kveld", "kvelder"],
} as const;

// Onboarding's language words → Filtre's «Språk som tilbys» keys. Our
// reading: Språk's «Kinesisk (mandarin)» is Filtre's «kinesisk (forenklet)».
const FILTRE_LANG: Record<string, string> = {
  "kinesisk (mandarin)": "kinesisk (forenklet)",
};
const lower = (s: string) => s.toLocaleLowerCase("nb");
const filtreLang = (l: string) => FILTRE_LANG[lower(l)] ?? lower(l);

// The languages some place or experience offers. A language nobody offers
// would leave Filtre's «Språk som tilbys» (an OR match) with nothing, the
// reveal pages and the map empty, so it pre-sets nothing.
let offeredCache: { p: number; e: number; set: Set<string> } | null = null;
function offeredLangs(): Set<string> {
  if (
    offeredCache &&
    offeredCache.p === allPlaces.length &&
    offeredCache.e === allExperiences.length
  )
    return offeredCache.set;
  const set = new Set<string>();
  for (const p of allPlaces) for (const l of p.languages) set.add(lower(l));
  for (const e of allExperiences)
    for (const l of e.languages) set.add(lower(l));
  offeredCache = { p: allPlaces.length, e: allExperiences.length, set };
  return set;
}

// Filtre's eight accessibility words; onboarding's «Tegnspråk» is Filtre's
// «Alternativer for tegnspråk». The other sixteen options have no fact on any
// place yet (F17/F28), so they gate nothing.
const FILTRE_ACC = new Set<string>(ACCESSIBILITY_OPTIONS);
const ACC_NONE = "Ingen av disse";
export function accessNeeds(access: readonly string[]): string[] {
  return access
    .filter((x) => x !== ACC_NONE)
    .map((x) => (x === "Tegnspråk" ? "Alternativer for tegnspråk" : x))
    .filter((x) => FILTRE_ACC.has(x));
}

/** The Filtre sections the answers pre-set (Tid, Språk, Tilrettelegging),
 *  as far as the person has come: Tid after «Din rytme» (step 37 on),
 *  Tilrettelegging and Mat after «Smak og behov» (39). Avstand never
 *  pre-sets Filtre (F11). Mat narrows menu venues by their own labels. */
export function presetFilters(
  a: OnbAnswers,
  upTo: RevealStepId = 39,
): MapFilters {
  return {
    ...DEFAULT_FILTERS,
    timeOfDay:
      upTo >= 37 ? a.time.map((t) => TOD[t]).filter((t) => t != null) : [],
    languages: a.langs.map(filtreLang).filter((l) => offeredLangs().has(l)),
    accessibility: upTo >= 39 ? accessNeeds(a.access) : [],
    diet: upTo >= 39 ? a.diet.filter((d) => d !== DIET_NONE) : [],
  };
}

const placeKey = (p: MockPlace) => `place:${p.id}`;
const expKey = (e: MockExperience) => `experience:${e.id}`;
const coordOf = (it: RevealItem) =>
  it.kind === "place" ? it.place.coord : it.exp.meetingPoint.coord;
const interestOf = (it: RevealItem) =>
  it.kind === "place" ? it.place.interestId : it.exp.interestId;
const venueOf = (it: RevealItem) =>
  it.kind === "place" ? it.place : placeById(it.exp.placeId);
const accOf = (it: RevealItem) => venueOf(it)?.accessibility ?? [];
const langsOf = (it: RevealItem) =>
  (it.kind === "place" ? it.place.languages : it.exp.languages).map(lower);
const vibesOf = (it: RevealItem): readonly string[] =>
  it.kind === "place" ? it.place.vibes : it.exp.vibes;
const audOf = (it: RevealItem) =>
  it.kind === "place" ? it.place.audiences : it.exp.audiences;
const priceOf = (it: RevealItem) =>
  it.kind === "place" ? it.place.priceNok : (it.exp.priceNok ?? 0);

/** Days of the week (from `now`) the hours say open at the window's hour;
 *  null when the hours cannot be read. */
export function openDays(
  hours: string,
  tod: keyof typeof TOD_HOUR,
  now: Date,
): number | null {
  let c = 0;
  for (let d = 0; d < 7; d++) {
    const at = new Date(now);
    at.setDate(now.getDate() + d);
    at.setHours(TOD_HOUR[tod], 0, 0, 0);
    const o = isOpenAt(hours, at);
    if (o === null) return null;
    if (o) c++;
  }
  return c;
}

/** «Tor 18:00» → «Tor kl. 18.00» (the app's time format). */
export function whenChip(when: string): string {
  const m = /^(.*\S)\s+(\d{1,2})[:.](\d{2})$/.exec(when);
  return m ? `${m[1]} kl. ${m[2]!.padStart(2, "0")}.${m[3]}` : when;
}

// [F] «Åpent hver kveld» / «Åpent 3 kvelder i uka»
const openChip = (days: number, tod: keyof typeof TOD_WORD) =>
  days === 7
    ? `Åpent hver ${TOD_WORD[tod][0]}`
    : `Åpent ${days} ${TOD_WORD[tod][days === 1 ? 0 : 1]} i uka`;

const MENU_WORD: Partial<Record<MenuLabel, string>> = {
  Vegansk: "vegansk",
  Vegetar: "vegetar",
  Glutenfri: "glutenfritt",
  Laktosefri: "laktosefritt",
};
// [F] «Vegansk og glutenfritt på menyen»
export function menuChip(labels: readonly MenuLabel[]): string {
  const w = labels.map((l) => MENU_WORD[l] ?? lower(l));
  const s =
    w.length < 2
      ? (w[0] ?? "")
      : `${w.slice(0, -1).join(", ")} og ${w[w.length - 1]}`;
  return `${s.charAt(0).toLocaleUpperCase("nb")}${s.slice(1)} på menyen`;
}

// After Alkohol «Nei» no page shows a bar, a pub, a brewery or a wine or beer
// interest (never steer toward drinking; our reading, O81).
const ALC_INTEREST = new Set(["vin", "ol"]);
const BARISH = /bar$|pub|bryggeri|vinbistro|ølrestaurant/i;
function barish(it: RevealItem): boolean {
  if (ALC_INTEREST.has(interestOf(it) ?? "")) return true;
  return it.kind === "place" && BARISH.test(placeTypeLabel(it.place));
}

type Ask = {
  test: (it: RevealItem) => boolean;
  chip: (it: RevealItem) => string;
  note?: string;
  noDist?: boolean;
  menu?: boolean;
  /** A fallback: tried only when no card of the same `alt` was found. */
  alt?: string;
};

type Gate = {
  ok: (it: RevealItem) => boolean;
  need: string[];
  best: number;
  has: (it: RevealItem) => number;
};

/* The pre-sets so far, through the map's own filters. Tilrettelegging is AND
   over the venue's features: when no item has every feature picked, the most
   any item has is the bar (the card then says so). */
function gate(n: RevealStepId, input: RevealInput): Gate {
  const f = presetFilters(input.answers, n);
  const need = f.accessibility;
  // Mat is a Filtre pre-set too (R6), so it gates like the others: a card
  // is on the map the person opens.
  const base = { ...f, accessibility: [] };
  const okPlaces = new Set(
    applyFilters(allPlaces, "", base, {
      coord: input.origin,
      source: "area",
    }).map(placeKey),
  );
  const okExps = new Set(
    applyExperienceFilters(allExperiences, "", base, {
      coord: input.origin,
      source: "area",
    }).map(expKey),
  );
  const baseOk = (it: RevealItem) =>
    it.kind === "place" ? okPlaces.has(it.key) : okExps.has(it.key);
  const has = (it: RevealItem) =>
    need.filter((x) => accOf(it).includes(x)).length;
  let best = 0;
  if (need.length)
    for (const it of pool()) if (baseOk(it)) best = Math.max(best, has(it));
  return {
    ok: (it) => baseOk(it) && (!best || has(it) === best),
    need,
    best,
    has,
  };
}

let poolCache: { p: number; e: number; items: RevealItem[] } | null = null;
/** Every place and every experience that is not cancelled. */
function pool(): RevealItem[] {
  if (
    poolCache &&
    poolCache.p === allPlaces.length &&
    poolCache.e === allExperiences.length
  )
    return poolCache.items;
  const items: RevealItem[] = [
    ...allPlaces.map(
      (place): RevealItem => ({ kind: "place", key: placeKey(place), place }),
    ),
    ...allExperiences
      .filter((e) => e.status !== "cancelled")
      .map(
        (exp): RevealItem => ({ kind: "experience", key: expKey(exp), exp }),
      ),
  ];
  poolCache = { p: allPlaces.length, e: allExperiences.length, items };
  return items;
}

function ranked(list: RevealItem[], input: RevealInput): RevealItem[] {
  const rank = (it: RevealItem) => {
    const i = interestOf(it);
    if (i && input.picks.includes(i)) return 0;
    const cat = interestById(i)?.category;
    return cat && input.kinds.includes(cat) ? 1 : 2;
  };
  return list
    .map((it) => ({
      it,
      r: rank(it),
      d: distanceMeters(input.origin, coordOf(it)),
    }))
    .sort((a, b) => a.r - b.r || a.d - b.d || a.it.key.localeCompare(b.it.key))
    .map((x) => x.it);
}

// One candidate card per answer that narrows, in the part's order.
function asks(n: RevealStepId, g: Gate, input: RevealInput): Ask[] {
  const a = input.answers;
  const now = input.now ?? new Date();
  const out: Ask[] = [];
  if (n === 36) {
    // Every place offers Norwegian and English, so English is shown on the
    // experiences held in it.
    for (const lang of a.langs) {
      const k = lower(lang);
      if (k === "norsk") continue;
      const fk = filtreLang(lang);
      out.push({
        test: (it) =>
          langsOf(it).includes(fk) &&
          (it.kind === "experience" || k !== "engelsk"),
        chip: () => `På ${k}`, // [F]
      });
    }
  }
  if (n === 37) {
    for (const t of a.time) {
      const tod = TOD[t];
      if (!tod) continue;
      out.push({
        test: (it) => {
          if (it.kind === "experience")
            return timeOfDayFor(it.exp.when) === tod;
          if (!it.place.timeOfDay.includes(tod)) return false;
          return (openDays(it.place.hours, tod, now) ?? 0) > 0;
        },
        chip: (it) =>
          it.kind === "experience"
            ? whenChip(it.exp.when)
            : openChip(openDays(it.place.hours, tod, now) ?? 0, tod),
      });
    }
    const m = a.dist != null ? DIST_STOPS_M[a.dist] : null;
    const area = input.area;
    if (area && m != null)
      out.push({
        test: (it) => distanceMeters(input.origin, coordOf(it)) <= m,
        chip: (it) =>
          `${formatDistance(distanceMeters(input.origin, coordOf(it)))} fra ${area.name}`, // [F]
        noDist: true,
      });
  }
  if (n === 38) {
    if (a.social === "Liten gruppe")
      out.push({
        test: (it) => it.kind === "experience" && it.exp.capacity <= 8,
        chip: (it) =>
          it.kind === "experience" ? `Plass til ${it.exp.capacity}` : "", // [F]
      });
    if (a.social === "Stor")
      out.push({
        test: (it) => audOf(it).includes("Store grupper"),
        chip: () => "For store grupper",
      });
    // Sosialt → the vibe words of Filtre's Vibe (our reading, O81).
    if (a.persona === "Introvert")
      out.push({
        test: (it) => vibesOf(it).includes("Rolig"),
        chip: () => "Vibe: rolig",
      });
    if (a.persona === "Ekstrovert") {
      const V = ["Livlig", "Sosial", "Sosialt"];
      const hit = (it: RevealItem) => V.find((v) => vibesOf(it).includes(v));
      out.push({
        test: (it) => hit(it) != null,
        chip: (it) => `Vibe: ${lower(hit(it) ?? "")}`,
      });
    }
    if (a.plan === "Spontan")
      out.push({
        test: (it) => it.kind === "place" && it.place.tags.includes("Drop-in"),
        chip: () => "Drop-in",
      });
    if (a.plan === "Planlegger")
      out.push({
        test: (it) => it.kind === "experience" && it.exp.format === "event",
        chip: (it) => (it.kind === "experience" ? whenChip(it.exp.when) : ""),
      });
    if (a.energy === "Rolig")
      out.push({
        test: (it) => it.kind === "experience" && it.exp.energy === "Lavt",
        chip: () => "Energinivå: lavt",
      });
    if (a.energy === "Høy")
      out.push({
        test: (it) => it.kind === "experience" && it.exp.energy === "Høyt",
        chip: () => "Energinivå: høyt",
      });
  }
  if (n === 39) {
    const diets = dietMenuLabels(a.diet);
    const menuHas = (it: RevealItem, ls: readonly MenuLabel[]) =>
      it.kind === "place" &&
      ls.length > 0 &&
      ls.every((l) => menuLabelsOf(it.place.id).has(l));
    // Every diet picked on one menu; when no place has them all, the first alone.
    if (diets.length)
      out.push({
        test: (it) => menuHas(it, diets),
        chip: () => menuChip(diets),
        menu: true,
        alt: "diet",
      });
    if (diets.length > 1)
      out.push({
        test: (it) => menuHas(it, diets.slice(0, 1)),
        chip: () => menuChip(diets.slice(0, 1)),
        menu: true,
        alt: "diet",
      });
    if (g.best)
      out.push({
        test: (it) => g.has(it) === g.best,
        chip: (it) => g.need.filter((x) => accOf(it).includes(x)).join(" · "),
        note: g.best < g.need.length ? "Har ikke alt du valgte" : "", // [F]
      });
    if (a.spend === "Budsjett")
      out.push({
        test: (it) => priceOf(it) < 100,
        chip: (it) => (priceOf(it) <= 0 ? "Gratis" : "Under 100 kr"),
      });
    if (a.alc === "Nei")
      out.push({
        test: (it) => menuHas(it, ["Alkoholfri"]),
        chip: () => "Alkoholfritt på menyen", // [F]
        menu: true,
      });
  }
  return out;
}

const STEPS: RevealStepId[] = [36, 37, 38, 39];

/** All four pages at once, so each leaves out what an earlier one showed. */
export function revealCards(
  input: RevealInput,
): Record<RevealStepId, RevealCard[]> {
  const taken = new Set(input.shown);
  const out = { 36: [], 37: [], 38: [], 39: [] } as Record<
    RevealStepId,
    RevealCard[]
  >;
  const noAlc = input.answers.alc === "Nei";
  for (const n of STEPS) {
    if (input.only != null && n !== input.only) continue;
    const g = gate(n, input);
    const list = ranked(
      pool().filter(
        (it) => !taken.has(it.key) && g.ok(it) && !(noAlc && barish(it)),
      ),
      input,
    );
    const cards: (RevealCard & { alt: string })[] = [];
    for (const ask of asks(n, g, input)) {
      if (cards.length >= (n === 36 ? 2 : 3)) break;
      if (ask.alt && cards.some((c) => c.alt === ask.alt)) continue;
      const it = list.find((x) => !taken.has(x.key) && ask.test(x));
      if (!it) continue;
      taken.add(it.key);
      cards.push({
        item: it,
        chip: ask.chip(it),
        note: ask.note ?? "",
        noDist: !!ask.noDist,
        menu: !!ask.menu,
        alt: ask.alt ?? "",
      });
    }
    out[n] = cards.map(({ alt: _alt, ...c }) => c);
  }
  return out;
}

/** «Om deg»'s page shows once the profile has more than the name and age. */
export function profileShown(a: OnbAnswers): boolean {
  return !!(
    a.gender ||
    a.nats.length ||
    a.langs.length ||
    a.photo ||
    a.bio.trim()
  );
}

/** Whether a reveal page has anything true to show (else it leaves the route). */
export function revealHas(
  n: RevealStepId,
  cards: Record<RevealStepId, RevealCard[]>,
  a: OnbAnswers,
): boolean {
  return n === 36 ? profileShown(a) : cards[n].length > 0;
}
