// Skeleton (docs/design/DESIGN_SYSTEM.md §4 "Loading") — calm placeholder
// blocks that pulse while a list loads. Static under reduced motion. Group them
// in <SkeletonList> so screen readers hear one "Laster" instead of each block.
import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  cancelAnimation,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useReducedMotion } from "@/hooks/useReducedMotion";

import { duration } from "@/theme";

import { skeletonClass, type SkeletonRadius } from "./base/skeleton";

export type { SkeletonRadius };

const PULSE_LOW = 0.55;

/** Starts a skeleton pulse (UI thread, so it runs while JS is busy). */
export function startPulse(pulse: SharedValue<number>) {
  pulse.value = withRepeat(
    withTiming(1, { duration: duration.shimmer }),
    -1,
    true,
  );
}

/** Stops it, back at rest. */
export function stopPulse(pulse: SharedValue<number>) {
  cancelAnimation(pulse);
  pulse.value = PULSE_LOW;
}

export function Skeleton({
  height = 16,
  width,
  rounded: radius = "md",
  pulse,
}: {
  height?: number;
  width?: number | `${number}%`;
  rounded?: SkeletonRadius;
  /** A pulse its owner starts and stops (startPulse / stopPulse), for a
   *  placeholder that stays mounted while hidden, e.g. the map's waiting
   *  page sheet (0583). Without it the block pulses while mounted. */
  pulse?: SharedValue<number>;
}) {
  const own = useSharedValue(PULSE_LOW);
  const opacity = pulse ?? own;
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || pulse) return;
    startPulse(own);
  }, [own, pulse, reduced]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={[{ height, width: width ?? "100%" }, style]}>
      <View className={skeletonClass({ rounded: radius })} />
    </Animated.View>
  );
}

/** Card-shaped placeholder (photo + two lines), e.g. map browse cards. The
 *  photo has the browse card's shape (aspect 1.05, `lg` corners, 12 above
 *  the text), so the list does not jump when the cards arrive. */
export function SkeletonCard({ media = false }: { media?: boolean }) {
  return (
    <View className="gap-3">
      {media ? (
        <View
          className="w-full overflow-hidden rounded-lg"
          style={{ aspectRatio: 1.05 }}
        >
          <Skeleton height={9999} rounded="sm" />
        </View>
      ) : null}
      <View className="gap-2">
        <Skeleton height={16} width="60%" />
        <Skeleton height={12} width="40%" />
      </View>
    </View>
  );
}

/** Row placeholder (avatar + two lines), e.g. chat or people lists. */
export function SkeletonRow() {
  return (
    <View className="flex-row items-center gap-3 py-2">
      {/* 40: the md Avatar the loaded row draws. */}
      <Skeleton height={40} width={40} rounded="full" />
      <View className="flex-1 gap-2">
        <Skeleton height={14} width="55%" />
        <Skeleton height={12} width="80%" />
      </View>
    </View>
  );
}

export function SkeletonList({
  count = 3,
  variant = "row",
  label,
}: {
  count?: number;
  variant?: "row" | "card" | "mediaCard";
  /** What is loading («Laster steder»), never a bare «Laster» (HIG review
   *  DS-19, 0857). */
  label: string;
}) {
  return (
    <View
      accessible
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      className={variant === "row" ? "gap-1" : "gap-6"}
    >
      {Array.from({ length: count }, (_, i) =>
        variant === "row" ? (
          <SkeletonRow key={i} />
        ) : (
          <SkeletonCard key={i} media={variant === "mediaCard"} />
        ),
      )}
    </View>
  );
}
