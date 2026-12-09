// Guard for the onboarding art (R1): the exported scenes stay in the drawing
// language the founder saw (art-system.md) and in what react-native-svg draws.
import { describe, expect, it } from "@jest/globals";
import { FRAGMENTS, SCENES } from "@/features/onboarding/art/scenes.generated";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const tokens = require("../src/theme/tokens.js") as {
  palette: Record<"light" | "dark", Record<string, string>>;
  mapPalette: Record<string, string>;
};

const EMBER = ["#FF385C", "#E31C5F"];
// The palette the drawings may use: the theme tokens, the map's eight colours,
// black and white for shade and light, and the art's three named greys for dark
// furniture and card faces (art1 ROLE.frame, art2 LOCAL face and glint).
const ALLOWED = new Set(
  [
    ...Object.values(tokens.palette.light),
    ...Object.values(tokens.palette.dark),
    ...Object.values(tokens.mapPalette),
    "#000000",
    "#FFFFFF",
    "#4B4B4B",
    "#5F5F5F",
    "#767676",
  ]
    .filter((c) => typeof c === "string" && c.startsWith("#"))
    .map((c) => c.toUpperCase()),
);

const all: [string, string][] = [];
for (const [name, s] of Object.entries(SCENES)) {
  for (const t of ["light", "dark"] as const) {
    all.push([`${name}/${t}/base`, s[t].base]);
    for (const l of s[t].layers) all.push([`${name}/${t}/${l.id}`, l.xml]);
  }
}
for (const [group, byTheme] of Object.entries(FRAGMENTS)) {
  for (const [t, set] of Object.entries(byTheme as Record<string, unknown>)) {
    if (typeof set === "string") all.push([`${group}/${t}`, set]);
    else
      for (const [k, v] of Object.entries(set as Record<string, unknown>))
        if (typeof v === "string") all.push([`${group}/${t}/${k}`, v]);
  }
}

// The brand pin's two paths (art1 brandPin), the user's puck (a halo and a
// dot) and the pin on the user's own polaroid are the only ember marks.
const PIN_BODY = "M50 18 C37 18 27 28 27 41";
const PIN_SHADE =
  "M50 18C63 18 73 28 73 41C73 58 50 76 50 76C56 62 60 50 60 40C60 30 56 22 50 18Z";
function emberAllowed(el: string): boolean {
  if (el.startsWith("<path"))
    return el.includes(PIN_BODY) || el.includes(PIN_SHADE);
  if (el.startsWith("<circle")) return /r="(22|7|4\.6)"/.test(el);
  return false;
}

describe("onboarding art", () => {
  it("exports drawings", () => {
    expect(Object.keys(SCENES).length).toBeGreaterThan(20);
    expect(all.length).toBeGreaterThan(100);
  });

  it("has no text, filters, masks, images or patterns", () => {
    for (const [where, xml] of all) {
      expect([
        where,
        /<(text|filter|mask|image|pattern|use|foreignObject)\b|\b(filter|mask)=/.exec(
          xml,
        )?.[0],
      ]).toEqual([where, undefined]);
    }
  });

  it("uses the palette only", () => {
    for (const [where, xml] of all) {
      const colours =
        xml.match(/(?:fill|stroke|stop-color)="(#[0-9A-Fa-f]{6})"/g) ?? [];
      for (const c of colours) {
        const hex = c.slice(-8, -1).toUpperCase();
        expect([where, ALLOWED.has(hex) ? "ok" : hex]).toEqual([where, "ok"]);
      }
      const named =
        xml.match(/(?:fill|stroke|stop-color)="([a-z][a-zA-Z]*)"/g) ?? [];
      for (const n of named)
        expect([where, n]).toEqual([
          where,
          n.replace(/"[a-zA-Z]*"$/, '"none"'),
        ]);
    }
  });

  it("keeps ember for the pin, the puck and the polaroid's pin", () => {
    for (const [where, xml] of all) {
      const els = xml.match(/<(path|rect|circle|ellipse|stop)\b[^>]*>/g) ?? [];
      for (const el of els) {
        if (!EMBER.some((e) => el.includes(e))) continue;
        expect([where, emberAllowed(el) ? "pin" : el]).toEqual([where, "pin"]);
      }
    }
  });

  it("only refers to gradients it defines", () => {
    for (const [name, s] of Object.entries(SCENES)) {
      for (const t of ["light", "dark"] as const) {
        for (const xml of [s[t].base, ...s[t].layers.map((l) => l.xml)]) {
          const used = [...xml.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]);
          for (const id of used)
            expect([
              name,
              xml.includes(`id="${id}"`) ? id : `missing ${id}`,
            ]).toEqual([name, id]);
        }
      }
    }
  });
});
