// Swipeable photo strip for a browse card (Phase 8, benchmark B3): pages
// horizontally with dots at the bottom (or the top, `dotsAt`, where the
// browse card keeps its vibe pills at the bottom); a single photo renders
// without dots.
// Bundled demo art only (no media contract).
import { useRef, useState } from "react";
import {
  type ImageSourcePropType,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  View,
} from "react-native";
// Gesture-handler ScrollView: a plain RN one lost the horizontal pan to the
// browse sheet's gesture handler, so photos never paged.
import { ScrollView } from "react-native-gesture-handler";

import { LoadingImage } from "@/components/ui/LoadingImage";

/** A drag past this share of the width turns the page (user 2026-11-29:
 *  "Make it easier to slide the images"; Android's own paging wanted half). */
export const PAGE_TURN_SHARE = 0.15;
/** Or a flick at least this fast (px per ms), however short. */
export const PAGE_TURN_SPEED = 0.3;

/** The page a drag lands on: one page on from where it started when it went
 *  far or fast enough that way, else back where it was. */
export function pageAfterDrag(
  start: number,
  dx: number,
  vx: number,
  width: number,
  count: number,
): number {
  const far = Math.abs(dx) >= width * PAGE_TURN_SHARE;
  const fast = Math.abs(vx) >= PAGE_TURN_SPEED;
  // The way it went is the drag's own (a flick's speed only says how hard).
  let page = start;
  if (dx !== 0 && (far || fast)) page = start + (dx > 0 ? 1 : -1);
  return Math.max(0, Math.min(count - 1, page));
}

export function PhotoPager({
  photos,
  width: knownWidth,
  onIndexChange,
  dotsAt = "bottom",
  dotsRow,
}: {
  photos: ImageSourcePropType[];
  /** The pager's width when the parent already knows it (the browse list
   * measures its cards once), so no layout pass is needed before the first
   * photo paints. Measured with onLayout when left out. */
  width?: number;
  /** Reports the page after each swipe (e.g. to open the viewer there). */
  onIndexChange?: (index: number) => void;
  /** Where the dots sit; "top" centres them on a row `dotsRow` dp tall
   *  from 12 dp down (the browse card's bookmark row). */
  dotsAt?: "bottom" | "top";
  dotsRow?: number;
}) {
  const [measured, setMeasured] = useState(0);
  const width = knownWidth ?? measured;
  const [index, setIndex] = useState(0);
  // Only the first photo is mounted (and decoded) until the person starts
  // swiping; then the rest join (speed pass 0349: every page of every card
  // was decoded up front, ~100 bitmaps after scrolling the browse list).
  // The pages not yet mounted keep their width, so paging lines up.
  const [allPages, setAllPages] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const dragFrom = useRef(0);
  const show = (i: number) => {
    setIndex(i);
    onIndexChange?.(i);
  };
  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width <= 0) return;
    show(Math.round(e.nativeEvent.contentOffset.x / width));
  };
  const onBeginDrag = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    dragFrom.current = e?.nativeEvent?.contentOffset?.x ?? 0;
    if (!allPages && photos.length > 1) setAllPages(true);
  };
  // A short drag or a light flick turns the page (pageAfterDrag), in place
  // of Android's paging, which wanted half the width.
  const onEndDrag = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width <= 0) return;
    const x = e.nativeEvent.contentOffset.x;
    const vx = e.nativeEvent.velocity?.x ?? 0;
    const page = pageAfterDrag(
      Math.round(dragFrom.current / width),
      x - dragFrom.current,
      vx,
      width,
      photos.length,
    );
    scrollRef.current?.scrollTo({ x: page * width, animated: true });
    show(page);
  };
  return (
    <View
      className="absolute inset-0"
      onLayout={
        knownWidth === undefined
          ? (e) => setMeasured(Math.round(e.nativeEvent.layout.width))
          : undefined
      }
    >
      {width > 0 ? (
        <ScrollView
          ref={scrollRef}
          testID="photo-pager"
          horizontal
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          // No momentum of its own: the drag's end picks the page.
          decelerationRate={0}
          onScrollBeginDrag={onBeginDrag}
          onScrollEndDrag={onEndDrag}
          onMomentumScrollEnd={onEnd}
          accessible={false}
          // Android still exposes a scroller to TalkBack (it read an empty
          // label); the gallery or card around it carries the label.
          importantForAccessibility="no-hide-descendants"
        >
          {photos.map((src, i) =>
            i === 0 || allPages ? (
              <LoadingImage
                key={i}
                source={src}
                contentFit="cover"
                transition={150}
                style={{ width, height: "100%" }}
                accessible={false}
              />
            ) : (
              <View key={i} testID="photo-page-later" style={{ width }} />
            ),
          )}
        </ScrollView>
      ) : null}
      {photos.length > 1 ? (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className={`absolute inset-x-0 flex-row items-center justify-center gap-2 ${
            dotsAt === "top" ? "top-3" : "bottom-3"
          }`}
          style={dotsAt === "top" && dotsRow ? { height: dotsRow } : undefined}
        >
          {photos.slice(0, 5).map((_, i) => (
            <View
              key={i}
              className={`h-1.5 w-1.5 rounded-full ${
                i === Math.min(index, 4) ? "bg-white" : "bg-white/60"
              }`}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
