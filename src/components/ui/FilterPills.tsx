// FilterPills (docs/design/DESIGN_SYSTEM.md §4): one horizontal row of single-
// select `Chip`s under a list's search or title, edge to edge so the pills
// scroll under the screen edge (`bleed` inside a page body that already has
// the gutter). Shared by Chat (0459) and Varsler (0460).
// Chips stay silent (no haptics, per the haptics rule).
import { LinearGradient } from "expo-linear-gradient";
import { memo, useEffect, useRef, useState } from "react";
import {
  ScrollView,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from "react-native";

import { gutterPx, useThemeColors } from "@/theme";

import { Chip, type ChipSize } from "./Chip";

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
  size = "md",
}: {
  pills: readonly FilterPill<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Inside a page body that already has the gutter: reach the screen edges. */
  bleed?: boolean;
  /** "sm": 32 dp pills, as Instagram's and WhatsApp's inbox filters. */
  size?: ChipSize;
}) {
  const c = useThemeColors();
  const [viewW, setViewW] = useState(0);
  const [contentW, setContentW] = useState(0);
  const [atEnd, setAtEnd] = useState(false);
  // The picked pill is scrolled into view on mount and on change (controls
  // review 2026-12-24 item 119): a pick from elsewhere could leave it off screen.
  const scrollRef = useRef<ScrollViewInstance>(null);
  const pillX = useRef(new Map<K, { x: number; w: number }>());
  const [laidOut, setLaidOut] = useState(0);
  useEffect(() => {
    const p = pillX.current.get(value);
    if (!p || viewW === 0) return;
    scrollRef.current?.scrollTo({
      x: Math.max(0, p.x + p.w / 2 - viewW / 2),
      animated: laidOut > 1,
    });
  }, [value, viewW, laidOut]);
  const more = viewW > 0 && contentW > viewW + 1 && !atEnd;
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const end =
      contentOffset.x + layoutMeasurement.width >= contentSize.width - 1;
    if (end !== atEnd) setAtEnd(end);
  };
  return (
    <View
      style={bleed ? { marginHorizontal: -gutterPx } : undefined}
      // One choice of several: radios in a group, so a screen reader says
      // which one is checked (item 119).
      accessibilityRole="radiogroup"
    >
      <ScrollView
        ref={scrollRef}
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
          <View
            key={p.key}
            onLayout={(e: LayoutChangeEvent) => {
              const { x, width } = e.nativeEvent.layout;
              pillX.current.set(p.key, { x, w: width });
              if (p.key === value) setLaidOut((n) => n + 1);
            }}
          >
            <Chip
              role="radio"
              label={p.label}
              accessibilityLabel={`Filter: ${p.label}`}
              selected={p.key === value}
              size={size}
              onPress={() => onChange(p.key)}
            />
          </View>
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
