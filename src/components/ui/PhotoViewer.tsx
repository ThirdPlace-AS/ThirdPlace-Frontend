// Full-screen photo viewer (PDF p24 Bildeviser; Phase 11 G5): swipe between
// photos, "3 av 10" counter, ✕ to close (top right, as Airbnb’s viewer),
// a swipe down closes it too (user 2026-11-26); Android back closes (Overlay).
// Bundled fixture photos only (no media contract).
// Opens out of the tapped thumbnail when the caller passes its rect (`from`,
// see useOriginRect) and shrinks back into it if closed on the same photo;
// after paging to another photo it fades out (0457).
// Since 0614 (user 2026-11-29, the Airbnb app's viewer): the page's own
// background, not black, and each photo inset 8 dp with radius 24.
// Pinch and double-tap zoom (controls review 2026-12-24, item 54): while a
// photo is zoomed, a drag moves it, and paging and swipe-down wait until
// it is back at full view.
import { useRef, useState, type ReactNode } from "react";
import {
  FlatList,
  Image,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  View,
  useWindowDimensions,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { smallImage } from "@/fixtures/images";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useThemeColors } from "@/theme";
import { motion } from "@/theme/motion";

import { IconButton } from "./IconButton";
import { LoadingImage } from "./LoadingImage";
import type { Rect } from "./originMotion";
import { Overlay } from "./Overlay";
import { pageAfterDrag } from "./pageAfterDrag";
import { StatusBarStyle } from "./StatusBarStyle";
import { Text } from "./Text";

import type { PhotoSource } from "@/fixtures/photoSource";
/** The photo's size inside the box, keeping its proportions (a bundled
 *  photo knows its size); the whole box when it does not. */
function fitted(
  source: PhotoSource,
  maxW: number,
  maxH: number,
): { width: number; height: number } {
  const r = Image.resolveAssetSource(source);
  if (!r?.width || !r?.height) return { width: maxW, height: maxH };
  const k = Math.min(maxW / r.width, maxH / r.height);
  return { width: Math.round(r.width * k), height: Math.round(r.height * k) };
}

/** Drag (dp) or downward speed (dp/s) that closes the viewer. */
const CLOSE_DRAG = 120;
const CLOSE_FLICK = 900;
/** Zoom limits and the double tap's step. */
export const ZOOM_MAX = 4;
export const ZOOM_DOUBLE_TAP = 2.5;

/** A zoom kept inside its limits; near full view it snaps back to 1. */
export function clampZoom(scale: number): number {
  "worklet";
  const s = Math.min(ZOOM_MAX, Math.max(1, scale));
  return s < 1.05 ? 1 : s;
}

/** How far a zoomed photo may move before its edge leaves the frame. */
function clampPan(v: number, size: number, scale: number): number {
  "worklet";
  const max = Math.max(0, (size * scale - size) / 2);
  return Math.min(max, Math.max(-max, v));
}

type Rest = { s: number; x: number; y: number };
const AT_REST: Rest = { s: 1, x: 0, y: 0 };

/** One photo that pinches, double-taps and pans while zoomed. */
function ZoomablePhoto({
  width,
  height,
  onZoomed,
  children,
}: {
  width: number;
  height: number;
  onZoomed: (zoomed: boolean) => void;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const startScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  // The resting transform as React state too: inside a Modal a commit can
  // drop the animated style on Android, and the plain style keeps the photo
  // where it was left (the Sheet/Overlay settled pattern).
  const [rest, setRest] = useState<Rest>(AT_REST);
  const settle = (r: Rest) => {
    setRest(r);
    onZoomed(r.s > 1);
  };
  const timing = { duration: motion.duration.fast };
  const to = (v: number) => {
    "worklet";
    return reduced ? v : withTiming(v, timing);
  };
  const pinch = Gesture.Pinch()
    .onStart(() => {
      startScale.set(scale.get());
    })
    .onUpdate((e) => {
      scale.set(Math.min(ZOOM_MAX, Math.max(1, startScale.get() * e.scale)));
    })
    .onEnd(() => {
      const s = clampZoom(scale.get());
      const nx = s === 1 ? 0 : clampPan(x.get(), width, s);
      const ny = s === 1 ? 0 : clampPan(y.get(), height, s);
      scale.set(to(s));
      x.set(to(nx));
      y.set(to(ny));
      runOnJS(settle)({ s, x: nx, y: ny });
    });
  // A drag moves the photo only while it is zoomed; at full view it fails
  // at once, so the pager and the swipe-down keep their drags.
  const pan = Gesture.Pan()
    .manualActivation(true)
    .onTouchesMove((_e, manager) => {
      if (scale.get() > 1) manager.activate();
      else manager.fail();
    })
    .onStart(() => {
      startX.set(x.get());
      startY.set(y.get());
    })
    .onUpdate((e) => {
      const s = scale.get();
      x.set(clampPan(startX.get() + e.translationX, width, s));
      y.set(clampPan(startY.get() + e.translationY, height, s));
    })
    .onEnd(() => {
      runOnJS(settle)({ s: scale.get(), x: x.get(), y: y.get() });
    });
  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((e, ok) => {
      if (!ok) return;
      if (scale.get() > 1) {
        scale.set(to(1));
        x.set(to(0));
        y.set(to(0));
        runOnJS(settle)(AT_REST);
      } else {
        const s = ZOOM_DOUBLE_TAP;
        // Zooms in on the tapped point.
        const nx = clampPan((width / 2 - e.x) * (s - 1), width, s);
        const ny = clampPan((height / 2 - e.y) * (s - 1), height, s);
        scale.set(to(s));
        x.set(to(nx));
        y.set(to(ny));
        runOnJS(settle)({ s, x: nx, y: ny });
      }
    });
  const gesture = Gesture.Simultaneous(pinch, pan, doubleTap);
  const zoomStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.get() },
      { translateY: y.get() },
      { scale: scale.get() },
    ],
  }));
  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[
          { width, height, alignItems: "center", justifyContent: "center" },
          {
            transform: [
              { translateX: rest.x },
              { translateY: rest.y },
              { scale: rest.s },
            ],
          },
          zoomStyle,
        ]}
      >
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

export function PhotoViewer({
  photos,
  index,
  onClose,
  label,
  from,
}: {
  photos: readonly PhotoSource[];
  /** Photo to open at; null = closed. */
  index: number | null;
  onClose: () => void;
  label?: string;
  /** Window rect of the tapped thumbnail; without it the viewer zooms from
   *  the press point. */
  from?: Rect | null;
}) {
  // Keep the last index while the Overlay animates out.
  const [shown, setShown] = useState(index ?? 0);
  // Still on the photo it opened at: closing shrinks back into the thumbnail.
  const [atStart, setAtStart] = useState(true);
  if (index !== null && index !== shown) setShown(index);
  const c = useThemeColors();
  const [wasOpen, setWasOpen] = useState(index !== null);
  if ((index !== null) !== wasOpen) {
    setWasOpen(index !== null);
    if (index !== null) setAtStart(true);
  }
  return (
    <Overlay
      visible={index !== null}
      onClose={onClose}
      enter={atStart ? "zoom" : "fade"}
      from={from}
      backdrop={c.background}
      statusBarTranslucent
      accessibilityLabel={label ?? "Bilder"}
    >
      <ViewerBody
        photos={photos}
        start={shown}
        onClose={onClose}
        onPage={(i) => setAtStart(i === shown)}
      />
    </Overlay>
  );
}

function ViewerBody({
  photos,
  start,
  onClose,
  onPage,
}: {
  photos: readonly PhotoSource[];
  start: number;
  onClose: () => void;
  onPage: (index: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [current, setCurrent] = useState(start);
  // A zoomed photo keeps the drags: no paging, no swipe-down.
  const [zoomed, setZoomed] = useState(false);
  const n = photos.length;
  const listRef = useRef<FlatList<PhotoSource>>(null);
  const dragFrom = useRef(0);
  const show = (i: number) => {
    setCurrent(i);
    onPage(i);
  };
  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    show(Math.round(e.nativeEvent.contentOffset.x / width));
  };
  // A short drag or a light flick turns the page, as on the cards
  // (pageAfterDrag, user 2026-11-29): Android's paging wanted half the width.
  const onBeginDrag = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    dragFrom.current = e?.nativeEvent?.contentOffset?.x ?? 0;
  };
  const onEndDrag = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const page = pageAfterDrag(
      Math.round(dragFrom.current / width),
      x - dragFrom.current,
      e.nativeEvent.velocity?.x ?? 0,
      width,
      n,
    );
    listRef.current?.scrollToOffset({ offset: page * width, animated: true });
    show(page);
  };
  // Swipe down to close: the photo follows the finger (a little smaller as
  // it goes) and the bar fades; past CLOSE_DRAG or a quick flick it closes,
  // otherwise it springs back. Sideways drags stay with the pager.
  const drag = useSharedValue(0);
  const pan = Gesture.Pan()
    .enabled(!zoomed)
    .activeOffsetY(16)
    .failOffsetX([-16, 16])
    .onUpdate((e) => {
      drag.set(Math.max(0, e.translationY));
    })
    .onEnd((e) => {
      if (e.translationY > CLOSE_DRAG || e.velocityY > CLOSE_FLICK) {
        runOnJS(onClose)();
      } else {
        drag.set(withTiming(0, { duration: motion.duration.fast }));
      }
    });
  const photoStyle = useAnimatedStyle(() => {
    const v = drag.get();
    return {
      transform: [
        { translateY: v },
        { scale: 1 - Math.min(v / height, 1) * 0.25 },
      ],
    };
  });
  const barStyle = useAnimatedStyle(() => ({
    opacity: 1 - Math.min(drag.get() / CLOSE_DRAG, 1),
  }));
  return (
    <View className="flex-1">
      <StatusBarStyle style="auto" />
      <GestureDetector gesture={pan}>
        <Animated.View style={[{ flex: 1 }, photoStyle]}>
          <FlatList
            ref={listRef}
            data={photos as PhotoSource[]}
            horizontal
            scrollEnabled={!zoomed}
            // No momentum of its own: the drag's end picks the page.
            decelerationRate={0}
            onScrollBeginDrag={onBeginDrag}
            onScrollEndDrag={onEndDrag}
            initialScrollIndex={Math.min(start, n - 1)}
            getItemLayout={(_, i) => ({
              length: width,
              offset: width * i,
              index: i,
            })}
            // The photo opened and its neighbours, not the whole set (speed pass
            // 0350: the defaults mounted and decoded up to ten full photos).
            initialNumToRender={1}
            maxToRenderPerBatch={1}
            windowSize={3}
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onEnd}
            keyExtractor={(_, i) => String(i)}
            renderItem={({ item, index: i }) => (
              <View
                style={{ width, height }}
                className="items-center justify-center"
                accessible
                accessibilityRole="image"
                accessibilityLabel={`Bilde ${i + 1} av ${n}`}
              >
                <ZoomablePhoto
                  width={width}
                  height={height}
                  onZoomed={setZoomed}
                >
                  <LoadingImage
                    source={item}
                    contentFit="cover"
                    // The small file the thumbnail just drew (in memory) paints on
                    // the first frame, so the photo grows from the start (0457).
                    placeholder={smallImage(item)}
                    placeholderContentFit="cover"
                    transition={150}
                    style={[
                      fitted(item, width - 16, height * 0.8),
                      { borderRadius: 24 },
                    ]}
                  />
                </ZoomablePhoto>
              </View>
            )}
          />
        </Animated.View>
      </GestureDetector>
      <Animated.View
        pointerEvents="box-none"
        style={[
          { position: "absolute", left: 0, right: 0, top: insets.top + 8 },
          barStyle,
        ]}
      >
        <View
          pointerEvents="box-none"
          className="flex-row items-center justify-between px-gutter"
        >
          {/* As wide as the ✕ (an md IconButton, 40), so the count sits in
              the middle (sheets review 2026-12-24: w-10 is 35 on native). */}
          <View style={{ width: 40 }} />
          <Text variant="label">{`${current + 1} av ${n}`}</Text>
          <IconButton icon="close" label="Lukk" onPress={onClose} />
        </View>
      </Animated.View>
    </View>
  );
}
