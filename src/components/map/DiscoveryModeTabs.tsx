import { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  Animated as RNAnimated,
  ScrollView,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from "react-native";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { duration, gutterPx, useElevation } from "@/theme";

import {
  DISCOVERY_MODE_LABELS,
  DISCOVERY_MODES,
  type DiscoveryMode,
} from "./types/mapPresentation";
import { Pressable, Text } from "@/components/ui";

// Horizontal discovery-mode selector styled as Google-Maps-style floating chips:
// each mode is its own rounded pill with a shadow (so it reads as floating over
// the map). Selected = filled (ink bg, light text); unselected = white surface
// with a hairline border. `role="tab"` + selected state announced for screen
// readers. memo'd: re-renders only when the mode changes.
//
// Smooth switching (user 2026-11-28, 0585: "make it smoother to switch
// between the pills"): the strip keeps its own selected pill, so the tapped
// pill fills on the next frame while the map screen renders the new mode
// (map.tsx sets it in a transition); before, the pill waited about 170 ms for
// that render and then swapped colours at once. The ink fill crossfades over
// duration.fast on the native driver (no Reanimated value per pill, see
// ui/Pressable), both layers use the same weight so the pill never changes
// width, and a pill cut off at the edge scrolls fully into view.
// Room for the pills' shadows (user 2026-11-28, 0589: "the shadows need to
// respect the radius of its container"). Android clips a ScrollView's
// content to its box, so the shadow under each pill ended in a straight
// cut; the row now pads round the pills for the shadow and takes the same
// space back with a negative margin, so nothing below it moves.
const SHADOW_ROOM = { top: 8, bottom: 20 } as const;
const ROW_STYLE = {
  marginTop: -SHADOW_ROOM.top,
  marginBottom: -SHADOW_ROOM.bottom,
} as const;
// A pill is about 36 tall; 6 above and below make the touch 48 (HIG
// review MAP-03, 0836). The row pads 12 above and 24 below, so the slop
// stays inside the scroll view, where Android still delivers the touch.
const PILL_SLOP = { top: 6, bottom: 6 } as const;
const ROW_CONTENT = {
  paddingTop: 4 + SHADOW_ROOM.top,
  paddingBottom: 4 + SHADOW_ROOM.bottom,
} as const;

export const DiscoveryModeTabs = memo(function DiscoveryModeTabs({
  mode,
  onChange,
}: {
  mode: DiscoveryMode;
  onChange: (m: DiscoveryMode) => void;
}) {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(mode);
  // The screen can change the mode too (a reset): follow it.
  const [lastMode, setLastMode] = useState(mode);
  if (lastMode !== mode) {
    setLastMode(mode);
    setActive(mode);
  }

  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollX = useRef(0);
  const viewW = useRef(0);
  const pills = useRef(new Map<DiscoveryMode, { x: number; w: number }>());

  const handlePress = useCallback(
    (m: DiscoveryMode) => {
      setActive(m);
      onChange(m);
    },
    [onChange],
  );

  // Bring the selected pill fully into view (gutter on both sides).
  useEffect(() => {
    const p = pills.current.get(active);
    if (!p || viewW.current === 0) return;
    const left = p.x - gutterPx;
    const right = p.x + p.w + gutterPx - viewW.current;
    let to: number | null = null;
    if (left < scrollX.current) to = Math.max(0, left);
    else if (right > scrollX.current) to = right;
    if (to !== null) scrollRef.current?.scrollTo({ x: to, animated: !reduced });
  }, [active, reduced]);

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollX.current = e.nativeEvent.contentOffset.x;
    },
    [],
  );
  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    viewW.current = e.nativeEvent.layout.width;
  }, []);
  const handlePillLayout = useCallback(
    (m: DiscoveryMode, x: number, w: number) => {
      pills.current.set(m, { x, w });
    },
    [],
  );

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="items-center gap-2 px-gutter"
      contentContainerStyle={ROW_CONTENT}
      style={ROW_STYLE}
      accessibilityRole="tablist"
      onScroll={handleScroll}
      scrollEventThrottle={32}
      onLayout={handleLayout}
    >
      {DISCOVERY_MODES.map((m) => (
        <ModePill
          key={m}
          mode={m}
          selected={m === active}
          reduced={reduced}
          onPress={handlePress}
          onPillLayout={handlePillLayout}
        />
      ))}
    </ScrollView>
  );
});

const ModePill = memo(function ModePill({
  mode,
  selected,
  reduced,
  onPress,
  onPillLayout,
}: {
  mode: DiscoveryMode;
  selected: boolean;
  reduced: boolean;
  onPress: (m: DiscoveryMode) => void;
  onPillLayout: (m: DiscoveryMode, x: number, w: number) => void;
}) {
  const elev = useElevation();
  const label = DISCOVERY_MODE_LABELS[mode];
  const [fill] = useState(() => new RNAnimated.Value(selected ? 1 : 0));
  useEffect(() => {
    RNAnimated.timing(fill, {
      toValue: selected ? 1 : 0,
      duration: reduced ? 0 : duration.fast,
      useNativeDriver: true,
    }).start();
  }, [fill, selected, reduced]);

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={() => onPress(mode)}
      hitSlop={PILL_SLOP}
      onLayout={(e) =>
        onPillLayout(mode, e.nativeEvent.layout.x, e.nativeEvent.layout.width)
      }
      contentStyle={elev.e1}
      contentClassName="rounded-full border border-line bg-surface px-4 py-2"
    >
      <Text variant="label" weight="medium" tone="ink">
        {label}
      </Text>
      {/* The selected look, faded in over the plain pill; it covers the
          hairline border too (inset -1). */}
      <RNAnimated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          position: "absolute",
          top: -1,
          left: -1,
          right: -1,
          bottom: -1,
          opacity: fill,
        }}
      >
        <View className="flex-1 items-center justify-center rounded-full bg-ink">
          <Text variant="label" weight="medium" tone="onInk">
            {label}
          </Text>
        </View>
      </RNAnimated.View>
    </Pressable>
  );
});
