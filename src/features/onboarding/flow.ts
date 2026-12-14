// The onboarding's route (v69, docs/research/onboarding-2026-12/proto). Pure:
// order, the parts, the reveal pages, next/back, the step-change kind and the
// progress bar. Step ids are the prototype's so its spec and decisions read
// straight across: 1–22 the questions (8 has no page of its own any more), and
// the pages outside that range below.

export const STACK = 30; // «Utvalget»: the stack of places
export const AGE = 31; // Fødselsdag
export const PB = 33; // the one pause
export const INTRO = 34; // «Slik blir det»
export const AREA = 35; // Område (optional)

export type StepId = number;
export type Part =
  | "Om deg"
  | "Din rytme"
  | "Deg og andre"
  | "Smak og behov"
  | "Til slutt";
export type District = "start" | "find" | "pause" | Part;

export const ABOUT: StepId[] = [1, 20, 21, 17, 15, 16];
export const CHAPTERS: [Part, StepId[]][] = [
  ["Om deg", ABOUT],
  ["Din rytme", [6, 7]],
  ["Deg og andre", [11, 9, 10, 12]],
  ["Smak og behov", [13, 14, 18, 19]],
  ["Til slutt", [22]],
];
/** The page after each of the first four parts that shows what its answers open up. */
export const REVEAL: Record<number, Part> = {
  36: "Om deg",
  37: "Din rytme",
  38: "Deg og andre",
  39: "Smak og behov",
};
const REVEAL_AT = Object.fromEntries(
  Object.entries(REVEAL).map(([n, c]) => [c, +n]),
) as Partial<Record<Part, number>>;
const withReveal = ([c, ids]: [Part, StepId[]]) => {
  const r = REVEAL_AT[c];
  return r ? [...ids, r] : ids;
};
export const CHAPTER: Record<number, Part> = Object.fromEntries(
  CHAPTERS.flatMap(([c, ids]) => ids.map((n) => [n, c])),
);
/** The bar's first part: what the app gives before it asks. */
export const FIRST: StepId[] = [INTRO, 2, AGE, AREA, 3, STACK, 4, 5];
export const QORDER: StepId[] = CHAPTERS.flatMap(withReveal);
export const ORDER: StepId[] = [...FIRST, PB, ...QORDER];

export const isReveal = (n: StepId) => n in REVEAL;
export const isPause = (n: StepId) => n === PB;
/** A question in a part (step 1 and 6–22). */
export const isChap = (n: StepId) => n in CHAPTER;
/** The two map pages (Interesser, «Her er noen steder»). */
export const isMap = (n: StepId) => n === 4 || n === 5;

/** Whether a reveal page has something true to show; one with nothing leaves the route. */
export type RevealHas = (n: StepId) => boolean;

export function flowOf(revealHas: RevealHas): StepId[] {
  return ORDER.filter((n) => !isReveal(n) || revealHas(n));
}
export function nextOf(n: StepId, revealHas: RevealHas): StepId | undefined {
  const f = flowOf(revealHas);
  const i = f.indexOf(n);
  return i < 0 ? undefined : f[i + 1];
}
export function prevOf(n: StepId, revealHas: RevealHas): StepId | undefined {
  const f = flowOf(revealHas);
  const i = f.indexOf(n);
  return i <= 0 ? undefined : f[i - 1];
}

/**
 * «Hopp over resten av delen» (walk 2026-12-12 M4): on the first question of a
 * part with more than one, the page that follows the part's last question
 * (its reveal page when that has something to show, else the next part);
 * null on every other page. `undefined` in `to` means the questions are done.
 */
export function skipRestOf(
  n: StepId,
  revealHas: RevealHas,
): { to: StepId | undefined } | null {
  const part = CHAPTERS.find(([, ids]) => ids[0] === n);
  if (!part || part[1].length < 2) return null;
  return { to: nextOf(part[1][part[1].length - 1]!, revealHas) };
}

export function districtOf(n: StepId): District {
  const c = CHAPTER[n] ?? REVEAL[n];
  if (c) return c;
  if (n === PB) return "pause";
  return [INTRO, 2, AGE].includes(n) ? "start" : "find";
}

export type PanKind = "cut" | "fade" | "rise" | "walk" | "push" | "back";
/** Durations of each step change, in ms. */
export const PAN_MS: Record<Exclude<PanKind, "cut">, number> = {
  push: 300,
  back: 280,
  walk: 560,
  rise: 320,
  fade: 180,
};
/**
 * How one step changes to the next: a fade with reduced motion, the map rising
 * in or out, a walk along the street at a change of part, else a push or back.
 */
export function panKind(
  a: StepId | null | undefined,
  b: StepId,
  opts: { back?: boolean; reduced?: boolean; cut?: boolean } = {},
): PanKind {
  if (opts.cut || a == null || a === b) return "cut";
  if (opts.reduced) return "fade";
  if (isMap(a) !== isMap(b)) return "rise";
  if (districtOf(a) !== districtOf(b)) return "walk";
  return opts.back ? "back" : "push";
}

/** Where a page sits on the route: a step, the account page or the code page. */
export type BarAt = StepId | "reg" | "code";
const BAR_START = 0.08;
const BAR_EASE = 1.25;
/**
 * The one progress bar (round 47–48): the share of the route passed, eased so
 * it starts a little filled, runs early and slows toward the end. A reveal
 * still ahead counts; one passed counts only if it showed. «Hopp over alle»
 * leaves the account and the code as the last part.
 */
export function barFill(
  at: BarAt,
  opts: { skippedAll?: boolean; revealHas: RevealHas },
): number {
  const ai = typeof at === "number" ? ORDER.indexOf(at) : -1;
  const parts = opts.skippedAll ? [] : CHAPTERS.slice(0, 4).flatMap(withReveal);
  const last: BarAt[] = [...(opts.skippedAll ? [] : [22]), "reg", "code"];
  const route: BarAt[] = [...FIRST, PB, ...parts, ...last].filter(
    (n) =>
      typeof n !== "number" ||
      !isReveal(n) ||
      n === at ||
      (ai >= 0 && ORDER.indexOf(n) > ai) ||
      opts.revealHas(n),
  );
  let i = route.indexOf(at);
  if (i < 0) i = FIRST.length; // a page off the route counts as the pause
  const p = (i + 1) / route.length;
  return BAR_START + (1 - BAR_START) * (1 - Math.pow(1 - p, BAR_EASE));
}
