// Icon (docs/design/DESIGN_SYSTEM.md §3 "Icons") — the single entry point for
// glyphs: Ionicons, plus ThirdPlace SVG glyphs ("tp-…", see ./glyphs) for the
// concepts Ionicons has no honest glyph for. Sizes and colours come from tokens only.
// Decorative by default (hidden from screen readers); the surrounding control
// carries the label.
import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";

import { iconSize, useThemeColors, type IconSize } from "@/theme";

import { glyphs, isGlyph, type GlyphName } from "./glyphs";
import { useTextSize } from "./Text";

export type IoniconName = ComponentProps<typeof Ionicons>["name"];
export type IconName = IoniconName | GlyphName;

export type IconTone =
  | "ink"
  | "muted"
  /** The grey that marks an idle control's outline (an unpicked radio ring,
   *  as the checkbox's `border-edge` box). */
  | "edge"
  | "onInk"
  | "ember"
  | "onEmber"
  | "success"
  | "danger"
  | "warning"
  | "onMedia";

export type IconProps = {
  name: IconName;
  size?: IconSize;
  tone?: IconTone;
  /** Escape hatch for animated/interpolated colours only. */
  color?: string;
  /** Grows with the text beside it (the phone's font size and «Større
   *  tekst»), up to 1.5 times (HIG review DS-08, 0857). For icons that sit
   *  with a label in a row, chip or button; map pins, tab icons, fixed
   *  buttons and hero glyphs keep their size. */
  followText?: boolean;
};

/** How far an icon beside text grows with it. */
export const ICON_TEXT_CAP = 1.5;

export function Icon(props: IconProps) {
  return props.followText ? (
    <TextIcon {...props} />
  ) : (
    <Glyph {...props} px={iconSize[props.size ?? "lg"]} />
  );
}

function TextIcon(props: IconProps) {
  const grow = Math.min(Math.max(useTextSize(), 1), ICON_TEXT_CAP);
  return (
    <Glyph {...props} px={Math.round(iconSize[props.size ?? "lg"] * grow)} />
  );
}

function Glyph({ name, tone = "ink", color, px }: IconProps & { px: number }) {
  const c = useThemeColors();
  // A glyph is foreground, like text: "danger" takes the error text's red
  // (salmon in dark), so a red icon and its red label never differ (design
  // audit 2026-12-25: the icon took the fill red, #C13515 on dark).
  const tint = color ?? (tone === "danger" ? c.dangerText : c[tone]);
  if (isGlyph(name)) {
    const Svg = glyphs[name];
    return <Svg size={px} color={String(tint)} />;
  }
  return (
    <Ionicons
      name={name}
      size={px}
      color={tint}
      accessible={false}
      importantForAccessibility="no"
    />
  );
}
