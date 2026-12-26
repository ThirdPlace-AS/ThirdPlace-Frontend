// Loader (DESIGN_SYSTEM §4 "Loading"): spinner + short label for waits longer
// than 2 s (useLoadPhase → "loader"). Shorter waits use a skeleton instead.
// One polite busy element for screen readers.
import { ActivityIndicator, View } from "react-native";

import { useElevation, useRaisedEdge, useThemeColors } from "@/theme";

import { Text } from "./Text";

export function Loader({
  label,
  variant = "inline",
}: {
  /** What is loading («Laster steder …»), never a bare «Laster» (HIG
   *  review DS-19, 0857). */
  label: string;
  /** "inline" sits in the content; "pill" floats on a surface (map). */
  variant?: "inline" | "pill";
}) {
  const c = useThemeColors();
  // The pill floats over the map like the other map controls: the floating
  // shadow in light, the hairline edge in dark (no shadows there).
  const lift = useElevation().e2;
  const edge = useRaisedEdge();
  const pill = variant === "pill";
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      accessibilityLiveRegion="polite"
      className={
        pill
          ? `flex-row items-center gap-2 self-center rounded-full bg-surface px-4 py-2 ${edge}`
          : "flex-row items-center justify-center gap-2 py-6"
      }
      style={pill ? lift : undefined}
    >
      <ActivityIndicator color={c.ink} />
      <Text variant="caption" tone="muted">
        {label}
      </Text>
    </View>
  );
}
