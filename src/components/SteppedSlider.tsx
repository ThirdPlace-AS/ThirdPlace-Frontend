// Documented interop boundary: standard PanResponder gesture pattern. Refs are
// read only inside PanResponder callbacks / effects and written only from events
// — never during render — so the react-hooks/refs heuristic is a false positive.
// react-hooks/immutability is disabled too: the thumb shared value is driven from
// BOTH the sync effect (index → spring) and the gesture callbacks (finger-follow),
// guarded by the `dragging` ref — a valid Reanimated pattern the rule can't model.
/* eslint-disable react-hooks/refs, react-hooks/immutability */
import { useEffect, useRef, useState } from "react";
import {
  type LayoutChangeEvent,
  PanResponder,
  Pressable,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { haptics } from "@/lib/haptics";

import { motion, useScheme, useThemeColors, useElevation } from "@/theme";
import { Text } from "@/components/ui";

import { dragIntent } from "./sliderGesture";

const THUMB = 28;

/** The step under a point on the track: x from the first step's centre, w the
 *  track's length between the first and last centres. */
export function stepAt(x: number, w: number, last: number): number {
  const ratio = w > 0 ? Math.min(1, Math.max(0, x / w)) : 0;
  return Math.round(ratio * last);
}

// Single-handle slider that commits to discrete steps (used for "Varighet" /
// "Avstand"). The thumb + progress fill live in a reanimated shared value so the
// handle glides under the finger during the drag and springs to the committed
// step on release — smooth, while `index`/`onChange` stay discrete. `onChange`
// fires live on every move so the tick highlight + section subtitle track the
// drag. Reduced-motion-safe: springs collapse to instant sets.
export function SteppedSlider({
  labels,
  index,
  onChange,
  tapLabels = false,
  unset = false,
  label,
}: {
  labels: string[];
  index: number;
  onChange: (index: number) => void;
  /** Each stop's label takes a tap too (onboarding's sliders, as the
   *  prototype's stop buttons); hidden from a screen reader, which moves the
   *  slider itself. */
  tapLabels?: boolean;
  /** Not answered yet (onboarding): no fill, no picked stop or label, and no
   *  thumb on any scale (the prototype's .slider.unset; audit 0687; Avstand's
   *  six stops too since walk 2026-12-12 S6). A tap or a drag answers. */
  unset?: boolean;
  /** What TalkBack names the slider ("Avstand"): the section's title. */
  label: string;
}) {
  const elev = useElevation();
  const colors = useThemeColors();
  const dark = useScheme() === "dark";
  const [trackW, setTrackW] = useState(0);
  const trackWRef = useRef(0);
  // Where the touch went down on the track, and whether it has become a drag.
  const startX = useRef(0);
  const moved = useRef(false);
  // The touch went up or down first: a scroll of the sheet, so it neither
  // moves the thumb nor counts as a tap (0360).
  const scrolling = useRef(false);
  const dragging = useRef(false);
  // The step last sent to onChange during a drag: moving within a step sends
  // nothing (speed pass 0347: each send re-rendered Filtre and recounted).
  const sent = useRef(index);
  const last = labels.length - 1 || 1;

  const reduced = useReducedMotion();
  const thumbX = useSharedValue(0);
  const scale = useSharedValue(1);

  const xForIndex = (i: number) => (i / last) * trackW;

  useEffect(() => {
    if (dragging.current) return;
    const x = xForIndex(index);
    thumbX.value = reduced ? x : withSpring(x, motion.spring.snappy);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, trackW, reduced]);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width - THUMB;
    trackWRef.current = w;
    setTrackW(w);
  };

  // Created once; callbacks read the latest props via `latest`. A responder
  // rebuilt per render (onChange re-renders the parent on every move) loses its
  // accumulated gestureState, so g.dx would only be the latest move delta.
  const latest = useRef({ index, last, onChange, reduced });
  latest.current = { index, last, onChange, reduced };

  // The whole track takes the touch (Phase 19): the thumb rests at the right
  // end by default ("Alle"), about 30 dp from the screen edge, where Android's
  // back gesture starts, so a drag begun on the thumb closed Filtre instead.
  // A tap jumps to the nearest step on release; a horizontal drag follows the
  // finger from wherever it started. A touch that goes up or down first is the
  // sheet scrolling (sliderGesture.ts, 0360): it moves nothing, even a little
  // diagonally, and is no tap.
  const settle = () => {
    dragging.current = false;
    const p = latest.current;
    scale.value = p.reduced ? 1 : withSpring(1, motion.spring.snappy);
    const x = (p.index / p.last) * (trackWRef.current || 0);
    thumbX.value = p.reduced ? x : withSpring(x, motion.spring.snappy);
  };
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const w = trackWRef.current || 1;
        startX.current = Math.max(
          0,
          Math.min(w, e.nativeEvent.locationX - THUMB / 2),
        );
        moved.current = false;
        scrolling.current = false;
        sent.current = latest.current.index;
      },
      onPanResponderMove: (_e, g) => {
        const p = latest.current;
        const w = trackWRef.current || 1;
        if (!moved.current) {
          if (scrolling.current) return;
          const intent = dragIntent(g.dx, g.dy);
          if (intent === "scroll") scrolling.current = true;
          if (intent !== "drag") return;
          moved.current = true;
          dragging.current = true;
          scale.value = p.reduced ? 1 : withSpring(1.2, motion.spring.snappy);
        }
        const x = Math.max(0, Math.min(w, startX.current + g.dx));
        thumbX.value = x; // follow the finger
        const step = stepAt(x, w, p.last);
        if (step !== sent.current) {
          sent.current = step;
          // A detent tick for each step the thumb crosses (user 2026-11-09:
          // haptics where it makes sense; the price slider's 10 kr steps
          // stay silent, they would buzz).
          haptics.selection();
          p.onChange(step);
        }
      },
      onPanResponderRelease: () => {
        const p = latest.current;
        if (!moved.current && !scrolling.current)
          p.onChange(stepAt(startX.current, trackWRef.current || 1, p.last));
        settle();
      },
      onPanResponderTerminate: settle,
    }),
  ).current;

  const fillStyle = useAnimatedStyle(() => ({ width: thumbX.value }));
  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: thumbX.value }, { scale: scale.value }],
  }));

  return (
    <View>
      {/* The track, not the thumb, is the screen reader's slider: the thumb
          is transparent while unset, and TalkBack skipped it, so Avstand
          could not be answered (walk 0996). */}
      <View
        {...pan.panHandlers}
        onLayout={onLayout}
        className="h-7 justify-center"
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{
          text: unset ? "Ikke valgt" /* [F] */ : (labels[index] ?? ""),
        }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) => {
          const d = e.nativeEvent.actionName === "increment" ? 1 : -1;
          // From unset, the first step answers with the stop shown.
          onChange(unset ? index : Math.min(last, Math.max(0, index + d)));
        }}
      >
        {/* Each stop's mark centred on its point of the track, so the end
            ones sit under the thumb, not past the track's ends (parity
            audit 2026-12-13, Avstand). Onboarding's marks are the
            prototype's 6 pt dots. */}
        <View
          pointerEvents="none"
          className="h-0.5 flex-row justify-between"
          style={{ paddingHorizontal: THUMB / 2 - (tapLabels ? 3 : 1) }}
        >
          {labels.map((l, i) => {
            const on = !unset && i <= index;
            const at = !unset && i === index;
            return tapLabels ? (
              <View
                key={l}
                style={{
                  width: 6,
                  height: 6,
                  marginTop: -2,
                  borderRadius: 3,
                  backgroundColor: on ? colors.ink : colors.line,
                }}
              />
            ) : (
              <View
                key={l}
                style={{
                  width: 2,
                  height: at ? 10 : 6,
                  marginTop: at ? -4 : -2,
                  borderRadius: 1,
                  backgroundColor: on ? colors.ink : colors.line,
                }}
              />
            );
          })}
        </View>
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: THUMB / 2,
            right: THUMB / 2,
            height: 2,
            borderRadius: 1,
            backgroundColor: colors.line,
          }}
        />
        {trackW > 0 && !unset ? (
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: "absolute",
                left: THUMB / 2,
                height: 2,
                borderRadius: 1,
                backgroundColor: colors.ink,
              },
              fillStyle,
            ]}
          />
        ) : null}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              left: 0,
              width: THUMB,
              height: THUMB,
              borderRadius: THUMB / 2,
              backgroundColor: colors.surfaceRaised,
              borderWidth: unset ? 2 : 1,
              // Dark has no shadow to lift the thumb: its ring is the
              // control edge (≥ 3:1 on the sheet); light keeps the hairline
              // (design audit 2026-12-25).
              borderColor: dark ? colors.edge : colors.line,
              ...(unset ? null : elev.card),
              opacity: unset ? 0 : 1,
            },
            thumbStyle,
          ]}
        />
      </View>
      {tapLabels ? (
        <StopLabels
          labels={labels}
          index={unset ? -1 : index}
          trackW={trackW}
          onChange={onChange}
        />
      ) : (
        <View className="flex-row justify-between pt-1">
          {labels.map((l, i) => {
            const t = (
              <Text
                key={l}
                variant="caption"
                tone={i === index ? "ink" : "muted"}
              >
                {l}
              </Text>
            );
            return tapLabels ? (
              <Pressable
                key={l}
                onPress={() => onChange(i)}
                hitSlop={{ top: 10, bottom: 14, left: 8, right: 8 }}
                accessible={false}
                importantForAccessibility="no-hide-descendants"
              >
                {t}
              </Pressable>
            ) : (
              t
            );
          })}
        </View>
      )}
    </View>
  );
}

/** Onboarding's stop labels: each centred under its stop and as wide as the
 *  space between stops (two lines at most), the picked one semibold ink, the
 *  rest muted (the prototype's .stops buttons; audit 0687). Each takes a tap;
 *  hidden from a screen reader, which moves the slider itself. */
function StopLabels({
  labels,
  index,
  trackW,
  onChange,
}: {
  labels: string[];
  index: number;
  trackW: number;
  onChange: (i: number) => void;
}) {
  const last = labels.length - 1 || 1;
  const w = Math.min(96, trackW > 0 ? trackW / last : 96);
  // The row is as tall as its tallest label: two lines where a label wraps
  // (onboarding), one where they all fit (Legg til's Varighet left a blank
  // line under the stops, phone check 2026-12-16).
  const [rowH, setRowH] = useState<Record<number, number>>({});
  const tallest = Math.max(0, ...Object.values(rowH));
  return (
    <View
      style={{ height: tallest > 0 ? tallest : 44, marginTop: 4 }}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {trackW > 0
        ? labels.map((l, i) => {
            // Centred under its stop, but kept inside the row: the end
            // labels sit flush with the row's edges (0693: «Liten gruppe»
            // ran off the screen).
            const centre = THUMB / 2 + (i / last) * trackW;
            const left = Math.max(
              0,
              Math.min(centre - w / 2, trackW + THUMB - w),
            );
            const textAlign =
              i === 0 ? "left" : i === last ? "right" : "center";
            return (
              <Pressable
                key={l}
                onPress={() => onChange(i)}
                hitSlop={{ top: 10, bottom: 6 }}
                style={{ position: "absolute", top: 0, width: w, left }}
                onLayout={(e) => {
                  const h = Math.ceil(e.nativeEvent.layout.height);
                  setRowH((m) => (m[i] === h ? m : { ...m, [i]: h }));
                }}
              >
                <Text
                  variant="caption"
                  weight={i === index ? "semibold" : "regular"}
                  tone={i === index ? "ink" : "muted"}
                  style={{ textAlign }}
                  numberOfLines={2}
                >
                  {l}
                </Text>
              </Pressable>
            );
          })
        : null}
    </View>
  );
}
