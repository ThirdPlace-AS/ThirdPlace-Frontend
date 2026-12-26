// Swipeable photo strip for a browse card (Phase 8, benchmark B3): pages
// horizontally with dots at the bottom (or the top, `dotsAt`, where the
// browse card keeps its vibe pills at the bottom); a single photo renders
// without dots.
// Bundled demo art only (no media contract).
import { useEffect, useRef, useState } from "react";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  View,
  type ScrollViewInstance,
} from "react-native";
// Gesture-handler ScrollView: a plain RN one lost the horizontal pan to the
// browse sheet's gesture handler, so photos never paged.
import {
  Gesture,
  GestureDetector,
  ScrollView,
} from "react-native-gesture-handler";

import { LoadingImage } from "@/components/ui/LoadingImage";
import { pageAfterDrag } from "@/components/ui/pageAfterDrag";
import { ON_MEDIA_HALO } from "@/theme";

import type { PhotoSource } from "@/fixtures/photoSource";
export {
  PAGE_TURN_SHARE,
  PAGE_TURN_SPEED,
  pageAfterDrag,
} from "@/components/ui/pageAfterDrag";

const DOT = { width: 8, height: 8, ...ON_MEDIA_HALO };
// The end dots of a window with more photos beyond them.
const DOT_SMALL = { width: 5, height: 5, ...ON_MEDIA_HALO };
/** Most dots in the row; past it they slide with the photo on show. */
export const MAX_DOTS = 5;

/**
 * Which photos the dots stand for (controls review 2026-12-24, item 56: past
 * five photos the last dot stuck while the photos went on). A window of
 * `max` around the photo on show, kept inside the set; `fadeStart` /
 * `fadeEnd` mark an end dot with more photos beyond it.
 */
export function dotWindow(
  index: number,
  count: number,
  max = MAX_DOTS,
): { start: number; end: number; fadeStart: boolean; fadeEnd: boolean } {
  if (count <= max)
    return { start: 0, end: count, fadeStart: false, fadeEnd: false };
  const start = Math.max(0, Math.min(index - Math.floor(max / 2), count - max));
  const end = start + max;
  return { start, end, fadeStart: start > 0, fadeEnd: end < count };
}

export function PhotoPager({
  photos,
  width: knownWidth,
  onIndexChange,
  dotsAt = "bottom",
  dotsRow,
  page,
  onPress,
}: {
  /** Turns to this photo when it changes (a screen reader's swipe up or
   *  down on the gallery). */
  page?: number;
  /** A tap on the photo, with the photo on show (opens the viewer). */
  onPress?: (index: number) => void;
  photos: PhotoSource[];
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
  const scrollRef = useRef<ScrollViewInstance>(null);
  const dragFrom = useRef(0);
  const show = (i: number) => {
    setIndex(i);
    onIndexChange?.(i);
  };
  // A page asked for from outside (a screen reader's swipe): the dots and
  // the pages follow at once, the strip scrolls there without a drag.
  const [askedPage, setAskedPage] = useState(page);
  if (page !== askedPage) {
    setAskedPage(page);
    if (page !== undefined) {
      setIndex(Math.max(0, Math.min(photos.length - 1, page)));
      setAllPages(true);
    }
  }
  useEffect(() => {
    if (page === undefined || width <= 0) return;
    const i = Math.max(0, Math.min(photos.length - 1, page));
    scrollRef.current?.scrollTo({ x: i * width, animated: true });
  }, [page, width, photos.length]);
  // A tap that does not move opens the photo; a drag stays with the pager.
  const tap = Gesture.Tap()
    .enabled(!!onPress)
    .runOnJS(true)
    .onEnd((_e, ok) => {
      if (ok) onPress?.(index);
    });
  const dots = dotWindow(index, photos.length);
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
        <GestureDetector gesture={tap}>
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
        </GestureDetector>
      ) : null}
      {photos.length > 1 ? (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className={`absolute inset-x-0 flex-row items-center justify-center ${
            dotsAt === "top" ? "top-3" : "bottom-3"
          }`}
          style={dotsAt === "top" && dotsRow ? { height: dotsRow } : undefined}
        >
          {/* On a soft dark pill, so the dots read on a bright photo too
              (walk 2026-12-24: the halo alone was not enough on snow and
              white walls; the dots themselves looked alike there
              until the pill went darker and the others dimmer). */}
          <View className="flex-row items-center gap-2 rounded-full bg-scrim/40 px-2 py-1">
            {photos.slice(dots.start, dots.end).map((_, k) => {
              const i = dots.start + k;
              const small =
                (k === 0 && dots.fadeStart) ||
                (i === dots.end - 1 && dots.fadeEnd);
              return (
                <View
                  key={i}
                  // 8 pt with a soft shadow (HIG review PAGES-10); an end
                  // dot with more beyond it is smaller.
                  style={small ? DOT_SMALL : DOT}
                  className={`rounded-full ${
                    i === index ? "bg-onMedia" : "bg-onMedia/50"
                  }`}
                />
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
}
