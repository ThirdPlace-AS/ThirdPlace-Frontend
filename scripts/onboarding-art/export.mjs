#!/usr/bin/env node
// Onboarding art export (R1, ledger 0654).
//
// Loads the prototype's scene modules (docs/research/onboarding-2026-12/proto/
// art1–5.js, untracked, read from this checkout) in a VM and writes every scene
// the app draws as plain SVG XML per theme into
// src/features/onboarding/art/scenes.generated.ts:
//   - a scene = one static base SVG plus one full-size SVG per layer, exactly as
//     the prototype's ART2.stack stacks them (layers always above the base). The
//     app shows or hides a layer whole (A4: SVG props never animate).
//   - fragments = pieces the app composes at run time (the street between two
//     scenes, the For deg pins), already resolved to colours.
//   - GROUND = each scene's ground line as a share of its height (the street
//     meets the scene there during a step change).
// Usage: node scripts/onboarding-art/export.mjs [--report]
// The art itself is the prototype's; change it there, then run this again.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const PROTO = path.join(ROOT, "docs/research/onboarding-2026-12/proto");
const OUT = path.join(ROOT, "src/features/onboarding/art/scenes.generated.ts");

const window = {};
const ctx = vm.createContext({ window, Math, console });
for (const f of ["art1", "art2", "art3", "art4", "art5"]) {
  let src = fs.readFileSync(path.join(PROTO, `${f}.js`), "utf8");
  // art5 keeps its street pieces private; open them to the exporter only.
  if (f === "art5")
    src = src.replace(
      /\nreturn \{ ROOM, /,
      "\nreturn { streetThing, signpost, ROOM, ",
    );
  vm.runInContext(src, ctx, { filename: `${f}.js` });
}
const { ART1, ART2, ART3, ART4, ART5 } = window;
if (!ART5.streetThing)
  throw new Error(
    "art5's street pieces were not found; update the exporter's patch",
  );

const THEMES = ["light", "dark"];
// Numbers to two decimals: the drawings are a few hundred units across.
// art2's resolve() maps the local roles «face» and «glint» on fills only; a stroke
// in those roles reaches the browser as an invalid colour, which draws no stroke.
// The export draws what the prototype shows: no stroke there.
const tidy = (s) =>
  s
    .replace(
      / stroke="(?:face|glint)" stroke-width="[^"]*" stroke-linecap="[^"]*" stroke-linejoin="[^"]*"/g,
      "",
    )
    .replace(/-?\d+\.\d{3,}/g, (n) =>
      String(Math.round(parseFloat(n) * 100) / 100),
    )
    .replace(/\s+/g, " ")
    .trim();
// The prototype's stack() as data: [base, ...layers] with each layer's id and origin.
function stackOf(scene, theme, prefix) {
  const html = ART2.stack(scene, theme, { idPrefix: prefix });
  const svgs = html.match(/<svg[\s\S]*?<\/svg>/g) || [];
  const [base, ...rest] = svgs;
  const clean = (x) =>
    tidy(
      x
        .replace(/ class="[^"]*"/, "")
        .replace(/ data-l="[^"]*"/, "")
        .replace(/ style="[^"]*"/, "")
        .replace(/ width="[^"]*" height="[^"]*"/, ""),
    );
  const layers = rest.map((x) => {
    const id = /data-l="([^"]+)"/.exec(x)[1];
    const origin = /transform-origin:([\d.]+)% ([\d.]+)%/.exec(x);
    return {
      id,
      xml: clean(x),
      ...(origin ? { origin: [+origin[1] / 100, +origin[2] / 100] } : {}),
    };
  });
  return { base: clean(base), layers };
}
// Scenes drawn to their edges (Tid's café, Forbruk's table) get the
// rounded panel every other scene draws itself: rx 24 on 320 units, 7.5 % of
// the width (onboarding walk 2026-12-21: their square corners stood out).
const EDGE_TO_EDGE = new Set(["dayCafe", "spend"]);
function rounded(xml, w, h, id) {
  const rx = Math.round(w * 0.075 * 100) / 100;
  const clip = `<clipPath id="${id}"><rect width="${w}" height="${h}" rx="${rx}"/></clipPath>`;
  const open = /^<svg[^>]*>/.exec(xml)[0];
  let body = xml.slice(open.length, -"</svg>".length);
  let defs = "";
  const d = /^<defs>[\s\S]*?<\/defs>/.exec(body);
  if (d) {
    defs = d[0].slice(0, -"</defs>".length) + clip + "</defs>";
    body = body.slice(d[0].length);
  } else defs = `<defs>${clip}</defs>`;
  return `${open}${defs}<g clip-path="url(#${id})">${body}</g></svg>`;
}
// The inner XML of a list of shapes (no <svg>), for fragments.
function inner(shapes, theme) {
  const svg = ART2.svg({ w: 10, h: 10, shapes }, theme, 10);
  return tidy(svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, ""));
}

// The scenes the onboarding draws, by the step that draws them (prototype ids).
const SCENES = {
  journey: (t) => ART5.journey(t), // Slik blir det (intro)
  nameTag: (t) => ART5.nameTag(t), // Navn
  bdayCake: (t) => ART5.bdayCake(t), // Fødselsdag
  placeSign: (t) => ART5.placeSign(t), // Område
  dayCafe: (t) => ART5.dayCafe(t), // Tid
  reach: () => ART2.reach(), // Avstand
  planWall: (t) => ART5.planWall(t), // Planlegging
  room: (t) => ART5.room(t), // Sosialt
  picnic: (t) => ART5.picnic(t), // Hvor mange
  park: (t) => ART5.park(t), // Energi
  noticeBoard: () => ART3.noticeBoard(), // (Bruk's notes board, kept for the intents)
  spend: (t) => ART5.spend(t), // Forbruk
  shop: (t) => ART5.shop(t), // Tilrettelegging
  genderBadge: (t) => ART5.genderBadge(t), // Kjønn
  bar: (t) => ART5.bar(t), // Alkohol
  spread: (t) => ART5.spread(t), // Mat
  globe: (t) => ART5.globe(t), // Nasjonalitet
  // Forslag: «Ja» lights the user's own groups, so the app composes that layer from fragments.
  forYouBase: () => ({
    ...ART4.forYou([]),
    shapes: ART4.forYou([]).shapes.filter((s) => s.layer !== "ja"),
  }),
  envelope: (t) => ART5.envelope(t), // Sjekk innboksen
  photoBoard: (t) => ART5.photoBoard(t), // Bilde
  welcome: (t) => ART5.welcome(t), // Du er inne
  closedDoor: (t) => ART5.closedDoor(t), // Under 18
  pauseScene: (t) => ART5.pauseScene(t), // the pause
  walker: (t) => ART5.walker(t, 1), // your pin on the street
};
// Named so the hooks lint rule does not take the prototype's useIcon for a hook.
const iconScene = ART5.useIcon;
// Bruk's cards (step 1) draw from intentArt too, beyond its INTENT_KEYS.
const USE_KEYS = [
  "groups",
  "plan",
  "save",
  "share",
  "review",
  "start",
  "list",
  "market",
  "collab",
];
for (const key of [...ART3.INTENT_KEYS, ...USE_KEYS])
  SCENES[`use_${key}`] = (t) => iconScene(ART3.intentArt(key), key, t);
for (const key of ["creator", "business"])
  SCENES[`use_${key}`] = (t) => iconScene(ART2.roleArt(key), key, t);

// The ground line per scene (the prototype's GROUND, by step id there).
const GROUND = {
  nameTag: 0.975,
  bdayCake: 0.975,
  placeSign: 0.965,
  dayCafe: 1.077,
  room: 0.95,
  planWall: 0.95,
  picnic: 0.965,
  park: 0.965,
  bar: 0.95,
  pauseScene: 274 / 280,
  photoBoard: 197 / 206,
};

const out = { scenes: {}, fragments: { street: {}, defs: {}, forYou: {} } };
for (const [name, make] of Object.entries(SCENES)) {
  const entry = {};
  for (const t of THEMES) {
    const scene = make(t);
    entry.w = scene.w;
    entry.h = scene.h;
    entry[t] = stackOf(scene, t, `${name}-`);
    if (EDGE_TO_EDGE.has(name)) {
      const st = entry[t];
      st.base = rounded(st.base, scene.w, scene.h, `${name}-round`);
      for (const l of st.layers)
        l.xml = rounded(l.xml, scene.w, scene.h, `${name}-${l.id}round`);
    }
  }
  if (GROUND[name] != null) entry.ground = GROUND[name];
  out.scenes[name] = entry;
}
// Street pieces, in scene units around their foot (0 0); the app places and scales them.
const DISTRICTS = [
  "start",
  "find",
  "pause",
  "Om deg",
  "Din rytme",
  "Deg og andre",
  "Smak og behov",
  "Til slutt",
];
for (const t of THEMES) {
  const d = t === "dark";
  const st = {};
  for (const kind of ["tree", "lamp", "bench", "stall"])
    st[kind] = inner(ART5.streetThing(kind, d), t);
  for (const dist of DISTRICTS)
    for (const dir of [1, -1])
      st[`sign:${dist}:${dir}`] = inner(ART5.signpost(dist, dir), t);
  out.fragments.street[t] = st;
  // the gradients the pieces and the bands use (glow, pool, cast)
  out.fragments.defs[t] = tidy(
    /<defs>([\s\S]*?)<\/defs>/.exec(ART2.svg(ART5.walker(t), t, 10))[1],
  );
  // the street's own colours, resolved: warm(d, …) at each depth, and the joints
  out.fragments.street[t].colours = {
    ground: ART1.renderSvg(
      {
        w: 1,
        h: 1,
        shapes: [
          { t: "rect", x: 0, y: 0, w: 1, h: 1, f: d ? "surface" : "land" },
        ],
      },
      t,
    ).match(/fill="([^"]+)"/)[1],
    eat: ART1.renderSvg(
      { w: 1, h: 1, shapes: [{ t: "rect", x: 0, y: 0, w: 1, h: 1, f: "eat" }] },
      t,
    ).match(/fill="([^"]+)"/)[1],
    social: ART1.renderSvg(
      {
        w: 1,
        h: 1,
        shapes: [{ t: "rect", x: 0, y: 0, w: 1, h: 1, f: "social" }],
      },
      t,
    ).match(/fill="([^"]+)"/)[1],
    scrim: "#000000",
    frame: ART1.renderSvg(
      {
        w: 1,
        h: 1,
        shapes: [{ t: "rect", x: 0, y: 0, w: 1, h: 1, f: "frame" }],
      },
      t,
    ).match(/fill="([^"]+)"/)[1],
    onMedia: "#FFFFFF",
    water: ART1.renderSvg(
      {
        w: 1,
        h: 1,
        shapes: [{ t: "rect", x: 0, y: 0, w: 1, h: 1, f: "water" }],
      },
      t,
    ).match(/fill="([^"]+)"/)[1],
    face: t === "dark" ? "#5F5F5F" : "#FFFFFF",
  };
  // For deg's pins: lit and dim at each map spot, and the three list rows.
  const fy = {};
  for (const [g, x, y] of ART4.FORYOU.pins) {
    fy[`lit:${g}`] = inner([ART1.pin(g, x, y, { r: 10 })], t);
    fy[`dim:${g}`] = inner([ART1.pin(g, x, y, { lit: false })], t);
    for (let i = 0; i < 3; i++)
      fy[`row${i}:${g}`] = inner([ART1.pin(g, 33, 158 + i * 19, { r: 6 })], t);
  }
  fy.puck = inner([ART1.puck(150, 78)], t);
  out.fragments.forYou[t] = fy;
}
out.forYouPins = ART4.FORYOU.pins;

// The map hero over Interesser and «Her er noen steder» (prototype buildHero):
// Gate 1's map, a quiet base, and per place a quiet dot and a lit pin as small
// layers at their box in scene units. A pick lights every place of its pin
// group (MAP_PINS, by index).
// The hero's pins take the app's MCI glyphs (data.js PD.glyphs), as in the
// prototype page; loaded only here so the scenes above stay as they were.
vm.runInContext(fs.readFileSync(path.join(PROTO, "data.js"), "utf8"), ctx, {
  filename: "data.js",
});
out.fragments.hero = {};
for (const t of THEMES) {
  const strip = (x) => tidy(x.replace(/ width="[^"]*" height="[^"]*"/, ""));
  const quiet = ART1.renderLayered(
    ART1.mapScene({ lit: [], you: false, layers: true }),
    t,
    { idPrefix: "hq" },
  );
  const full = ART1.renderLayered(
    ART1.mapScene({ lit: null, you: false, layers: true }),
    t,
    { idPrefix: "hf" },
  );
  const box = (l) => ({
    n: +l.id.replace(/\D+/g, ""),
    x: l.x,
    y: l.y,
    w: l.w,
    h: l.h,
    xml: strip(l.svg),
  });
  out.fragments.hero[t] = {
    base: strip(quiet.base),
    quiet: quiet.layers.map(box),
    lit: full.layers.map(box),
  };
}
out.heroGroups = ART1.MAP_PINS.map((p) => p[0]);

const header = `// GENERATED by scripts/onboarding-art/export.mjs from the onboarding prototype
// (docs/research/onboarding-2026-12/proto/art1–5.js). Do not edit by hand.
`;
const body = `${header}
export type SceneLayer = { id: string; xml: string; origin?: [number, number] };
export type SceneTheme = { base: string; layers: SceneLayer[] };
export type Scene = { w: number; h: number; ground?: number; light: SceneTheme; dark: SceneTheme };

// hex-ok: every colour is checked against the palette by tests/onboardingArt.test.ts
export const SCENES = ${JSON.stringify(out.scenes)} satisfies Record<string, Scene>;
export type SceneName = keyof typeof SCENES;

// hex-ok: as above
export const FRAGMENTS = ${JSON.stringify(out.fragments)};

export const FOR_YOU_PINS = ${JSON.stringify(out.forYouPins)} as [string, number, number][];

/** The map hero's pin group per place index (prototype ART1.MAP_PINS). */
export const HERO_GROUPS = ${JSON.stringify(out.heroGroups)} as string[];
export const HERO_SIZE = { w: 390, h: 520 };
`;
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, body);
const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
console.log(`wrote ${path.relative(ROOT, OUT)} (${kb(body.length)})`);
if (process.argv.includes("--report")) {
  for (const [n, s] of Object.entries(out.scenes))
    console.log(
      n.padEnd(14),
      kb(JSON.stringify(s).length).padStart(7),
      `layers ${s.light.layers.map((l) => l.id).join(",")}`,
    );
}
