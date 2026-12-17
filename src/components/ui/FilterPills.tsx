// FilterPills (docs/design/DESIGN_SYSTEM.md §4): one horizontal row of single-
// select `Chip`s under a list's search or title, edge to edge so the pills
// scroll under the screen edge (`bleed` inside a page body that already has
// the gutter). Shared by Chat (0459) and Varsler (0460).
// Chips stay silent (no haptics, per the haptics rule).
import { LinearGradient } from "expo-linear-gradient";
import { memo, useState } from "react";
import {
  ScrollView,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";

import { gutterPx, useThemeColors } from "@/theme";

import { Chip } from "./Chip";

export type FilterPill<K extends string> = { key: K; label: string };

// While more pills sit past the right edge, the row fades out there (HIG
// review PHONE-05, 0846): at large text the last pill was cut mid-word with
// nothing to say the row scrolls.
const FADE_W = 32;

function FilterPillsInner<K extends string>({
  pills,
  value,
  onChange,
  bleed = false,
}: {
  pills: readonly FilterPill<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Inside a page body that already has the gutter: reach the screen edges. */
  bleed?: boolean;
}) {
  const c = useThemeColors();
  const [viewW, setViewW] = useState(0);
  const [contentW, setContentW] = useState(0);
  const [atEnd, setAtEnd] = useState(false);
  const more = viewW > 0 && contentW > viewW + 1 && !atEnd;
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const end =
      contentOffset.x + layoutMeasurement.width >= contentSize.width - 1;
    if (end !== atEnd) setAtEnd(end);
  };
  return (
    <View style={bleed ? { marginHorizontal: -gutterPx } : undefined}>
      <ScrollView
        horizontal
        style={{ flexGrow: 0 }}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-2 py-2"
        contentContainerStyle={{ paddingHorizontal: gutterPx }}
        onLayout={(e: LayoutChangeEvent) =>
          setViewW(e.nativeEvent.layout.width)
        }
        onContentSizeChange={(w) => setContentW(w)}
        onScroll={onScroll}
        scrollEventThrottle={32}
      >
        {pills.map((p) => (
          <Chip
            key={p.key}
            label={p.label}
            accessibilityLabel={`Filter: ${p.label}`}
            selected={p.key === value}
            onPress={() => onChange(p.key)}
          />
        ))}
      </ScrollView>
      {more && c.background ? (
        <LinearGradient
          pointerEvents="none"
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          colors={[`${c.background}00`, c.background] as const}
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            right: 0,
            width: FADE_W,
          }}
        />
      ) : null}
    </View>
  );
}

export const FilterPills = memo(FilterPillsInner) as typeof FilterPillsInner;
