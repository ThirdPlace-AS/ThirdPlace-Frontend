import type { Scheme } from "@/theme";

import { FRAGMENTS } from "./scenes.generated";

// The street between two drawings during a step change, and the far town behind
// it (the prototype's ART5.street and ART5.skyline, art5.js). Both are drawn in
// the page's pixels at the size of the move, so they are composed here at run
// time from the exported pieces; the numbers are the prototype's.

/** Each part of the flow is a district with its own few things on the street. */
export type District =
  | "start"
  | "find"
  | "pause"
  | "Om deg"
  | "Din rytme"
  | "Deg og andre"
  | "Smak og behov"
  | "Til slutt";

const DISTRICT: Record<District, string[]> = {
  start: ["lamp", "bench", "tree"],
  find: ["tree", "lamp", "tree"],
  pause: ["tree", "bench", "lamp"],
  "Om deg": ["lamp", "tree", "bench"],
  "Din rytme": ["tree", "bench", "tree"],
  "Deg og andre": ["lamp", "bench", "lamp"],
  "Smak og behov": ["stall", "lamp", "tree"],
  "Til slutt": ["lamp", "tree", "lamp"],
};

const n2 = (v: number) => Math.round(v * 100) / 100;

type Colours = Record<
  | "ground"
  | "eat"
  | "social"
  | "scrim"
  | "frame"
  | "onMedia"
  | "water"
  | "face",
  string
>;
const coloursFor = (theme: Scheme) =>
  (FRAGMENTS.street[theme] as unknown as { colours: Colours }).colours;

type StreetOpts = {
  w: number;
  h: number;
  /** Pixels a scene unit. */
  k: number;
  /** The slab's foot at the left and right edge, in pixels from the top. */
  gl: number;
  gr: number;
  district: District;
  /** The district whose signpost stands at the far end (a walk). */
  sign?: District | null;
  dir?: 1 | -1;
  n?: number;
};

const svg = (w: number, h: number, theme: Scheme, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n2(w)} ${n2(h)}"><defs>${FRAGMENTS.defs[theme]}</defs>${body}</svg>`;

export function streetXml(
  theme: Scheme,
  { w, h, k, gl, gr, district, sign = null, dir = 1, n = 3 }: StreetOpts,
): string {
  const d = theme === "dark";
  const pieces = FRAGMENTS.street[theme] as Record<string, unknown>;
  const c = coloursFor(theme);
  const b = (x: number) => gl + ((gr - gl) * x) / w;
  const band = (t: number, u: number) =>
    `M0 ${n2(b(0) - t * k)}L${n2(w)} ${n2(b(w) - t * k)}L${n2(w)} ${n2(b(w) - u * k)}L0 ${n2(b(0) - u * k)}Z`;
  const fill = (p: string, f: string, o?: number) =>
    `<path d="${p}" fill="${f}"${o != null && o !== 1 ? ` opacity="${o}"` : ""}/>`;
  // warm(d, make, depth): the ground with thin tints of eat and social
  const warm = (p: string, depth: 1 | 2) =>
    fill(p, c.ground) +
    fill(p, c.eat, d ? 0.16 : 0.12) +
    fill(p, c.social, d ? 0.08 : 0.1) +
    (depth === 2 ? fill(p, c.scrim, d ? 0.34 : 0.13) : "");
  const slots = [...(DISTRICT[district] ?? DISTRICT.find).slice(0, n)];
  if (sign) {
    if (dir > 0) slots.push("sign");
    else slots.unshift("sign");
  }
  const m = slots.length;
  const ik = k * 0.92;
  const things = slots
    .map((kind, i) => {
      const x = w * (m === 1 ? 0.5 : 0.18 + (0.64 * i) / (m - 1));
      const key = kind === "sign" ? `sign:${sign}:${dir}` : kind;
      const piece = (pieces[key] as string | undefined) ?? "";
      return `<g transform="translate(${n2(x)} ${n2(b(x) - 22 * k)}) scale(${n2(ik)})">${piece}</g>`;
    })
    .join("");
  let joints = "";
  for (let x = 60 * k; x < w; x += 72 * k)
    joints += `<path d="M${n2(x)} ${n2(b(x) - 40 * k)}L${n2(x - 7 * k)} ${n2(b(x) - 12 * k)}" fill="none" stroke="${c.scrim}" stroke-width="${n2(Math.max(1, k))}" stroke-linecap="round" stroke-linejoin="round" opacity="${d ? 0.16 : 0.06}"/>`;
  const body =
    fill(
      `M0 ${n2(b(0))}L${n2(w)} ${n2(b(w))}L${n2(w)} ${n2(b(w) + 5 * k)}L0 ${n2(b(0) + 5 * k)}Z`,
      c.scrim,
      d ? 0.16 : 0.06,
    ) +
    warm(band(40, 12), 1) +
    warm(band(12, 0), 2) +
    fill(band(40, 37.6), c.scrim, d ? 0.2 : 0.07) +
    joints +
    things;
  return svg(w, h, theme, body);
}

/** The far town: house fronts, a roof every other one, faint; a few windows lit
 *  in the evening. door: the café ahead (the last two parts), lit, mid-way. */
export function skylineXml(
  theme: Scheme,
  {
    w,
    h,
    k,
    gy,
    door = false,
  }: { w: number; h: number; k: number; gy: number; door?: boolean },
): string {
  const d = theme === "dark";
  const c = coloursFor(theme);
  const tone = d ? 0.5 : 0.14;
  const HS: [number, number][] = [
    [46, 58],
    [34, 84],
    [52, 46],
    [40, 72],
    [58, 54],
    [36, 92],
    [48, 62],
  ];
  const rect = (
    x: number,
    y: number,
    rw: number,
    rh: number,
    f: string,
    rx: number,
    o?: number,
  ) =>
    `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(rw)}" height="${n2(rh)}" rx="${n2(rx)}" fill="${f}"${o != null && o !== 1 ? ` opacity="${o}"` : ""}/>`;
  let out = "";
  let x = 4 * k;
  let i = 0;
  while (x < w) {
    const [hw0, hh0] = HS[i % HS.length] ?? [46, 58];
    const hw = hw0 * k;
    const hh = hh0 * k;
    out += rect(x, gy - hh, hw, hh, c.frame, 2 * k, tone);
    if (i % 2 === 0)
      out += `<path d="M${n2(x - 2 * k)} ${n2(gy - hh + 0.5)}L${n2(x + hw / 2)} ${n2(gy - hh - hw * 0.4)}L${n2(x + hw + 2 * k)} ${n2(gy - hh + 0.5)}Z" fill="${c.frame}" opacity="${tone}"/>`;
    for (let r = 0; r < Math.floor(hh / (24 * k)); r++) {
      const lit = d && (i + r) % 3 === 0;
      out += rect(
        x + hw * 0.32,
        gy - hh + 11 * k + r * 22 * k,
        hw * 0.36,
        8 * k,
        lit ? c.social : c.onMedia,
        1.5 * k,
        lit ? 0.75 : d ? 0.05 : 0.3,
      );
    }
    x += hw + 12 * k;
    i++;
  }
  if (door) {
    let aw = "";
    for (let j = 0; j < 5; j++) {
      const ax = -40 + j * 16;
      const st = (f: string, o?: number) =>
        rect(ax, -66, 16, 10, f, 0, o) +
        `<path d="M${ax} -56a8 4.6 0 0 0 16 0Z" fill="${f}"${o ? ` opacity="${o}"` : ""}/>`;
      aw += st(c.eat) + (j % 2 ? st(c.onMedia, 0.45) : "");
    }
    const wall = (f: string, o?: number) => rect(-36, -58, 72, 58, f, 2.5, o);
    out +=
      `<g transform="translate(${n2(w / 2)} ${n2(gy)}) scale(${n2(k)})">` +
      `<circle cx="10" cy="-24" r="56" fill="url(#glow)"/>` +
      wall(c.ground) +
      wall(c.eat, d ? 0.16 : 0.12) +
      wall(c.social, d ? 0.08 : 0.1) +
      wall(c.face, d ? 0.1 : 0.55) +
      rect(26, -58, 10, 58, c.scrim, 0, d ? 0.45 : 0.14) +
      rect(-42, -69, 84, 3.6, c.frame, 1.8) +
      aw +
      rect(-28, -44, 22, 22, c.water, 2.5, d ? 0.5 : 0.35) +
      rect(2, -42, 18, 42, c.frame, 2.5) +
      rect(4.5, -39.5, 13, 39.5, c.onMedia, 1.5) +
      rect(4.5, -39.5, 13, 39.5, c.social, 1.5, d ? 0.62 : 0.5) +
      `</g>`;
  }
  return svg(w, h, theme, out);
}
