// Profil's tabs as Instagram's (user 2026-12-19: «make profile tabs as
// smooth as Instagram», «make the switching between tabs work perfectly»):
// the line under the icons slides with the finger, the lists sit side by side
// and swipe left and right, and a tap glides to its list. The open icon fills
// as soon as a swipe passes halfway; a tap's glide does not light up the tabs
// it passes. Lists off screen are hidden from screen readers. With «Reduser
// bevegelse» a tap jumps instead of gliding.
//
// The page scrolls as one: the tab row sticks under the top bar while the
// lists scroll under it. When the tabs are stuck and you switch, the other
// list shows from its own top (it rides down with the page during the swipe),
// and once the switch settles the page is set back to where the tabs first
// stick, so nothing jumps (`stickAt`, `pageScrollY`, `onSettle`). The pager is
// as tall as the list in view (the taller of the two while a swipe is between
// them) and never shorter than the room under the stuck tabs, so a short list
// never pulls the page up.
//
// Core Animated with the native driver (as `Pressable`'s press scale): the
// scroll offsets drive the line and the riding list, no React render per
// frame.
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AccessibilityInfo,
  Animated,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from "react-native";

import { Icon, type IconName, LINK_TARGET, Pressable } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export type PagerTab = {
  key: string;
  label: string;
  icon: IconName;
  iconOn: IconName;
};

// A tap's glide on a 400 px phone is ~300 ms; settle a little after it.
const GLIDE_MS = 360;

/** The state both halves share: the tab row sticks to the top of the page
 *  while the pager scrolls with it, so they render apart. `onSettle` runs
 *  once a switch has come to rest on a list (after a swipe or a tap). */
export function useTabPager(
  count: number,
  opts: {
    onSettle?: (index: number) => void;
    /** Each tab's name, said when a swipe lands on it. */
    labels?: readonly string[];
  } = {},
) {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  // The list the page rests on; the others ride with the page's scroll.
  const [settled, setSettled] = useState(0);
  const [x] = useState(() => new Animated.Value(0));
  const ref = useRef<ScrollViewInstance>(null);
  // While a tap glides, the tab it is going to (the swipe listener leaves
  // the icons alone until it lands).
  const target = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const settledRef = useRef(0);
  const onSettleRef = useRef(opts.onSettle);
  useEffect(() => {
    onSettleRef.current = opts.onSettle;
  }, [opts.onSettle]);

  const labelsRef = useRef(opts.labels);
  useEffect(() => {
    labelsRef.current = opts.labels;
  }, [opts.labels]);

  const settle = useCallback((i: number) => {
    // A tap says its tab itself; a swipe lands silently, so the new tab is
    // announced (review 2026-12-19, Profil #12).
    const swiped = target.current == null;
    target.current = null;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setIndex(i);
    if (settledRef.current === i) return;
    settledRef.current = i;
    const label = labelsRef.current?.[i];
    if (swiped && label) AccessibilityInfo.announceForAccessibility(label);
    // First the page goes back to where the tabs stick (the list in view
    // rides there already), then the list stops riding: no frame shows it
    // mid-list.
    onSettleRef.current?.(i);
    requestAnimationFrame(() => setSettled(i));
  }, []);

  const select = useCallback(
    (i: number) => {
      if (i === settledRef.current && target.current == null) return;
      target.current = i;
      setIndex(i);
      ref.current?.scrollTo({ x: i * width, animated: !reduced });
      if (timer.current) clearTimeout(timer.current);
      // Android sends no momentum end for a scroll made in code.
      timer.current = setTimeout(() => settle(i), reduced ? 0 : GLIDE_MS);
    },
    [width, reduced, settle],
  );

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  // A new width (rotation, a fold, split screen) keeps the same page in
  // view; the old offset sat between two pages (review 2026-12-19, Profil
  // #11).
  const lastWidth = useRef(width);
  useEffect(() => {
    if (lastWidth.current === width) return;
    lastWidth.current = width;
    ref.current?.scrollTo({ x: settledRef.current * width, animated: false });
  }, [width]);

  // The pages' scroll: the icon fills once a swipe passes halfway (not
  // during a tap's glide; same index, no render).
  const scrolled = useCallback((pos: number) => {
    if (target.current == null) setIndex(Math.round(pos));
  }, []);
  // A finger takes over from a tap's glide.
  const dragStarted = useCallback(() => {
    target.current = null;
  }, []);
  // A swipe came to rest (a tap's glide settles on its own timer).
  const landed = useCallback(
    (i: number) => {
      if (target.current == null) settle(i);
    },
    [settle],
  );

  return {
    index,
    setIndex,
    settled,
    select,
    scrolled,
    dragStarted,
    landed,
    x,
    ref,
    width,
    count,
  };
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

// Far enough that a list rides with any page.
const RIDE_MAX = 100_000;

export function PagerPages({
  pager,
  children,
  pageScrollY,
  stickAt,
  minHeight,
}: {
  pager: TabPager;
  /** One node per tab, in the tabs' order. */
  children: readonly ReactNode[];
  /** The page's vertical scroll offset (native-driven). */
  pageScrollY?: Animated.Value;
  /** The page offset at which the tab row sticks; past it the lists not
   *  in view ride down with the page, so they show from their top. */
  stickAt?: number;
  /** The room under the stuck tab row; the pager is never shorter. */
  minHeight?: number;
}) {
  const { width, x, index, settled, scrolled, dragStarted, landed, ref } =
    pager;
  const { height: windowH } = useWindowDimensions();
  // The pages a swipe or tap has come near; each mounts once, then stays.
  const [reached, setReached] = useState<ReadonlySet<number>>(
    () => new Set([0, 1]),
  );
  const near = [index - 1, index, index + 1].filter(
    (i) => i >= 0 && i < children.length,
  );
  if (near.some((i) => !reached.has(i)))
    setReached(new Set([...reached, ...near]));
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
          scrolled(pos);
        },
      }),
    [x, width, scrolled],
  );
  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, width));
    setSpan([i, i]);
    landed(i);
  };
  const measure = (i: number) => (e: LayoutChangeEvent) => {
    const h = Math.ceil(e.nativeEvent.layout.height);
    setHeights((old) =>
      old[i] === h ? old : old.map((v, j) => (j === i ? h : v)),
    );
  };
  // How far a list not in view rides down: what the page has scrolled past
  // the point where the tabs stick.
  const ride = useMemo(
    () =>
      pageScrollY && stickAt != null
        ? pageScrollY.interpolate({
            inputRange: [stickAt, stickAt + RIDE_MAX],
            outputRange: [0, RIDE_MAX],
            extrapolate: "clamp",
          })
        : null,
    [pageScrollY, stickAt],
  );
  const floor = minHeight ?? windowH - MIN_PAGE_OFFSET;
  const height = Math.max(
    floor,
    heights[settled] ?? 0,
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
      onScrollBeginDrag={dragStarted}
      onMomentumScrollEnd={onMomentumEnd}
      // Each page keeps its own height, so it can be measured.
      contentContainerStyle={PAGES_CONTENT}
      style={height > 0 ? { height } : undefined}
    >
      {children.map((child, i) => (
        <Animated.View
          key={i}
          // Edge to edge, as Instagram's grid; an empty line pads itself.
          // Plain style: className on an animated component is dropped on a
          // cold start.
          style={[
            { width, paddingTop: PAGE_TOP },
            ride && i !== settled
              ? { transform: [{ translateY: ride }] }
              : null,
          ]}
          onLayout={measure(i)}
          // Only the list in view is read out.
          importantForAccessibility={
            i === index ? "auto" : "no-hide-descendants"
          }
          accessibilityElementsHidden={i !== index}
          testID={`tab-page-${i}`}
        >
          {reached.has(i) ? child : null}
        </Animated.View>
      ))}
    </Animated.ScrollView>
  );
}

const PAGES_CONTENT = { alignItems: "flex-start" } as const;
const PAGE_TOP = 2;

// Before the page is measured: the status bar, the tab row and the tab bar,
// roughly.
const MIN_PAGE_OFFSET = 200;
