// The one progress bar (user 2026-12-17: the wizards' bar matches the
// onboarding's): a thin grey track with an ember fill that eases to its new
// width, still under Reduser bevegelse. Moved here from the onboarding's
// SignupBar so the onboarding, Legg til and the business sign-up share it.
// TalkBack reads the label and a value text ("Fremdrift, 15 prosent"). No
// min/max/now range: React Native hands Android a plain integer range, and
// TalkBack read it as a bare number ahead of the label ("15. Fremdrift",
// "2. 2 av 8"; TalkBack walk 0996).
// Also a meter (fix-all 2026-12-25): `tone` ink or warning for a filled
// share that is not a flow's progress (a listing's capacity), `size="md"`
// for the 8 pt bar inside a card, and `decorative` when the figures stand
// in text beside it, so a screen reader does not hear them twice.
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

export type ProgressTone = "ember" | "ink" | "warning";

// Literal class names so Tailwind generates them.
const FILL: Record<ProgressTone, string> = {
  ember: "bg-ember",
  ink: "bg-ink",
  warning: "bg-warning",
};
// Heights in real pt as a style: h-1/h-2 use the 14 px rem (3.5/7 pt; phone
// check 2026-12-25 measured the meter at 7).
const HEIGHT = { sm: 4, md: 8 } as const;

export function ProgressBar({
  fill,
  label = "Fremdrift",
  valueText,
  inset = 16,
  tone = "ember",
  size = "sm",
  decorative = false,
}: {
  /** 0–1. */
  fill: number;
  label?: string;
  /** Read after the label; defaults to the percentage, null reads none
   *  (when the label already says it, like "2 av 8"). */
  valueText?: string | null;
  /** Side margin in pt (the onboarding's 16; 0 inside a padded header). */
  inset?: number;
  /** The fill: ember for a flow's progress (default), ink or warning for
   *  a meter (warning once it is full). */
  tone?: ProgressTone;
  /** "sm" the 4 pt flow bar (default), "md" an 8 pt meter in a card. */
  size?: keyof typeof HEIGHT;
  /** Hidden from screen readers: the figures it draws are in text beside
   *  it. No label or value is read then. */
  decorative?: boolean;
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
  const a11y = decorative
    ? ({
        accessible: false,
        importantForAccessibility: "no-hide-descendants",
        accessibilityElementsHidden: true,
      } as const)
    : ({
        accessible: true,
        accessibilityRole: "progressbar",
        accessibilityLabel: label,
        accessibilityValue:
          valueText === null
            ? undefined
            : { text: valueText ?? `${Math.round(fill * 100)} prosent` },
      } as const);
  return (
    <View
      {...a11y}
      testID="progress-bar"
      // A style margin: the mx-6 class never reached this view on Android
      // (audit 0686).
      style={{ marginHorizontal: inset, height: HEIGHT[size] }}
      className="overflow-hidden rounded-full bg-line"
    >
      <Animated.View style={style}>
        <View
          className={`rounded-full ${FILL[tone]}`}
          style={{ height: HEIGHT[size] }}
        />
      </Animated.View>
    </View>
  );
}
