// FollowButton (docs/design/DESIGN_SYSTEM.md §5) — "Følg" (ink) morphs to
// "Følger" (quiet muted), both with Button's 8 px corner (2026-12-19). The label cross-fades to confirm the tap. Following is local demo state wherever it is used.
import { useState } from "react";
import Animated, { FadeIn } from "react-native-reanimated";
import { useReducedMotion } from "@/hooks/useReducedMotion";

import { duration, touchTarget } from "@/theme";

import { followButtonClass } from "./base/button";
import { Pressable } from "./Pressable";
import { Text } from "./Text";

export function FollowButton({
  following,
  onPress,
  size = "sm",
  name,
  fullWidth = false,
  followLabel = "Følg",
}: {
  following: boolean;
  onPress: () => void;
  /** xs = Varsler's rows (32 tall, at least 96 wide: user 2026-12-25, the
   *  Instagram notifications reference), sm = list rows (36), md = a person
   *  page (40, same as Button sm; user 2026-12-18: «follow and message
   *  button need to be smaller»). */
  size?: "xs" | "sm" | "md";
  /** Who is followed — makes the label specific for screen readers. */
  name?: string;
  fullWidth?: boolean;
  /** Label while not following, e.g. "Følg tilbake" for a follower (PDF p13). */
  followLabel?: string;
}) {
  const reduced = useReducedMotion();
  // The cross-fade confirms a tap, so it plays only once the state has
  // changed. On first mount there is nothing to confirm, and a label fading
  // in as the list mounts during the page's push could stay at its first
  // frame, invisible (walk 3 2026-12-25: Oppdag folk's first five buttons
  // drew blank once).
  const [shown, setShown] = useState(following);
  const [changed, setChanged] = useState(false);
  if (following !== shown) {
    setShown(following);
    setChanged(true);
  }
  const height = size === "md" ? 40 : size === "xs" ? 32 : 36;
  return (
    <Pressable
      accessibilityRole="button"
      // 32, 36 or 40 dp tall: topped up to the 48 dp target (md since the
      // design review of 2026-12-19, 0885; 48 since the audit of 2026-12-24).
      hitSlop={{
        top: (touchTarget - height) / 2,
        bottom: (touchTarget - height) / 2,
      }}
      accessibilityLabel={
        following
          ? `Slutt å følge${name ? ` ${name}` : ""}`
          : `${followLabel}${name ? ` ${name}` : ""}`
      }
      accessibilityState={{ selected: following }}
      press="small"
      onPress={onPress}
      className={fullWidth ? "w-full" : undefined}
      contentClassName={followButtonClass({ size, following })}
      contentStyle={size === "xs" ? { height, minWidth: 96 } : { height }}
    >
      <Animated.View
        key={following ? "on" : "off"}
        entering={
          reduced || !changed ? undefined : FadeIn.duration(duration.fast)
        }
      >
        {/* Button's label weight, so Følg reads like Melding beside it
            (sheets review 2026-12-24: 600 against 500). */}
        <Text
          variant="label"
          weight="medium"
          tone={following ? "ink" : "onInk"}
        >
          {following ? "Følger" : followLabel}
        </Text>
      </Animated.View>
    </Pressable>
  );
}
