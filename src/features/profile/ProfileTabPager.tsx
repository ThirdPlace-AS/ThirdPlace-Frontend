// Profil's tabs as Instagram's (user 2026-12-19: «make profile tabs as
// smooth as Instagram»): the line under the icons slides with the finger,
// the lists sit side by side and swipe left and right, and a tap glides to
// its list. The pager is as tall as the list in view (the taller of the
// two while a swipe is between them) and never shorter than the screen under
// the tabs, so switching to a short list does not pull the page up. Lists off screen are hidden from screen readers. With «Reduser
// bevegelse» a tap jumps instead of gliding.
//
// Core Animated with the native driver (as `Pressable`'s press scale): the
// scroll offset drives the line, no React render per frame.
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Animated,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
  useWindowDimensions,
  View,
} from "react-native";

import { Icon, type IconName, LINK_TARGET, Pressable } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export type PagerTab = {
  key: string;
  label: string;
  icon: IconName;
  iconOn: IconName;
};

/** The state both halves share: the tab row sticks to the top of the page
 *  while the pager scrolls with it, so they render apart. */
export function useTabPager(count: number) {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [x] = useState(() => new Animated.Value(0));
  const ref = useRef<ScrollView>(null);
  const select = useCallback(
    (i: number) => {
      setIndex(i);
      ref.current?.scrollTo({ x: i * width, animated: !reduced });
    },
    [width, reduced],
  );
  return { index, setIndex, select, x, ref, width, count };
}

export type TabPager = ReturnType<typeof useTabPager>;

const LINE_H = 2;

export function PagerTabBar({
  tabs,
  pager,
}: {
  tabs: readonly PagerTab[];
  pager: TabPager;
}) {
  const { width, x, index, select } = pager;
  // Full width, as Instagram's tab row (2026-12-19).
  const tabW = width / tabs.length;
  const last = Math.max(1, tabs.length - 1);
  const translateX = useMemo(
    () =>
      x.interpolate({
        inputRange: [0, width * last],
        outputRange: [0, tabW * last],
        extrapolate: "clamp",
      }),
    [x, width, tabW, last],
  );
  return (
    <View accessibilityRole="tablist" className="flex-row border-b border-line">
      {tabs.map((t, i) => {
        const active = i === index;
        return (
          <Pressable
            key={t.key}
            accessibilityRole="tab"
            accessibilityLabel={t.label}
            accessibilityState={{ selected: active }}
            onPress={() => select(i)}
            feedback="none"
            className="flex-1"
            // A 44 pt tab (HIG review, 0836).
            contentStyle={LINK_TARGET}
            contentClassName="items-center justify-center pb-2"
          >
            <Icon
              name={active ? t.iconOn : t.icon}
              size="md"
              tone={active ? "ink" : "muted"}
            />
          </Pressable>
        );
      })}
      {/* Style only on the animated view (className on an animated
          component is dropped on a cold start); the colour is a core View. */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: 0,
          bottom: -1,
          width: tabW,
          height: LINE_H,
          transform: [{ translateX }],
        }}
      >
        <View className="flex-1 bg-ink" />
      </Animated.View>
    </View>
  );
}

export function PagerPages({
  pager,
  children,
}: {
  pager: TabPager;
  /** One node per tab, in the tabs' order. */
  children: readonly ReactNode[];
}) {
  const { width, x, index, setIndex, ref } = pager;
  const { height: windowH } = useWindowDimensions();
  const [heights, setHeights] = useState<readonly number[]>(() =>
    children.map(() => 0),
  );
  // The two pages a swipe is between; equal at rest.
  const [span, setSpan] = useState<readonly [number, number]>([0, 0]);
  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { x } } }], {
        useNativeDriver: true,
        listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
          const pos = e.nativeEvent.contentOffset.x / Math.max(1, width);
          const a = Math.floor(pos);
          const b = Math.ceil(pos);
          // Same pair: keep the old array, so React skips the render.
          setSpan((old) => (old[0] === a && old[1] === b ? old : [a, b]));
        },
      }),
    [x, width],
  );
  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, width));
    setIndex(i);
    setSpan([i, i]);
  };
  const measure = (i: number) => (e: LayoutChangeEvent) => {
    const h = Math.ceil(e.nativeEvent.layout.height);
    setHeights((old) =>
      old[i] === h ? old : old.map((v, j) => (j === i ? h : v)),
    );
  };
  // At least the screen under the tabs, as Instagram: a short list leaves
  // room below it instead of pulling the page up when you switch to it.
  const height = Math.max(
    windowH - MIN_PAGE_OFFSET,
    heights[index] ?? 0,
    heights[span[0]] ?? 0,
    heights[span[1]] ?? 0,
  );
  return (
    <Animated.ScrollView
      ref={ref}
      horizontal
      pagingEnabled
      showsHorizontalScrollIndicator={false}
      onScroll={onScroll}
      scrollEventThrottle={16}
      onMomentumScrollEnd={settle}
      // Each page keeps its own height, so it can be measured.
      contentContainerStyle={PAGES_CONTENT}
      style={height > 0 ? { height } : undefined}
    >
      {children.map((child, i) => (
        <View
          key={i}
          // Edge to edge, as Instagram's grid; an empty line pads itself.
          style={{ width, paddingTop: PAGE_TOP }}
          onLayout={measure(i)}
          // Only the list in view is read out.
          importantForAccessibility={
            i === index ? "auto" : "no-hide-descendants"
          }
          accessibilityElementsHidden={i !== index}
        >
          {child}
        </View>
      ))}
    </Animated.ScrollView>
  );
}

const PAGES_CONTENT = { alignItems: "flex-start" } as const;
const PAGE_TOP = 2;

// The status bar, the tab row and the tab bar, roughly: what is left of the
// screen once the tabs stick to the top.
const MIN_PAGE_OFFSET = 200;
