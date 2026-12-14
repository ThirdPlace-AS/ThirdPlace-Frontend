// StickyFooter (docs/design/DESIGN_SYSTEM.md §4): the primary action of a
// flow or single-goal screen, pinned below the scroll area so it is never
// pushed below the fold on a short phone. A hairline and the page background
// separate it from content scrolling underneath.
//
// Place it as a sibling AFTER the ScrollView (inside a KeyboardAvoider
// when the screen has inputs). `safeBottom` adds the bottom inset for screens
// whose <Screen> does not pad the bottom edge (stack routes use edges top).
import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export function StickyFooter({
  children,
  safeBottom = false,
  surface = false,
  border = true,
}: {
  children: ReactNode;
  safeBottom?: boolean;
  /** The surface colour, not the page's: onboarding's footer (the
   *  prototype's .foot), a band of its own in dark (parity audit
   *  2026-12-13). Same as the page in light. */
  surface?: boolean;
  /** The hairline on top. Off where nothing scrolls under the footer
   *  (the prototype's code and done screens, #s-code/#s-done .foot). */
  border?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      className={`gap-3 px-gutter pt-3 ${
        border ? "border-t border-line" : ""
      } ${surface ? "bg-surface" : "bg-background"}`}
      style={{ paddingBottom: safeBottom ? Math.max(insets.bottom, 12) : 12 }}
    >
      {children}
    </View>
  );
}
