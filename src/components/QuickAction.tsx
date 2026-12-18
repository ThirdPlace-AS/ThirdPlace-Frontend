// QuickAction — one of a row of equal tiles, icon over a short word (Mine
// planer's Samtale / Kalender / Hjelp, 0863; as Airbnb's trip card). Give it
// a wrapper-free place in a `flex-row gap-2` row: each tile takes an equal
// share. The accessible label says the whole action.
import { View } from "react-native";

import { Icon, type IconName, Pressable, Text } from "@/components/ui";

export function QuickAction({
  icon,
  label,
  accessibilityLabel,
  accessibilityHint,
  onPress,
}: {
  icon: IconName;
  label: string;
  accessibilityLabel: string;
  accessibilityHint?: string;
  onPress: () => void;
}) {
  return (
    <View className="flex-1">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        onPress={onPress}
        pressedScale={0.97}
        contentClassName="min-h-12 items-center justify-center gap-1 rounded-sm bg-surfaceMuted px-2 py-2"
      >
        <Icon name={icon} size="md" />
        <Text variant="caption" weight="semibold" className="text-center">
          {label}
        </Text>
      </Pressable>
    </View>
  );
}
