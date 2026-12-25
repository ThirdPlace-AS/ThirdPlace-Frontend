import { View } from "react-native";

import { Icon, Text } from "@/components/ui";
import { useThemeColors } from "@/theme";

// One error line for the sign-up pages that say what is missing outside an
// Input (the code boxes, the birthday boxes, the onboarding footer): Input's
// own error line (caption, a small alert mark that grows with the text), with
// the mark in the error text's red (salmon in dark; parity audit 2026-12-13
// M7) so the two never differ.
// `live={false}` where a parent region already announces the change.
export function ErrorLine({
  children,
  live = true,
}: {
  children: string;
  live?: boolean;
}) {
  const c = useThemeColors();
  return (
    <View
      className="flex-row items-start gap-2"
      accessibilityLiveRegion={live ? "polite" : "none"}
    >
      <Icon
        name="alert-circle-outline"
        size="sm"
        color={c.dangerText}
        followText
      />
      <Text variant="caption" tone="danger" className="flex-1">
        {children}
      </Text>
    </View>
  );
}
