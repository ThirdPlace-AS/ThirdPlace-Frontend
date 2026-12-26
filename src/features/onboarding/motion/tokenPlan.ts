// The payoffs' tokens (prototype v67d/v67f, ledger 0657): which words or tags
// get a token, when each starts and where it lands. Pure, so the timing rules
// are tested without a screen. A token settles onto its word (the pause's
// sentence) or its tag («Du er inne») from just above; nothing flies anywhere
// else since the pocket was taken out (v67f).

/** Where an answer goes; a token wears that place's colour. */
export type TokenGroup =
  | "prof"
  | "area"
  | "kind"
  | "save"
  | "int"
  | "use"
  | "pref";

/** A rectangle in window coordinates (measureInWindow). */
export type Rect = { x: number; y: number; w: number; h: number };

export type TokenSpec = {
  key: string;
  label: string;
  group: TokenGroup;
  /** The word or tag it settles onto. */
  to: Rect;
  /** It starts this far above its target (and 10 pt to the left). */
  dy: number;
  delay: number;
  duration: number;
};

export type TokenWord = {
  key: string;
  label: string;
  group: TokenGroup;
  rect: Rect | null;
};

export type TagRow = {
  group: TokenGroup;
  tags: readonly { key: string; label: string; rect: Rect | null }[];
};

/** The pause: at most 12 words, 40 ms apart, 440 ms each, from 32 pt above. */
export const PAUSE = { max: 12, gap: 40, duration: 440, dy: 32 } as const;
/** «Du er inne»: at most 6 tags, from 240 ms, 400 ms each, from 40 pt above.
 *  The prototype waited 620 ms for its rows to rise; the app's rows do not
 *  rise, so the chips sat empty for ~1 s (onboarding walk 2026-12-21). */
export const DONE = {
  max: 6,
  start: 240,
  gap: 40,
  duration: 400,
  dy: 40,
} as const;
/** The word shows when its token is 84 % of the way (then a 160 ms fade). */
export const LAND_AT = 0.84;
/** Nothing waits on the eye: every word shows by this time, tokens or not. */
export const SAFETY_MS = 2400;
/** A token starts 10 pt left of where it lands. */
export const START_DX = -10;

const below = (r: Rect, v: Rect) => r.y > v.y + v.h;
const above = (r: Rect, v: Rect) => r.y + r.h < v.y;

/** When a token's word or tag shows, from the start of the flight. */
export const landsAt = (t: TokenSpec) => t.delay + t.duration * LAND_AT;

/**
 * The pause's sentence: each word that is in view (and among the first 12)
 * gets a token; a word out of view shows at rest. Delays count only the
 * words that fly, so the run never has gaps.
 */
export function pauseTokens(
  words: readonly TokenWord[],
  view: Rect,
): TokenSpec[] {
  const out: TokenSpec[] = [];
  words.forEach((w, i) => {
    if (i >= PAUSE.max || !w.rect || below(w.rect, view) || above(w.rect, view))
      return;
    out.push({
      key: w.key,
      label: w.label,
      group: w.group,
      to: w.rect,
      dy: PAUSE.dy,
      delay: PAUSE.gap * out.length,
      duration: PAUSE.duration,
    });
  });
  return out;
}

const isMore = (label: string) => /^\+\d/.test(label);

/**
 * «Du er inne»: up to six tags, one row after another in turn (the first tag
 * of every row, then the second, …). «+3» is not a token. A tag below the
 * fold (8 pt of slack) or above it shows without one.
 */
export function doneTokens(rows: readonly TagRow[], view: Rect): TokenSpec[] {
  const usable = rows
    .map((r) => ({
      group: r.group,
      tags: r.tags.filter((t) => !isMore(t.label)),
    }))
    .filter((r) => r.tags.length > 0);
  const pick: {
    group: TokenGroup;
    key: string;
    label: string;
    rect: Rect | null;
  }[] = [];
  for (
    let i = 0;
    pick.length < DONE.max && usable.some((r) => r.tags[i]);
    i++
  ) {
    for (const r of usable) {
      const t = r.tags[i];
      if (t && pick.length < DONE.max) pick.push({ group: r.group, ...t });
    }
  }
  const out: TokenSpec[] = [];
  for (const p of pick) {
    const r = p.rect;
    if (!r || r.y > view.y + view.h - 8 || above(r, view)) continue;
    out.push({
      key: p.key,
      label: p.label,
      group: p.group,
      to: r,
      dy: DONE.dy,
      delay: DONE.start + DONE.gap * out.length,
      duration: DONE.duration,
    });
  }
  return out;
}

export type TokenPath = {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  /** The scale it lands at: its target's width, between .45 and 1. */
  end: number;
};

/** A token's start and end (top-left, in the layer's space) for its size. */
export function tokenPath(
  t: TokenSpec,
  size: { w: number; h: number },
  origin: { x: number; y: number },
): TokenPath {
  const cx = t.to.x + t.to.w / 2 - origin.x - size.w / 2;
  const cy = t.to.y + t.to.h / 2 - origin.y - size.h / 2;
  return {
    sx: cx + START_DX,
    sy: cy - t.dy,
    tx: cx,
    ty: cy,
    end: Math.max(0.45, Math.min(1, t.to.w / size.w)),
  };
}

/**
 * A token at u (0…1): x decelerates, y eases in and out; it pops in
 * (scale .6 → 1.08 by 12 %), shrinks to its word's width as it lands and
 * fades over the last 16 %.
 */
export function tokenFrame(p: TokenPath, u: number) {
  "worklet";
  const decel = 1 - (1 - u) * (1 - u);
  const smooth = u * u * (3 - 2 * u);
  const scale =
    u < 0.12
      ? 0.6 + 0.48 * (u / 0.12)
      : 1.08 + (p.end - 1.08) * ((u - 0.12) / 0.88);
  const opacity = u < 0.1 ? u / 0.1 : u > LAND_AT ? (1 - u) / (1 - LAND_AT) : 1;
  return {
    x: p.sx + (p.tx - p.sx) * decel,
    y: p.sy + (p.ty - p.sy) * smooth,
    scale,
    opacity,
  };
}
