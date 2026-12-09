// The onboarding's one progress bar, shared with the two pages after it
// («Lag kontoen din» and «Sjekk innboksen», spec §2.23–2.24 round 23): the
// last segment «Til slutt» runs 22 → account → code, full on the code page.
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

import { useOnbDraft } from "./draft";
import { barFill } from "./flow";
import { useRevealHas } from "./steps/revealSteps";

const [x1, y1, x2, y2] = easing.standard;
const BAR_EASE = Easing.bezier(x1, y1, x2, y2);

export function ProgressBar({ fill }: { fill: number }) {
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
  const pct = Math.round(fill * 100);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Fremdrift"
      accessibilityValue={{ min: 0, max: 100, now: pct }}
      // Inset 16 pt on a grey (line) track like the prototype's .prog; the
      // mx-6 class never reached this view on Android (audit 0686).
      style={{ marginHorizontal: 16 }}
      className="h-1 overflow-hidden rounded-full bg-line"
    >
      <Animated.View style={style}>
        <View className="h-1 rounded-full bg-ember" />
      </Animated.View>
    </View>
  );
}

/** The bar as it stands on the account page or the code page. */
export function SignupBar({ at }: { at: "reg" | "code" }) {
  const skippedAll = useOnbDraft((s) => s.skippedAll);
  const revealHas = useRevealHas();
  return <ProgressBar fill={barFill(at, { skippedAll, revealHas })} />;
}
