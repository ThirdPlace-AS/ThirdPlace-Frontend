import { memo } from "react";
import { View } from "react-native";

import { Icon, Pressable as UIPressable, Text } from "@/components/ui";

import { appliedFilterChips, type MapFilters } from "./services/mapFilters";

// Centred on the glyph's top right corner, as the bell's badge sits on its
// glyph: 22 dp above the bar's middle (half the glyph plus half the badge).
const BADGE = {
  minWidth: 20,
  height: 20,
  top: "50%",
  marginTop: -22,
} as const;

// The map's Filtre button in the search bar. Applied filters show only as
// the number on it (founder 2026-11-08: no filter chips on the map); a
// screen reader hears which ones, in the words the Filtre sheet uses.
export const MapFilterButton = memo(function MapFilterButton({
  filters,
  count,
  onPress,
}: {
  filters: MapFilters;
  /** activeExtraFilterCount: one per filter group, as Sveip's badge. */
  count: number;
  onPress: () => void;
}) {
  const applied = appliedFilterChips(filters).map((c) => c.label);
  // The applied filters ride in the label, which is always set. As an
  // accessibilityValue that became undefined after «Fjern alt», Android kept
  // the old text (a removed prop is not reset natively; 0523).
  const label = applied.length > 0 ? `Filtre, ${applied.join(", ")}` : "Filtre";
  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="w-12"
      contentClassName="items-center justify-center h-full"
    >
      {/* The count sits on the glyph corner, as the Varsler bell badge beside
          it does (IconButton's badge: 20 dp, a ring in the bar's colour,
          the same offset from its glyph), so the two marks match. */}
      <Icon name="options-outline" size="md" tone="ink" />
      {count > 0 ? (
        <View
          pointerEvents="none"
          className="absolute right-1 items-center justify-center rounded-full border-2 border-surface bg-emberStrong px-1"
          style={BADGE}
        >
          <Text
            variant="micro"
            weight="bold"
            tone="onEmber"
            className="normal-case"
            // A fixed-size mark, like the tab badge (0976).
            allowFontScaling={false}
          >
            {count}
          </Text>
        </View>
      ) : null}
    </UIPressable>
  );
});
