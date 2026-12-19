import { describe, expect, it } from "@jest/globals";
import fs from "fs";
import path from "path";

import { resolveScheme } from "@/theme/scheme";
import { fontSize as typeScale } from "@/theme/typography";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const tokens = require("../src/theme/tokens.js") as {
  palette: Record<"light" | "dark", Record<string, string>>;
  brandGradient: string[];
  themeColors: Record<string, string>;
  cssVars: (s: "light" | "dark") => Record<string, string>;
  fontSize: Record<string, [string, { lineHeight: string }]>;
};

// WCAG 2.x relative luminance / contrast ratio.
function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * lin((n >> 16) & 255) +
    0.7152 * lin((n >> 8) & 255) +
    0.0722 * lin(n & 255)
  );
}
function contrast(a: string, b: string) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// Text-on-surface pairs that carry body-size text (AA = 4.5:1).
const TEXT_PAIRS: [fg: string, bg: string][] = [
  ["ink", "background"],
  ["ink", "surface"],
  ["ink", "surfaceRaised"],
  ["ink", "surfaceMuted"],
  ["muted", "background"],
  ["muted", "surface"],
  ["onInk", "ink"],
  ["onEmber", "emberStrong"],
  ["onSuccess", "success"],
  ["onDanger", "danger"],
  ["emberText", "background"],
  ["emberText", "surface"],
  ["successText", "surface"],
  ["dangerText", "surface"],
  ["dangerText", "background"],
  ["warningText", "surface"],
  // Every text tone also on the muted grey and the raised surface (HIG
  // review DS-01, 0839: success text was 4.2:1 on surfaceMuted).
  ["muted", "surfaceMuted"],
  ["muted", "surfaceRaised"],
  ["emberText", "surfaceMuted"],
  ["emberText", "surfaceRaised"],
  ["successText", "surfaceMuted"],
  ["successText", "surfaceRaised"],
  ["dangerText", "surfaceMuted"],
  ["dangerText", "surfaceRaised"],
  ["warningText", "surfaceMuted"],
  ["warningText", "surfaceRaised"],
];

// Non-text pairs (icons, active glyphs, dots, focus): WCAG 1.4.11 = 3:1.
const UI_PAIRS: [fg: string, bg: string][] = [
  ["onEmber", "ember"],
  ["ember", "background"],
  ["ember", "surface"],
  // A control's edge against what it sits on (HIG review DS-02, 0839).
  ["edge", "background"],
  ["edge", "surface"],
  ["edge", "surfaceMuted"],
];

describe("theme tokens", () => {
  it("light and dark palettes define the same keys", () => {
    expect(Object.keys(tokens.palette.dark).sort()).toEqual(
      Object.keys(tokens.palette.light).sort(),
    );
  });

  it("every palette value is a #RRGGBB hex", () => {
    for (const scheme of ["light", "dark"] as const) {
      for (const v of Object.values(tokens.palette[scheme])) {
        expect(v).toMatch(/^#[0-9A-F]{6}$/i);
      }
    }
  });

  it.each(["light", "dark"] as const)(
    "%s: text pairs meet WCAG AA (4.5:1)",
    (scheme) => {
      const p = tokens.palette[scheme];
      for (const [fg, bg] of TEXT_PAIRS) {
        const ratio = contrast(p[fg] ?? "", p[bg] ?? "");
        if (ratio < 4.5)
          throw new Error(`${scheme} ${fg} on ${bg}: ${ratio.toFixed(2)}`);
      }
    },
  );

  it.each(["light", "dark"] as const)(
    "%s: icon/brand pairs meet 3:1",
    (scheme) => {
      const p = tokens.palette[scheme];
      for (const [fg, bg] of UI_PAIRS) {
        const ratio = contrast(p[fg] ?? "", p[bg] ?? "");
        if (ratio < 3)
          throw new Error(`${scheme} ${fg} on ${bg}: ${ratio.toFixed(2)}`);
      }
    },
  );

  it("white button text passes AA on every brand gradient stop", () => {
    expect(tokens.brandGradient).toHaveLength(3);
    for (const stop of tokens.brandGradient) {
      expect(stop).toMatch(/^#[0-9A-F]{6}$/i);
      expect(contrast("#FFFFFF", stop)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("tailwind colours read CSS variables with an alpha slot", () => {
    expect(tokens.themeColors.surfaceMuted).toBe(
      "rgb(var(--c-surface-muted) / <alpha-value>)",
    );
  });

  it("global.css :root fallback matches the light palette", () => {
    const css = fs.readFileSync(
      path.join(__dirname, "..", "global.css"),
      "utf8",
    );
    for (const [name, value] of Object.entries(tokens.cssVars("light"))) {
      expect(css).toContain(`${name}: ${value};`);
    }
  });

  it("typography.ts mirrors the tailwind type scale", () => {
    for (const [key, [size]] of Object.entries(tokens.fontSize)) {
      expect(`${typeScale[key as keyof typeof typeScale]}px`).toBe(size);
    }
  });

  it("resolves the scheme preference", () => {
    expect(resolveScheme("light", "dark")).toBe("light");
    expect(resolveScheme("dark", "light")).toBe("dark");
    expect(resolveScheme("system", "dark")).toBe("dark");
    expect(resolveScheme("system", null)).toBe("light");
  });

  it("Auto turns dark with the map's Skumring and Natt, whatever the phone", () => {
    // Map auto bands: dawn 05–08, day 08–17, dusk 17–20, night 20–05.
    for (const h of [5, 8, 12, 16]) {
      expect(resolveScheme("auto", "dark", h)).toBe("light");
    }
    for (const h of [17, 19, 20, 23, 0, 4]) {
      expect(resolveScheme("auto", "light", h)).toBe("dark");
    }
  });
});
