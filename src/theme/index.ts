// Typed re-export of the design tokens (see tokens.js and docs/design/DESIGN_SYSTEM.md).
// tokens.js stays CommonJS so tailwind.config.js (Node) can require() it.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const tokens = require("./tokens.js") as {
  palette: { light: Record<string, string>; dark: Record<string, string> };
  brandGradient: [string, string, string];
  mapPalette: Record<string, string>;
  colors: Record<string, string>;
  radius: Record<string, string>;
  spacing: Record<string, string>;
  touchTarget: number;
  fontSize: Record<string, [string, { lineHeight?: string }]>;
};

export const palette = tokens.palette;
/** Airbnb button gradient stops (left → right) for Button variant "ember". */
export const brandGradient = tokens.brandGradient;
/** Map pin colours per marker category + night label colours (map art). */
export const mapPalette = tokens.mapPalette;
/** Light hex values (back-compat). Prefer `useThemeColors()` for native colour props. */
export const colors = tokens.colors;
export const radius = tokens.radius;
/** Type scale per Text variant: [size, { lineHeight }] in px strings. */
export const fontSizes = tokens.fontSize;
export const spacing = tokens.spacing;
/** Screen side padding in dp, for styles that need the number (e.g. a
 * negative margin so a horizontal chip row bleeds to the screen edge). */
export const gutterPx = parseFloat(tokens.spacing.gutter ?? "16");
/** The one touch-target size in dp (48): hitSlop maths and minHeight styles.
 * Classes: h-target, w-target, min-h-target, min-w-target. */
export const touchTarget = tokens.touchTarget;
export default tokens;

// Motion tokens (see motion.ts) — re-exported for `import { motion } from "@/theme"`.
export {
  motion,
  duration,
  spring,
  easing,
  presentation,
  press,
  gesture,
  type PressPreset,
} from "./motion";
export {
  elevationFor,
  ON_MEDIA_HALO,
  useElevation,
  useRaisedEdge,
  type Elevation,
  type ElevationLevel,
} from "./elevation";
export { iconSize, iconStroke, type IconSize } from "./icons";
export {
  useScheme,
  useThemeColors,
  useSchemePreference,
  setSchemePreference,
  getSchemePreference,
  SCHEME_PREFERENCES,
  type Scheme,
  type SchemePreference,
  type ThemeColors,
} from "./scheme";
export { headBandColors, media } from "./media";
