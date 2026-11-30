import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";

import { HintBanner } from "@/components/HintBanner";
import { useDeviceSettingsReady } from "@/lib/deviceSettings";
import { claimHint, markHintSeen, useHintSeen } from "@/lib/hints";

// The map's one-time tip (founder 2026-11-29, D5; onboarding report R7): on
// a first visit, under the mode tabs, «Trykk på en nål for å se hva som
// skjer». Once per phone, one tip per session (src/lib/hints.ts); claimed
// only after the device settings are read, so a phone that has seen it never
// shows it again. Gone on «Skjønner» or the first pin tap (map.tsx).
export function MapPinHint() {
  const ready = useDeviceSettingsReady();
  const seen = useHintSeen("mapPinTap");
  const [claimed, setClaimed] = useState(false);
  useFocusEffect(
    useCallback(() => {
      if (ready && claimHint("mapPinTap")) setClaimed(true);
    }, [ready]),
  );
  if (!claimed || seen) return null;
  return (
    <View className="px-gutter">
      <HintBanner
        icon="hand-left-outline"
        text="Trykk på en nål for å se hva som skjer."
        onDone={() => markHintSeen("mapPinTap")}
      />
    </View>
  );
}
