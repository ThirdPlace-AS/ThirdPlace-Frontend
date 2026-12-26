// «Ingen internettforbindelse» while the phone has no network (src/lib/network.ts).
// A small ink pill under the status bar that touches pass through, as the
// offline line in Instagram or Google Maps: the screen under it stays usable,
// and screens that load show their own error with «Prøv igjen». It slides in
// and out unless «Reduser bevegelse» is on, and screen readers hear it once.
import { useEffect, useRef } from "react";
import { AccessibilityInfo, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, Text } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useOnline } from "@/lib/network";
import { duration, useElevation } from "@/theme";

export const OFFLINE_LABEL = "Ingen internettforbindelse";

export function OfflineBanner() {
  const online = useOnline();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const elev = useElevation();
  const was = useRef(online);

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
      entering={reduced ? undefined : FadeInUp.duration(duration.base)}
      exiting={reduced ? undefined : FadeOutUp.duration(duration.fast)}
      style={{
        position: "absolute",
        top: insets.top + 8,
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
