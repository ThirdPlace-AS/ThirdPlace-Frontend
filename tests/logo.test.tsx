// 0650: the arch logo (round 11, user 2026-12-03). The wordmark's i-dot
// never takes the colour of the surface the logo sits on (user: «the i in the
// logo must always not match the background»), on every surface, in light and
// dark; the app's PNG assets come from the same geometry.
import { afterEach, describe, expect, it } from "@jest/globals";
import { act, render, screen } from "@testing-library/react-native";
import { readFileSync } from "fs";
import { join } from "path";

import {
  LOGO_SURFACE_BACKGROUNDS,
  LogoLockup,
  LogoMark,
  LogoWordmark,
  logoColors,
  type LogoSurface,
} from "@/components/Logo";
import { WORD_DOT } from "@/components/logoGeometry";
import { restoreSchemePreference, setSchemePreference } from "@/theme/scheme";
import { palette } from "@/theme";
import appJson from "../app.json";

const SURFACES: LogoSurface[] = ["light", "dark", "ember", "photo"];

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (hi + 0.05) / (lo + 0.05);
}

// react-native-svg hands a solid fill to native as 0xAARRGGBB
const argb = (hex: string) => (0xff000000 | parseInt(hex.slice(1), 16)) >>> 0;

type Node = {
  type: string;
  props: Record<string, unknown>;
  children: Node[] | null;
};
function findIDot(node: Node | null): Node | undefined {
  if (!node) return undefined;
  if (node.type === "RNSVGCircle" && node.props.cx === WORD_DOT.cx) return node;
  for (const child of node.children ?? []) {
    const hit = findIDot(child);
    if (hit) return hit;
  }
  return undefined;
}
const fillOf = (node: Node | undefined) =>
  (node?.props.fill as { payload?: number } | undefined)?.payload;

afterEach(() => {
  act(() => restoreSchemePreference(undefined));
});

describe("Logo", () => {
  it.each(SURFACES)(
    "on %s the i-dot never matches the background (at least 3:1)",
    (surface) => {
      const c = logoColors(surface);
      const backgrounds = LOGO_SURFACE_BACKGROUNDS[surface];
      expect(backgrounds.length).toBeGreaterThan(0);
      for (const bg of backgrounds) {
        expect(bg).toMatch(/^#[0-9A-Fa-f]{6}$/);
        expect(c.iDot.toLowerCase()).not.toBe(bg.toLowerCase());
        expect(contrast(c.iDot, bg)).toBeGreaterThanOrEqual(3);
        // the letters read on it too
        expect(contrast(c.ink, bg)).toBeGreaterThanOrEqual(3);
      }
    },
  );

  it("draws the i-dot as its own circle in the surface's colour", () => {
    for (const surface of SURFACES) {
      const { toJSON, unmount } = render(<LogoLockup surface={surface} />);
      const dot = findIDot(toJSON() as Node);
      expect(fillOf(dot)).toBe(argb(logoColors(surface).iDot));
      unmount();
    }
    const { toJSON } = render(<LogoWordmark surface="ember" />);
    expect(fillOf(findIDot(toJSON() as Node))).toBe(
      argb(logoColors("ember").iDot),
    );
  });

  it("follows the theme when no surface is given", () => {
    act(() => setSchemePreference("dark"));
    const dark = render(<LogoLockup />);
    expect(fillOf(findIDot(dark.toJSON() as Node))).toBe(
      argb(logoColors("dark").iDot),
    );
    dark.unmount();
    act(() => setSchemePreference("light"));
    const light = render(<LogoLockup />);
    expect(fillOf(findIDot(light.toJSON() as Node))).toBe(
      argb(logoColors("light").iDot),
    );
  });

  it("names ThirdPlace once: the lockup and wordmark are labelled, the mark is decorative", () => {
    render(<LogoLockup />);
    expect(screen.getByLabelText("ThirdPlace")).toBeTruthy();
    const mark = render(<LogoMark />).toJSON() as Node;
    expect(mark.props.accessible).toBe(false);
  });

  it("the app icons are the logo's PNGs, the adaptive icon with its own background and themed layer", () => {
    const android = appJson.expo.android.adaptiveIcon as Record<string, string>;
    const files = [
      appJson.expo.icon,
      android.foregroundImage,
      android.backgroundImage,
      android.monochromeImage,
      appJson.expo.web.favicon,
    ];
    for (const file of files) {
      expect(file).toBeTruthy();
      const png = readFileSync(join(__dirname, "..", file as string));
      expect(png.readUInt32BE(16)).toBe(1024);
      expect(png.readUInt32BE(20)).toBe(1024);
    }
    // the fallback colour under the gradient is the splash's emberStrong
    expect(android.backgroundColor).toBe(palette.light.emberStrong);
    expect(logoColors("ember").iDot).toBe(palette.light.onEmber);
  });

  it("the asset script draws from the generated geometry, not a copy", () => {
    const script = readFileSync(
      join(__dirname, "..", "scripts", "build-logo-assets.js"),
      "utf8",
    );
    expect(script).toContain("logoGeometry.ts");
    expect(script).not.toMatch(/A48 48|A26 26|A19 19/);
  });
});
