// Text primitive (docs/design/DESIGN_SYSTEM.md §3 "Typography").
// Use `variant` for size/line-height and `tone` for colour instead of raw
// `text-sm`/`text-[11px]`/`font-bold` classes. Weight picks the font family
// (custom fonts need one family per weight on Android).
import { createContext, useContext, type Ref } from "react";
import {
  Text as RNText,
  useWindowDimensions,
  type TextProps as RNTextProps,
  type TextInstance,
} from "react-native";

import { useTextScale } from "@/lib/a11yPrefs";
import { fontSizes } from "@/theme";
import { fontFamilyFor, type FontWeight } from "@/theme/fonts";

import {
  TextClassContext,
  textClass,
  type TextTone,
  type TextVariant,
} from "./base/text";

export type { TextTone, TextVariant };

const DEFAULT_WEIGHT: Record<TextVariant, FontWeight> = {
  display: "semibold",
  h1: "semibold",
  h2: "semibold",
  title: "semibold",
  body: "regular",
  label: "semibold",
  caption: "regular",
  micro: "semibold",
};

// Size and line height per variant (tokens.js fontSize), for "Større tekst"
// (Tilgjengelighet, Phase 15): the class sets the normal size, a style scales
// it. The phone's own font size still applies on top (allowFontScaling).
/**
 * The most the text may grow, «Større tekst» and the phone's font size
 * together (onboarding sets 2.0: its layouts hold up to there; spec R-29).
 * None by default.
 */
export const TextScaleCap = createContext<number | null>(null);

/** «Større tekst» as this place in the app draws it (TextScaleCap
 *  applied): for sizes outside Text, such as a TextInput's font. */
export function useInAppTextScale(): number {
  const cap = useContext(TextScaleCap);
  const own = useTextScale();
  return cap ? Math.min(own, cap) : own;
}

/** From here on the text counts as large: «Større tekst» alone, or the
 *  phone's own size at 1.15 or more. */
export const LARGE_TEXT_AT = 1.15;

/**
 * True when text is drawn at least one step larger than normal, the phone's
 * font size and «Større tekst» together (capped like Text). A title that
 * keeps to one line at normal size may then take two, and rows that sit
 * side by side may stack (HIG review DS-04, PHONE-01–04, 0837: a long
 * Norwegian title lost its end with no way to read it).
 */
export function useLargeText(): boolean {
  return useTextSize() >= LARGE_TEXT_AT;
}

/**
 * How much larger text is drawn than at normal size: the phone's font size
 * and «Større tekst» together, capped like Text. Icons beside text follow it
 * (Icon `followText`; HIG review DS-08, 0857).
 */
export function useTextSize(): number {
  const { fontScale } = useWindowDimensions();
  const cap = useContext(TextScaleCap);
  const both = useInAppTextScale() * (fontScale || 1);
  return cap ? Math.min(both, cap) : both;
}

/** One line at normal size, two once the text is large. */
export function useTitleLines(): 1 | 2 {
  return useLargeText() ? 2 : 1;
}

export type TitleWrap = Pick<
  RNTextProps,
  "numberOfLines" | "android_hyphenationFrequency"
>;

/**
 * A title's lines, to spread on its Text: one at normal size; two once the
 * text is large, broken at a written hyphen or between syllables. React
 * Native's default hyphenation ("none") also stops Android breaking at a
 * written hyphen, so «Morgenløp-gjengen» broke mid-letter at the phone's
 * font size 1.3 (phone check, 0844). iOS breaks at hyphens either way.
 */
export function useTitleWrap(): TitleWrap {
  return useTitleLines() === 2
    ? { numberOfLines: 2, android_hyphenationFrequency: "normal" }
    : { numberOfLines: 1 };
}

const px = (v: string | undefined) => parseFloat(v ?? "0");
function scaled(variant: TextVariant, scale: number) {
  const [size, meta] = fontSizes[variant] ?? ["16px", {}];
  return {
    fontSize: px(size) * scale,
    lineHeight: px(meta.lineHeight) * scale || undefined,
  };
}

/** Headings get the header role by default so screen readers can jump between them. */
const HEADING: ReadonlySet<TextVariant> = new Set(["display", "h1", "h2"]);

export type TextProps = RNTextProps & {
  /** The native text, e.g. to send a screen reader to it (useFocusOnMount). */
  ref?: Ref<TextInstance>;
  variant?: TextVariant;
  weight?: FontWeight;
  tone?: TextTone;
  className?: string;
};

export function Text({
  variant = "body",
  weight,
  tone,
  className,
  style,
  accessibilityRole,
  ...rest
}: TextProps) {
  const fontFamily = fontFamilyFor(weight ?? DEFAULT_WEIGHT[variant]);
  const cap = useContext(TextScaleCap);
  const scale = useInAppTextScale();
  // An explicit tone wins; else the colour a parent component set (base
  // TextClassContext); else ink.
  const contextTone = useContext(TextClassContext);
  return (
    <RNText
      accessibilityRole={
        accessibilityRole ?? (HEADING.has(variant) ? "header" : undefined)
      }
      className={`${textClass({ variant, tone: tone ?? contextTone })}${
        className ? ` ${className}` : ""
      }`}
      style={[
        scale === 1
          ? { fontFamily }
          : { fontFamily, ...scaled(variant, scale) },
        style,
      ]}
      // The phone's size multiplies ours: cap the product, not each.
      maxFontSizeMultiplier={cap ? cap / scale : undefined}
      {...rest}
    />
  );
}
