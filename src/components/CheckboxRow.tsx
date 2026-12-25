import { memo } from "react";
import { View } from "react-native";

import {
  CheckboxMark,
  Icon,
  type IconName,
  Text,
  Pressable as UIPressable,
} from "@/components/ui";

// A labelled checkbox row (used by the filter sheet's "Tid på dagen", "Språk"
// and "Tilgjengelighetsfunksjoner" sections). Square ink box when on. Presses
// as a full-width row, like ListRow's sheet rows (a wash, no scale).
// Memoized so unaffected rows don't re-render when a sibling section changes.
export const CheckboxRow = memo(function CheckboxRow({
  label,
  hint,
  icon,
  checked,
  onToggle,
  divider = false,
}: {
  label: string;
  hint?: string;
  // Optional leading glyph; a string, since Filtre reads it from a lookup.
  icon?: string;
  checked: boolean;
  onToggle: () => void;
  // Draws a hairline under the row to separate dense checkbox lists.
  divider?: boolean;
}) {
  return (
    <UIPressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      onPress={onToggle}
      contentClassName={`flex-row items-center justify-between py-3 ${
        divider ? "border-b border-line" : ""
      }`}
      feedback="fill"
    >
      <View className="flex-1 flex-row items-center gap-3 pr-3">
        {icon ? (
          <Icon name={icon as IconName} size="md" tone="ink" followText />
        ) : null}
        <View className="flex-1">
          <Text variant="body">{label}</Text>
          {hint ? (
            <Text variant="caption" tone="muted">
              {hint}
            </Text>
          ) : null}
        </View>
      </View>
      <CheckboxMark checked={checked} />
    </UIPressable>
  );
});
