import { memo } from "react";
import { View } from "react-native";

import { type IconName, ListRow } from "@/components/ui";

// A labelled checkbox row (the filter sheet's "Tid på dagen", "Språk" and
// "Tilgjengelighetsfunksjoner" sections). The sheet's own pick row,
// `ListRow variant="sheet" selection="check"` (design audit 2026-12-25:
// it was a second, hand-built checkbox row beside it). Memoized so
// unaffected rows don't re-render when a sibling section changes.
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
  const row = (
    <ListRow
      variant="sheet"
      title={label}
      subtitle={hint}
      icon={icon as IconName | undefined}
      selected={checked}
      selection="check"
      onPress={onToggle}
    />
  );
  return divider ? <View className="border-b border-line">{row}</View> : row;
});
