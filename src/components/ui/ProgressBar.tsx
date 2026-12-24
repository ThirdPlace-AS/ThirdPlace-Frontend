// The one progress bar (user 2026-12-17: the wizards' bar matches the
// onboarding's): a thin grey track with an ember fill that eases to its new
// width, still under Reduser bevegelse. Moved here from the onboarding's
// SignupBar so the onboarding, Legg til and the business sign-up share it.
// TalkBack reads the label and a value text ("Fremdrift, 15 prosent"). No
// min/max/now range: React Native hands Android a plain integer range, and
// TalkBack read it as a bare number ahead of the label ("15. Fremdrift",
// "2. 2 av 8"; TalkBack walk 0996).
import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { duration, easing } from "@/theme/motion";

const [x1, y1, x2, y2] = easing.standard;
const BAR_EASE = Easing.bezier(x1, y1, x2, y2);

export function ProgressBar({
  fill,
  label = "Fremdrift",
  valueText,
  inset = 16,
}: {
  /** 0–1. */
  fill: number;
  label?: string;
  /** Read after the label; defaults to the percentage, null reads none
   *  (when the label already says it, like "2 av 8"). */
  valueText?: string | null;
  /** Side margin in pt (the onboarding's 16; 0 inside a padded header). */
  inset?: number;
}) {
  const reduced = useReducedMotion();
  const w = useSharedValue(fill);
  useEffect(() => {
    w.set(
      reduced
        ? fill
        : withTiming(fill, { duration: duration.base, easing: BAR_EASE }),
    );
  }, [fill, reduced, w]);
  const style = useAnimatedStyle(() => ({ width: `${w.get() * 100}%` }));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={
        valueText === null
          ? undefined
          : { text: valueText ?? `${Math.round(fill * 100)} prosent` }
      }
      // A style margin: the mx-6 class never reached this view on Android
      // (audit 0686).
      style={{ marginHorizontal: inset }}
      className="h-1 overflow-hidden rounded-full bg-line"
    >
      <Animated.View style={style}>
        <View className="h-1 rounded-full bg-ember" />
      </Animated.View>
    </View>
  );
}
