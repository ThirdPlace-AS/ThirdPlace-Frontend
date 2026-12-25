// IconDisc — the round (or square) tinted plate behind a row's leading glyph
// (audit 2026-12-24 #8: about twenty-five hand-built `h-10 w-10 items-center
// justify-center rounded-full bg-surfaceMuted` shells). Decorative: the row
// it sits in carries the label, so the disc is hidden from screen readers.
//
// Sizes keep the steps the screens used (NativeWind's 14 px rem): sm 35 px,
// md 38.5 px, lg 42 px; xl 70 px heads an empty or error state (StateView).
// Not a touch target: a tappable glyph is IconButton.
import type { ReactNode } from "react";
import { View } from "react-native";

import { cn } from "@/lib/utils";

export type IconDiscSize = "sm" | "md" | "lg" | "xl";
export type IconDiscTone = "muted" | "success" | "ember" | "danger";

const SIZE: Record<IconDiscSize, string> = {
  sm: "h-10 w-10",
  md: "h-11 w-11",
  lg: "h-12 w-12",
  xl: "h-20 w-20",
};
const TONE: Record<IconDiscTone, string> = {
  muted: "bg-surfaceMuted",
  success: "bg-success/15",
  ember: "bg-ember/15",
  danger: "bg-danger/15",
};

export function IconDisc({
  children,
  size = "sm",
  tone = "muted",
  square = false,
  className,
}: {
  children: ReactNode;
  size?: IconDiscSize;
  tone?: IconDiscTone;
  /** The `sm` radius instead of a circle (a field's leading plate). */
  square?: boolean;
  className?: string;
}) {
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      className={cn(
        "items-center justify-center",
        SIZE[size],
        square ? "rounded-sm" : "rounded-full",
        TONE[tone],
        className,
      )}
    >
      {children}
    </View>
  );
}
