import { useId } from "react";
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  Stop,
} from "react-native-svg";

import { brandGradient, media, palette, useScheme } from "@/theme";

import {
  ARCH_D,
  FLAT_DOT,
  LOCKUP_GAP,
  LOCKUP_W,
  MARK_DOT,
  MARK_H,
  MARK_W,
  PANEL_D,
  WORD_D,
  WORD_DOT,
  WORD_TOP,
  WORD_W,
} from "./logoGeometry";

// The ThirdPlace logo (round 11, user 2026-12-03): an arch, a doorway into a
// third place, with its inside wall in the brand pink and a dot in the
// opening, beside the wordmark «ThirdPlace» (Inter ExtraBold outlines). One
// drawing for every use; the geometry is generated (logoGeometry.ts from
// scripts/logo/build-logo.py) and the PNG assets are drawn from the same
// numbers (scripts/build-logo-assets.js).
//
// The logo takes the surface it sits on and picks its colours from it. The
// wordmark's i-dot never takes the surface's colour (user 2026-12-03: «the i
// in the logo must always not match the background»): pink on white, dark and
// photos, white on pink. tests/logo.test.tsx checks every surface.

export type LogoSurface = "light" | "dark" | "ember" | "photo";

export type LogoColors = {
  /** The arch and the wordmark's letters. */
  arch: string;
  ink: string;
  /** The doorway's inside wall, top → bottom, with each stop's opacity. */
  wall: readonly [string, string];
  wallOpacity: readonly [number, number];
  /** The dot in the doorway and the wordmark's i-dot. */
  dot: string;
  iDot: string;
};

function tone(scheme: "light" | "dark", key: string): string {
  const value = palette[scheme][key];
  if (!value) throw new Error(`palette.${scheme}.${key} is missing`);
  return value;
}

// The brand pinks are fixed in every theme: the dark palette's emberText is a
// lighter pink for text on dark, not the logo's wall.
const brand = {
  background: tone("light", "background"),
  surface: tone("light", "surface"),
  ink: tone("light", "ink"),
  ember: tone("light", "ember"),
  emberStrong: tone("light", "emberStrong"),
  emberText: tone("light", "emberText"),
  onEmber: tone("light", "onEmber"),
};
const night = {
  background: tone("dark", "background"),
  surface: tone("dark", "surface"),
  ink: tone("dark", "ink"),
};
const PINK_WALL = [brand.emberText, brand.ember] as const;

export function logoColors(surface: LogoSurface): LogoColors {
  switch (surface) {
    case "light":
      return {
        arch: brand.ink,
        ink: brand.ink,
        wall: PINK_WALL,
        wallOpacity: [1, 1],
        dot: brand.ember,
        iDot: brand.ember,
      };
    case "dark":
      return {
        arch: night.ink,
        ink: night.ink,
        wall: PINK_WALL,
        wallOpacity: [1, 1],
        dot: brand.ember,
        iDot: brand.ember,
      };
    case "ember":
      // On pink the wall turns to white glass and both dots to white.
      return {
        arch: brand.onEmber,
        ink: brand.onEmber,
        wall: [brand.onEmber, brand.onEmber],
        wallOpacity: [0.62, 0.3],
        dot: brand.onEmber,
        iDot: brand.onEmber,
      };
    case "photo":
      return {
        arch: media.onMedia,
        ink: media.onMedia,
        wall: PINK_WALL,
        wallOpacity: [1, 1],
        dot: brand.ember,
        iDot: brand.ember,
      };
  }
}

/** What each surface is: the colours the logo is drawn on. For a photo this
 *  is the dark base under media; the photo itself is checked where the logo
 *  sits (Welcome's: at least 5.3:1 under the i-dot, measured 2026-12-03). */
export const LOGO_SURFACE_BACKGROUNDS: Record<LogoSurface, readonly string[]> =
  {
    light: [brand.background, brand.surface],
    dark: [night.background, night.surface],
    ember: [brand.ember, brand.emberStrong, ...brandGradient],
    photo: [media.base, media.deck],
  };

function useSurface(surface?: LogoSurface): LogoSurface {
  const scheme = useScheme();
  return surface ?? (scheme === "dark" ? "dark" : "light");
}

// SVG ids must be unique per drawing; React's ids carry characters some
// renderers refuse in url(#…).
function useGradientId() {
  return `tpWall${useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
}

// The wordmark's round letters dip a hair under the baseline.
const UNDERHANG = 1;

function MarkShapes({
  c,
  gid,
  flat,
}: {
  c: LogoColors;
  gid: string;
  flat: boolean;
}) {
  const dot = flat ? FLAT_DOT : MARK_DOT;
  return (
    <>
      {flat ? null : (
        <Defs>
          <LinearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <Stop
              offset="0"
              stopColor={c.wall[0]}
              stopOpacity={c.wallOpacity[0]}
            />
            <Stop
              offset="1"
              stopColor={c.wall[1]}
              stopOpacity={c.wallOpacity[1]}
            />
          </LinearGradient>
        </Defs>
      )}
      <Path d={ARCH_D} fill={c.arch} />
      {flat ? null : <Path d={PANEL_D} fill={`url(#${gid})`} />}
      <Circle cx={dot.cx} cy={dot.cy} r={dot.r} fill={c.dot} />
    </>
  );
}

function WordShapes({ c }: { c: LogoColors }) {
  return (
    <>
      <Path d={WORD_D} fill={c.ink} />
      <Circle cx={WORD_DOT.cx} cy={WORD_DOT.cy} r={WORD_DOT.r} fill={c.iDot} />
    </>
  );
}

/** The arch on its own. Decorative unless `label` is set: a screen that
 *  shows it names ThirdPlace in text nearby. `flat` drops the inside wall
 *  (small sizes). */
export function LogoMark({
  height = 44,
  surface,
  flat = false,
  label,
}: {
  height?: number;
  surface?: LogoSurface;
  flat?: boolean;
  label?: string;
}) {
  const c = logoColors(useSurface(surface));
  const gid = useGradientId();
  return (
    <Svg
      width={(height * MARK_W) / MARK_H}
      height={height}
      viewBox={`0 0 ${MARK_W} ${MARK_H}`}
      accessible={!!label}
      accessibilityRole={label ? "image" : undefined}
      accessibilityLabel={label}
      importantForAccessibility={label ? "yes" : "no-hide-descendants"}
    >
      <MarkShapes c={c} gid={gid} flat={flat} />
    </Svg>
  );
}

/** The wordmark alone; `height` is its cap-to-baseline box with the i-dot. */
export function LogoWordmark({
  height = 24,
  surface,
}: {
  height?: number;
  surface?: LogoSurface;
}) {
  const c = logoColors(useSurface(surface));
  const boxH = WORD_TOP + UNDERHANG;
  return (
    <Svg
      width={(height * WORD_W) / boxH}
      height={height}
      viewBox={`0 ${-WORD_TOP} ${WORD_W} ${boxH}`}
      accessible
      accessibilityRole="image"
      accessibilityLabel="ThirdPlace"
    >
      <WordShapes c={c} />
    </Svg>
  );
}

/** The arch beside the wordmark; `height` is the arch's height. */
export function LogoLockup({
  height = 28,
  surface,
}: {
  height?: number;
  surface?: LogoSurface;
}) {
  const c = logoColors(useSurface(surface));
  const gid = useGradientId();
  const boxH = MARK_H + UNDERHANG;
  return (
    <Svg
      width={(height * LOCKUP_W) / MARK_H}
      height={(height * boxH) / MARK_H}
      viewBox={`0 0 ${LOCKUP_W} ${boxH}`}
      accessible
      accessibilityRole="image"
      accessibilityLabel="ThirdPlace"
    >
      <MarkShapes c={c} gid={gid} flat={false} />
      <G transform={`translate(${MARK_W + LOCKUP_GAP} ${MARK_H})`}>
        <WordShapes c={c} />
      </G>
    </Svg>
  );
}
