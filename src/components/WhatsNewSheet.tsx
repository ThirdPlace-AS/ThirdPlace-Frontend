import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";

import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import {
  Button,
  Icon,
  IconDisc,
  Sheet,
  SheetActions,
  Text,
} from "@/components/ui";
import { WHATS_NEW } from "@/copy/whatsNew";
import { appVersion, claimWhatsNew, markWhatsNewSeen } from "@/lib/whatsNew";

// "Nytt i ThirdPlace" (Phase 18, Apple's What's New): three rows of icon,
// title and line, then Fortsett.
export function WhatsNewSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  return (
    <Sheet visible={visible} onClose={onClose} title={WHATS_NEW.title}>
      {/* As Apple's What's New: each feature a title and a readable line
          beside its icon, the features well apart, and the button set off
          below them rather than read as a fourth row. */}
      <View className="gap-8">
        <View className="gap-6">
          {WHATS_NEW.items.map((item) => (
            <View key={item.title} className="flex-row items-start gap-4">
              <IconDisc>
                <Icon name={item.icon} size="md" tone="ink" />
              </IconDisc>
              <View className="flex-1 gap-1">
                <Text variant="title">{item.title}</Text>
                <Text variant="label" weight="regular" tone="muted">
                  {item.text}
                </Text>
              </View>
            </View>
          ))}
        </View>
        <SheetActions>
          <Button label={WHATS_NEW.done} variant="ink" onPress={onClose} />
        </SheetActions>
      </View>
    </Sheet>
  );
}

/** On the map, the first screen after start: shows the sheet once after an
 *  update, for a signed-in person, when no other hint has had the session. */
export function WhatsNewOnFocus() {
  const { isGuest } = useGuestMode();
  const [open, setOpen] = useState(false);
  useFocusEffect(
    useCallback(() => {
      if (!isGuest && claimWhatsNew(appVersion())) setOpen(true);
    }, [isGuest]),
  );
  return (
    <WhatsNewSheet
      visible={open}
      onClose={() => {
        setOpen(false);
        markWhatsNewSeen(appVersion());
      }}
    />
  );
}
