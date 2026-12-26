// Segmented — one choice out of a few (two to four) short options in a single
// track, the picked one on a raised thumb that slides to it (user 2026-12-13,
// 0747: the onboarding's three-stop scales take this in place of a slider).
// Before an answer no thumb shows; the first pick places it without a slide.
// Layering per CLAUDE.md: core Pressable/View carry className, the thumb's
// Animated.View takes style only.
import { memo, useEffect, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { motion, touchTarget, useElevation, useRaisedEdge } from "@/theme";

import { Pressable } from "./Pressable";
import { Text } from "./Text";

const PAD = 4;
const EASE = Easing.bezier(...motion.easing.standard);

export type SegmentedProps = {
  options: readonly string[];
  /** The picked option's index, or null before an answer. */
  index: number | null;
  onChange: (index: number) => void;
  /** Accessible name for the group. */
  label?: string;
  /** Can't be changed now: the whole control fades, no press. */
  disabled?: boolean;
};

export const Segmented = memo(function Segmented({
  options,
  index,
  onChange,
  label,
  disabled = false,
}: SegmentedProps) {
  const reduced = useReducedMotion();
  const lift = useElevation().e1;
  const edge = useRaisedEdge();
  const [w, setW] = useState(0);
  const seg = w > 0 ? (w - PAD * 2) / options.length : 0;
  const x = useSharedValue(0);
  const [placed, setPlaced] = useState(false);

  useEffect(() => {
    if (index == null || seg === 0) return;
    const to = index * seg;
    // The first answer (or a new width) places the thumb; later ones slide.
    if (!placed || reduced) {
      x.set(to);
      setPlaced(true);
    } else {
      x.set(withTiming(to, { duration: motion.duration.base, easing: EASE }));
    }
    // `placed` is read, not a trigger: a re-run on it would only repeat the set.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, seg, reduced, x]);

  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }],
  }));

  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);

  return (
    <View
      onLayout={onLayout}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      className="flex-row rounded-full bg-surfaceMuted p-1"
    >
      {index != null && seg > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              top: PAD,
              bottom: PAD,
              left: PAD,
              width: seg,
              opacity: placed ? 1 : 0,
            },
            thumb,
          ]}
        >
          <View
            className={`flex-1 rounded-full bg-surface ${edge}`}
            style={lift}
          />
        </Animated.View>
      ) : null}
      {options.map((o, i) => {
        const on = i === index;
        return (
          <Pressable
            key={o}
            accessibilityRole="radio"
            accessibilityState={{ checked: on, disabled }}
            disabled={disabled}
            accessibilityLabel={o.replace(/\n/g, " ")}
            onPress={() => onChange(i)}
            // The sliding thumb answers a press on release; while held an
            // unpicked option dims, so the press shows (state audit
            // 2026-12-26). The picked one stays still.
            feedback={on ? "none" : "dim"}
            // A real 48 dp row (a style: NativeWind's height steps use a
            // 14 px rem).
            style={{ minHeight: touchTarget }}
            className="flex-1 items-center justify-center px-2 py-2"
          >
            <Text
              variant="label"
              // label is 600 by default: the pick keeps it, the rest read lighter.
              weight={on ? undefined : "medium"}
              tone={on ? "ink" : "muted"}
              className="text-center"
              numberOfLines={2}
            >
              {o}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
});
