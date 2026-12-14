/* R5: the reveal pages' lookups (src/features/onboarding/reveal/revealFacts.ts).
   A fuzz over random answers: every revealed item is in Filtre's result for
   the pre-sets made so far, and no chip appears without its fact. Then a
   coverage check: every answer that narrows finds at least one card in the
   fixtures (an internal report, never shown in the app). */
import { describe, expect, test } from "@jest/globals";

import {
  applyExperienceFilters,
  applyFilters,
  timeOfDayFor,
} from "@/components/map/services/mapFilters";
import { experiences, placeById, places } from "@/fixtures";
import { AREAS } from "@/fixtures/catalog/areas";
import { menuForPlace } from "@/fixtures/menus";
import { distanceMeters } from "@/lib/distance";
import { emptyAnswers, type OnbAnswers } from "@/features/onboarding/draft";
import {
  DIST_STOPS_M,
  openDays,
  presetFilters,
  profileShown,
  revealCards,
  whenChip,
  type RevealCard,
  type RevealInput,
  type RevealStepId,
} from "@/features/onboarding/reveal/revealFacts";

const NOW = new Date(2026, 11, 7, 12, 0, 0); // Mon 7 Dec 2026
const LOKKA = AREAS[0]!;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
const pick = <T>(r: () => number, xs: readonly T[]): T =>
  xs[Math.floor(r() * xs.length)]!;
const some = <T>(r: () => number, xs: readonly T[], p = 0.3): T[] =>
  xs.filter(() => r() < p);
const maybe = <T>(r: () => number, xs: readonly T[]): T | null =>
  r() < 0.25 ? null : pick(r, xs);

const LANGS = [
  "Norsk",
  "Engelsk",
  "Fransk",
  "Tysk",
  "Spansk",
  "Arabisk",
  "Kinesisk (mandarin)",
  "Tegnspråk",
];
const DIETS = ["Vegetar", "Vegansk", "Gluten", "Laktose", "Halal", "Nøtter"];
const ACCESS = [
  "Ingen av disse",
  "Trinnfri inngang",
  "Rullestol-WC",
  "Heis",
  "Tegnspråk",
  "Stillerom",
  "Sensoriske stimuli",
];

function randomInput(seed: number): RevealInput {
  const r = rng(seed);
  const a: OnbAnswers = {
    ...emptyAnswers(),
    dist: r() < 0.3 ? null : Math.floor(r() * DIST_STOPS_M.length),
    time: some(r, ["Morgen", "Ettermiddag", "Kveld"], 0.35),
    social: maybe(r, ["Liten gruppe", "Middels", "Stor"]),
    persona: maybe(r, ["Introvert", "Ambivert", "Ekstrovert"]),
    plan: maybe(r, ["Spontan", "Fleksibel", "Planlegger"]),
    energy: maybe(r, ["Rolig", "Balansert", "Høy"]),
    spend: maybe(r, ["Budsjett", "Moderat", "Raus"]),
    alc: maybe(r, ["Nei", "Av og til", "Ofte"]),
    langs: some(r, LANGS, 0.25),
    diet: some(r, DIETS, 0.25),
    access: some(r, ACCESS, 0.2),
    gender: maybe(r, ["Kvinne", "Mann"]),
  };
  const area = r() < 0.5 ? pick(r, AREAS) : null;
  return {
    answers: a,
    picks: some(r, ["kaffe", "yoga", "jazz", "keramikk", "loping", "vin"], 0.3),
    kinds: some(r, ["kafe", "mat", "kultur", "natur", "velvaere"], 0.3),
    area: area && { name: area.name, coord: area.coord },
    origin: area?.coord ?? LOKKA.coord,
    shown: r() < 0.5 ? ["place:p1", "place:p7", "place:p2"] : [],
    now: NOW,
  };
}

const menuHas = (placeId: string, label: string) =>
  !!menuForPlace(placeId)?.offerings.some((o) =>
    o.sections.some((s) =>
      s.items.some((it) => (it.labels ?? []).some((l) => l === label)),
    ),
  );

/** The fact a chip claims, checked against the fixtures directly. */
function chipIsTrue(c: RevealCard, input: RevealInput): boolean {
  const it = c.item;
  const chip = c.chip;
  const p = it.kind === "place" ? it.place : undefined;
  const e = it.kind === "experience" ? it.exp : undefined;
  const venue = p ?? placeById(e?.placeId);
  const coord = p ? p.coord : e!.meetingPoint.coord;
  let m: RegExpExecArray | null;
  if ((m = /^På (.+)$/.exec(chip))) {
    const want =
      m[1] === "kinesisk (mandarin)" ? "kinesisk (forenklet)" : m[1]!;
    return (p ? p.languages : e!.languages).some(
      (l) => l.toLowerCase() === want,
    );
  }
  if ((m = /^Åpent (?:hver (\S+)|(\d) (\S+) i uka)$/.exec(chip))) {
    if (!p) return false;
    const word = (m[1] ?? m[3])!;
    const tod = word.startsWith("morgen")
      ? "morgen"
      : word.startsWith("ettermiddag")
        ? "ettermiddag"
        : "kveld";
    const days = openDays(p.hours, tod, NOW);
    return m[1] ? days === 7 : days === Number(m[2]) && days! > 0;
  }
  if (
    (m = /^(.+) fra (.+)$/.exec(chip)) &&
    input.area &&
    chip.endsWith(input.area.name)
  ) {
    const cap = DIST_STOPS_M[input.answers.dist ?? -1];
    return (
      cap != null && distanceMeters(input.origin, coord) <= cap && c.noDist
    );
  }
  if ((m = /^Plass til (\d+)$/.exec(chip)))
    return !!e && e.capacity === Number(m[1]) && e.capacity <= 8;
  if (chip === "For store grupper")
    return (p ? p.audiences : e!.audiences).includes("Store grupper");
  if ((m = /^Vibe: (.+)$/.exec(chip))) {
    const v = m[1]!;
    return (p ? (p.vibes as string[]) : (e!.vibes as string[])).some(
      (x) => x.toLowerCase() === v,
    );
  }
  if (chip === "Drop-in") return !!p && p.tags.includes("Drop-in");
  if (/^\S+ kl\. \d\d\.\d\d$/.test(chip))
    return !!e && whenChip(e.when) === chip;
  if (chip === "Energinivå: lavt") return !!e && e.energy === "Lavt";
  if (chip === "Energinivå: høyt") return !!e && e.energy === "Høyt";
  if (chip === "Gratis") return (p ? p.priceNok : (e!.priceNok ?? 0)) <= 0;
  if (chip === "Under 100 kr")
    return (p ? p.priceNok : (e!.priceNok ?? 0)) < 100;
  if (chip === "Alkoholfritt på menyen")
    return !!p && menuHas(p.id, "Alkoholfri") && c.menu;
  if (/på menyen$/.test(chip)) {
    if (!p || !c.menu) return false;
    const LABEL: Record<string, string> = {
      vegansk: "Vegansk",
      vegetar: "Vegetar",
      glutenfritt: "Glutenfri",
      laktosefritt: "Laktosefri",
    };
    const words = chip
      .replace(/ på menyen$/, "")
      .toLowerCase()
      .split(/, | og /);
    return words.every((w) => LABEL[w] != null && menuHas(p.id, LABEL[w]!));
  }
  // Access: «Heis · Rullestol-WC», every word a feature of the venue.
  const parts = chip.split(" · ");
  return (
    !!venue &&
    parts.length > 0 &&
    parts.every((x) => venue.accessibility.includes(x))
  );
}

describe("reveal facts", () => {
  test("presetFilters maps Tid, Språk and Tilrettelegging as far as the person has come", () => {
    const a: OnbAnswers = {
      ...emptyAnswers(),
      time: ["Kveld"],
      langs: ["Engelsk", "Kinesisk (mandarin)"],
      access: ["Ingen av disse", "Tegnspråk", "Stillerom", "Heis"],
    };
    expect(presetFilters(a, 36)).toMatchObject({
      timeOfDay: [],
      accessibility: [],
    });
    expect(presetFilters(a, 39)).toMatchObject({
      timeOfDay: ["kveld"],
      // No place or experience offers Mandarin, so it pre-sets nothing.
      languages: ["engelsk"],
      accessibility: ["Alternativer for tegnspråk", "Heis"],
      maxDistanceM: null,
    });
  });

  test("a language nobody offers leaves Språk unset and the reveal pages full", () => {
    const a: OnbAnswers = {
      ...emptyAnswers(),
      time: ["Kveld"],
      social: "Liten gruppe",
      langs: ["Kinesisk (mandarin)"],
    };
    expect(presetFilters(a, 39).languages).toEqual([]);
    const pages = revealCards({
      answers: a,
      picks: [],
      kinds: [],
      area: null,
      origin: LOKKA.coord,
      shown: [],
      now: NOW,
    });
    expect(pages[37].length).toBeGreaterThan(0);
    expect(pages[38].length).toBeGreaterThan(0);
  });

  test("Om deg's page shows only once the profile has more than name and age", () => {
    expect(profileShown(emptyAnswers())).toBe(false);
    expect(profileShown({ ...emptyAnswers(), bio: "  " })).toBe(false);
    expect(profileShown({ ...emptyAnswers(), nats: ["Norge"] })).toBe(true);
  });

  test("fuzz: every card is on Filtre's map, its chip is true, nothing repeats", () => {
    let cardsSeen = 0;
    for (let seed = 1; seed <= 150; seed++) {
      const input = randomInput(seed);
      const pages = revealCards(input);
      const keys = new Set<string>();
      for (const n of [36, 37, 38, 39] as RevealStepId[]) {
        const cards = pages[n];
        expect(cards.length).toBeLessThanOrEqual(n === 36 ? 2 : 3);
        const f = presetFilters(input.answers, n);
        const origin = { coord: input.origin, source: "area" as const };
        // With every access need met somewhere, the cards pass the whole preset;
        // otherwise (the access card says «Har ikke alt du valgte») Tid and Språk.
        const sP = applyFilters(places, "", f, origin).map((p) => p.id);
        const sE = applyExperienceFilters(experiences, "", f, origin).map(
          (e) => e.id,
        );
        const strict =
          sP.length + sE.length > 0 || f.accessibility.length === 0;
        const g = strict ? f : { ...f, accessibility: [] };
        if (!strict)
          expect(cards.filter((c) => c.note !== "").length).toBeLessThanOrEqual(
            1,
          );
        const okP = new Set(
          applyFilters(places, "", g, origin).map((p) => p.id),
        );
        const okE = new Set(
          applyExperienceFilters(experiences, "", g, origin).map((e) => e.id),
        );
        for (const c of cards) {
          cardsSeen++;
          const it = c.item;
          expect(
            it.kind === "place" ? okP.has(it.place.id) : okE.has(it.exp.id),
          ).toBe(true);
          expect(input.shown).not.toContain(it.key);
          expect(keys.has(it.key)).toBe(false);
          keys.add(it.key);
          expect(c.chip.length).toBeGreaterThan(0);
          if (!chipIsTrue(c, input))
            throw new Error(
              `seed ${seed} page ${n}: «${c.chip}» not true of ${it.key}`,
            );
          if (input.answers.alc === "Nei" && it.kind === "place")
            expect(
              it.place.interestId === "vin" || it.place.interestId === "ol",
            ).toBe(false);
          if (n >= 37 && input.answers.time.length && it.kind === "experience")
            expect(f.timeOfDay).toContain(timeOfDayFor(it.exp.when));
        }
      }
    }
    expect(cardsSeen).toBeGreaterThan(100);
  });

  test("a middle answer narrows nothing", () => {
    const a: OnbAnswers = {
      ...emptyAnswers(),
      social: "Middels",
      persona: "Ambivert",
      plan: "Fleksibel",
      energy: "Balansert",
      spend: "Moderat",
      alc: "Av og til",
    };
    const pages = revealCards({
      answers: a,
      picks: [],
      kinds: [],
      area: null,
      origin: LOKKA.coord,
      shown: [],
      now: NOW,
    });
    expect(pages[38]).toEqual([]);
    expect(pages[39]).toEqual([]);
  });

  // The internal coverage report: each answer that narrows finds a card.
  test.each([
    ["Tid Morgen", 37, { time: ["Morgen"] }],
    ["Tid Ettermiddag", 37, { time: ["Ettermiddag"] }],
    ["Tid Kveld", 37, { time: ["Kveld"] }],
    ["Hvor mange Liten gruppe", 38, { social: "Liten gruppe" }],
    ["Hvor mange Stor", 38, { social: "Stor" }],
    ["Sosialt Introvert", 38, { persona: "Introvert" }],
    ["Sosialt Ekstrovert", 38, { persona: "Ekstrovert" }],
    ["Planlegging Spontan", 38, { plan: "Spontan" }],
    ["Planlegging Planlegger", 38, { plan: "Planlegger" }],
    ["Energi Rolig", 38, { energy: "Rolig" }],
    ["Energi Høy", 38, { energy: "Høy" }],
    ["Mat Vegansk", 39, { diet: ["Vegansk"] }],
    ["Mat Gluten", 39, { diet: ["Gluten"] }],
    ["Tilrettelegging Heis", 39, { access: ["Heis"] }],
    ["Forbruk Budsjett", 39, { spend: "Budsjett" }],
    ["Alkohol Nei", 39, { alc: "Nei" }],
    ["Språk Engelsk", 36, { langs: ["Engelsk"] }],
  ] as [string, RevealStepId, Partial<OnbAnswers>][])(
    "coverage: %s finds a card",
    (_name, n, part) => {
      const pages = revealCards({
        answers: { ...emptyAnswers(), ...part },
        picks: [],
        kinds: [],
        area: null,
        origin: LOKKA.coord,
        shown: [],
        now: NOW,
      });
      expect(pages[n].length).toBeGreaterThan(0);
    },
  );

  test("Avstand with an area says the distance from it", () => {
    const pages = revealCards({
      answers: { ...emptyAnswers(), dist: 1 },
      picks: [],
      kinds: [],
      area: { name: LOKKA.name, coord: LOKKA.coord },
      origin: LOKKA.coord,
      shown: [],
      now: NOW,
    });
    expect(pages[37][0]?.chip).toMatch(/ fra Grünerløkka$/);
    expect(pages[37][0]?.noDist).toBe(true);
  });
});
