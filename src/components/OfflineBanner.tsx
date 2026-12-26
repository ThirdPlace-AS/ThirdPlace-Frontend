// «Ingen internettforbindelse» while the phone has no network (src/lib/network.ts).
// A small ink pill that touches pass through: the screen under it stays
// usable, and screens that load show their own error with «Prøv igjen». It
// sits just above the tab bar (user 2026-12-26, after the phone check: at the
// top it covered the map's search bar and page titles); on a page without
// the bar it sits higher, clear of a bottom button. Sveip's deck fills the
// bottom with its buttons, so there it sits under the deck's top row, over
// the photo (phone check 2026-12-26). It slides in and out
// unless «Reduser bevegelse» is on, and screen readers hear it once.
import { useSegments } from "expo-router";
import { useEffect, useRef } from "react";
import { AccessibilityInfo, View } from "react-native";
import Animated, {
  FadeInDown,
  FadeInUp,
  FadeOutDown,
  FadeOutUp,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, Text } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useOnline, watchNetwork } from "@/lib/network";
import { duration, useElevation } from "@/theme";

export const OFFLINE_LABEL = "Ingen internettforbindelse";

/** The tab bar's height above the bottom inset (React Navigation's bar). */
const TAB_BAR = 49;
/** A page's bottom button: 48 dp tall with 16 dp around it. */
const PAGE_FOOTER = 80;
/** Room between the pill and what it sits above. */
const GAP = 8;
/** On Sveip: below the status bar and the deck's tabs and filter row. */
const SWIPE_TOP = 72;
/** How far the pill reaches up from where it sits (its height + the gap):
 *  the map's «Kart» pill lifts by this while offline. */
export const OFFLINE_PILL_SPACE = 48;

/** Where the pill's bottom sits above the inset: over the tab bar on a tab,
 *  over a bottom button elsewhere. */
export function offlinePillBottom(onTab: boolean): number {
  return (onTab ? TAB_BAR : PAGE_FOOTER) + GAP;
}

export function OfflineBanner() {
  const online = useOnline();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const elev = useElevation();
  const was = useRef(online);
  const segments = useSegments() as string[];
  const onTab = segments[0] === "(tabs)";
  const onSwipe = onTab && segments.includes("swipe");

  // The phone's own network reading (NetInfo), for as long as the app runs.
  useEffect(() => watchNetwork(), []);

  useEffect(() => {
    if (was.current && !online)
      AccessibilityInfo.announceForAccessibility(OFFLINE_LABEL);
    else if (!was.current && online)
      AccessibilityInfo.announceForAccessibility("Tilkoblet igjen");
    was.current = online;
  }, [online]);

  if (online) return null;
  return (
    <Animated.View
      pointerEvents="none"
      entering={
        reduced
          ? undefined
          : (onSwipe ? FadeInUp : FadeInDown).duration(duration.base)
      }
      exiting={
        reduced
          ? undefined
          : (onSwipe ? FadeOutUp : FadeOutDown).duration(duration.fast)
      }
      style={{
        position: "absolute",
        ...(onSwipe
          ? { top: insets.top + SWIPE_TOP }
          : { bottom: insets.bottom + offlinePillBottom(onTab) }),
        left: 0,
        right: 0,
        alignItems: "center",
      }}
    >
      <View
        accessible
        accessibilityRole="alert"
        accessibilityLabel={OFFLINE_LABEL}
        className="flex-row items-center gap-2 rounded-full bg-ink px-4 py-2"
        style={elev.e3}
      >
        <Icon name="cloud-offline-outline" size="sm" tone="onInk" />
        <Text variant="label" tone="onInk">
          {OFFLINE_LABEL}
        </Text>
      </View>
    </Animated.View>
  );
}
