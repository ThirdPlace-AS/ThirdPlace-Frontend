import { memo, useCallback, useMemo, useState } from "react";
import { TextInput, View } from "react-native";
import { createStore, useStore } from "zustand";

import {
  Icon,
  ICON_SLOP,
  IconDisc,
  Pressable as UIPressable,
  Text,
} from "@/components/ui";
import { areasByRegion } from "@/fixtures";
import { useTextScale } from "@/lib/a11yPrefs";
import { useThemeColors } from "@/theme";
import { fontFamilyFor } from "@/theme/fonts";

// "Where?" search for the filter sheet. A text field over the MOCK AREAS
// list (no geocoder), grouped by region until you type (Phase 19: Oslo and
// Akershus); a search matches an area's name or municipality, with or
// without æ, ø, å. Selecting a suggestion sets the area name; the screen
// recenters the map to it (see map.tsx handleApplyFilters). Not a real
// search. Layout mirrors the reference Where flow: a tall search box, the
// areas picked lately, then the suggestions.
//
// Whole-app review 2026-12-19 (Map #1–4, #9): Hvor keeps its own recent
// areas (it shared Søk's, so typed searches showed up as places and places
// in Søk), its rows are one memoised component (they remounted on every
// key), a search with no hit says so, and the field has a label and grows
// with Større tekst.

// Recent areas, in memory like Søk's recents (CB-8: no stored history).
const MAX_RECENT = 6;
const recentStore = createStore(() => ({ names: [] as string[] }));
const selectNames = (s: { names: string[] }) => s.names;

function addRecentArea(name: string) {
  const { names } = recentStore.getState();
  recentStore.setState({
    names: [name, ...names.filter((n) => n !== name)].slice(0, MAX_RECENT),
  });
}

/** Tests and sign-out: forget the recent areas. */
export function resetRecentAreas() {
  recentStore.setState({ names: [] });
}

const AreaRow = memo(function AreaRow({
  name,
  selected,
  onChoose,
}: {
  name: string;
  selected: boolean;
  onChoose: (name: string) => void;
}) {
  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => onChoose(name)}
      contentClassName="flex-row items-center gap-3 py-3"
    >
      <IconDisc size="md" square>
        <Icon name="location-outline" size="md" tone="ink" />
      </IconDisc>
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
});

function Heading({ children }: { children: string }) {
  return (
    <Text variant="micro" tone="muted" accessibilityRole="header">
      {children}
    </Text>
  );
}

export function WhereField({
  value,
  onSelect,
}: {
  value: string | null;
  onSelect: (area: string | null) => void;
}) {
  const colors = useThemeColors();
  const scale = useTextScale();
  const [text, setText] = useState("");
  const recent = useStore(recentStore, selectNames);
  const q = text.trim();
  const groups = useMemo(() => areasByRegion(q), [q]);
  const matches = useMemo(() => groups.flatMap((g) => g.areas), [groups]);

  const choose = useCallback(
    (name: string) => {
      addRecentArea(name);
      onSelect(name);
    },
    [onSelect],
  );

  return (
    <View className="gap-4">
      <View className="min-h-14 flex-row items-center gap-3 rounded-md border border-edge bg-surface px-4">
        <Icon name="search" size="md" tone="muted" />
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Søk etter område eller kommune"
          placeholderTextColor={colors.muted}
          accessibilityLabel="Søk etter område eller kommune"
          returnKeyType="search"
          // The return key picks the first suggestion (controls review
          // 2026-12-24 item 41); with none it does nothing.
          onSubmitEditing={() => {
            const first = q ? matches[0] : undefined;
            if (first) choose(first.name);
          }}
          autoCorrect={false}
          className="flex-1 py-3 text-ink"
          style={{ fontSize: 16 * scale, fontFamily: fontFamilyFor("regular") }}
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
          <Heading>Nylige steder</Heading>
          <View>
            {recent.map((name) => (
              <AreaRow
                key={`recent-${name}`}
                name={name}
                selected={value === name}
                onChoose={choose}
              />
            ))}
          </View>
        </View>
      ) : null}

      {q ? (
        matches.length > 0 ? (
          <View className="gap-1">
            <Heading>Foreslåtte steder</Heading>
            <View>
              {matches.map((a) => (
                <AreaRow
                  key={a.name}
                  name={a.name}
                  selected={value === a.name}
                  onChoose={choose}
                />
              ))}
            </View>
          </View>
        ) : (
          <Text
            variant="body"
            tone="muted"
            accessibilityLiveRegion="polite"
            className="py-2"
          >
            Fant ingen områder som passer «{q}».
          </Text>
        )
      ) : (
        groups.map(({ region, areas }) => (
          <View key={region} className="gap-1">
            <Heading>{region}</Heading>
            <View>
              {areas.map((a) => (
                <AreaRow
                  key={a.name}
                  name={a.name}
                  selected={value === a.name}
                  onChoose={choose}
                />
              ))}
            </View>
          </View>
        ))
      )}
    </View>
  );
}
