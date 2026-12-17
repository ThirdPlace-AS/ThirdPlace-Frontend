import { useState } from "react";
import { TextInput, View } from "react-native";

import {
  ICON_SLOP,
  Icon,
  Text,
  Pressable as UIPressable,
} from "@/components/ui";
import { areasByRegion } from "@/fixtures";
import { useThemeColors } from "@/theme";

import { useRecentSearches } from "./hooks/useRecentSearches";
import { fontFamilyFor } from "@/theme/fonts";

// "Where?" search for the filter sheet. A text field over the MOCK AREAS
// list (no geocoder), grouped by region until you type (Phase 19: Oslo and
// Akershus); a search matches an area's name or municipality. Selecting a suggestion sets the area name; the screen
// recenters the map to it (see map.tsx handleApplyFilters). Not a real search.
// Layout mirrors the reference Where flow: a tall search box, a "Nylige søk"
// (DEMO, in-memory, clears on reload) section, then "Foreslåtte steder".
export function WhereField({
  value,
  onSelect,
}: {
  value: string | null;
  onSelect: (area: string | null) => void;
}) {
  const colors = useThemeColors();
  const [text, setText] = useState("");
  const { recent, add } = useRecentSearches();
  const q = text.trim().toLowerCase();
  const groups = areasByRegion(q);
  const matches = groups.flatMap((g) => g.areas);

  const choose = (name: string) => {
    add(name);
    onSelect(name);
  };

  const Row = ({ name }: { name: string }) => {
    const selected = value === name;
    return (
      <UIPressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={() => choose(name)}
        contentClassName="flex-row items-center gap-3 py-3"
      >
        <View className="h-11 w-11 items-center justify-center rounded-sm bg-surfaceMuted">
          <Icon name="location-outline" size="md" tone="ink" />
        </View>
        <Text
          variant="body"
          weight={selected ? "semibold" : "regular"}
          className="flex-1"
        >
          {name}
        </Text>
        {selected ? <Icon name="checkmark" size="md" tone="ember" /> : null}
      </UIPressable>
    );
  };

  return (
    <View className="gap-4">
      <View className="h-14 flex-row items-center gap-3 rounded-md border border-line bg-surface px-4">
        <Icon name="search" size="md" tone="muted" />
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Søk etter sted eller landemerke"
          placeholderTextColor={colors.muted}
          className="flex-1 text-ink"
          style={{ fontSize: 16, fontFamily: fontFamilyFor("regular") }}
        />
        {text || value ? (
          <UIPressable
            accessibilityRole="button"
            accessibilityLabel="Fjern sted"
            onPress={() => {
              setText("");
              onSelect(null);
            }}
            hitSlop={ICON_SLOP}
            className="w-7"
            contentClassName="h-7 items-center justify-center rounded-full bg-surfaceMuted"
          >
            <Icon name="close" size="sm" tone="muted" />
          </UIPressable>
        ) : null}
      </View>

      {!q && recent.length > 0 ? (
        <View className="gap-1">
          <Text variant="micro" weight="semibold" tone="muted">
            Nylige søk
          </Text>
          <View>
            {recent.map((name) => (
              <Row key={`recent-${name}`} name={name} />
            ))}
          </View>
        </View>
      ) : null}

      {q ? (
        <View className="gap-1">
          <Text variant="micro" weight="semibold" tone="muted">
            Foreslåtte steder
          </Text>
          <View>
            {matches.map((a) => (
              <Row key={a.name} name={a.name} />
            ))}
          </View>
        </View>
      ) : (
        groups.map(({ region, areas }) => (
          <View key={region} className="gap-1">
            <Text variant="micro" weight="semibold" tone="muted">
              {region}
            </Text>
            <View>
              {areas.map((a) => (
                <Row key={a.name} name={a.name} />
              ))}
            </View>
          </View>
        ))
      )}
    </View>
  );
}
