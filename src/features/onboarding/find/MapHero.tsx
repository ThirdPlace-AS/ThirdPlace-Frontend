// The town from above over Interesser and «Her er noen steder» (prototype v69
// map hero). Simplified: the prototype draws Gate 1's map (ART1.mapScene,
// not exported to the app); here it is the map part of For deg's small map
// tab (forYouBase, its list sheet cropped off), with the same eight pin
// groups. Every place is a quiet dot; a pick lights its pin group's pin
// (INTEREST_PIN_GROUP), which pops in as the prototype's paintLit does, and an
// unpick puts the dot back. Only whole views move (A4).
import { memo, useEffect, useMemo, useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { INTEREST_PIN_GROUP } from "@/components/map/services/pinGroup";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useScheme } from "@/theme";
import { duration, easing } from "@/theme/motion";

import { CachedXml } from "../art/CachedXml";
import { FOR_YOU_PINS, FRAGMENTS } from "../art/scenes.generated";
import { OnbStage } from "../motion/stage";

const SW = 300;
const SH = 220;
/** The map part of the drawing, in scene units (the list sheet starts at 132). */
const CROP_TOP = 8;
const CROP_BOTTOM = 132;
const STANDARD = Easing.bezier(...easing.standard);

const pinXml = (theme: "light" | "dark", group: string) => {
  const f = FRAGMENTS.forYou[theme] as Record<string, string>;
  const defs = (FRAGMENTS.defs as Record<string, string>)[theme] ?? "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SW} ${SH}"><defs>${defs}</defs>${f[`lit:${group}`] ?? ""}</svg>`;
};

function LitPin({
  xml,
  x,
  y,
  on,
  reduced,
}: {
  xml: string;
  x: number;
  y: number;
  on: boolean;
  reduced: boolean;
}) {
  const v = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    const to = on ? 1 : 0;
    if (v.get() === to) return;
    v.set(
      withTiming(to, {
        duration: reduced ? duration.fast : duration.slow,
        easing: reduced ? Easing.linear : STANDARD,
      }),
    );
  }, [on, reduced, v]);
  const style = useAnimatedStyle(() => ({
    opacity: v.get(),
    transform: [{ scale: reduced ? 1 : 0.4 + 0.6 * v.get() }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { transformOrigin: `${(x / SW) * 100}% ${(y / SH) * 100}%` },
        style,
      ]}
    >
      <CachedXml xml={xml} />
    </Animated.View>
  );
}

export const MapHero = memo(function MapHero({
  picks,
}: {
  picks: readonly string[];
}) {
  const theme = useScheme();
  const reduced = useReducedMotion();
  const [w, setW] = useState(0);
  const onLayout = (e: LayoutChangeEvent) =>
    setW(Math.round(e.nativeEvent.layout.width));
  const lit = useMemo(
    () => new Set<string>(picks.flatMap((p) => INTEREST_PIN_GROUP[p] ?? [])),
    [picks],
  );
  const k = w / SW;
  return (
    <View
      onLayout={onLayout}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      className="w-full overflow-hidden bg-surfaceMuted"
      style={{ height: Math.round((CROP_BOTTOM - CROP_TOP) * k) }}
    >
      {w > 0 ? (
        <OnbStage
          name="forYouBase"
          style={{ width: w, marginTop: -Math.round(CROP_TOP * k) }}
        >
          {FOR_YOU_PINS.map(([g, x, y]) => (
            <LitPin
              key={g}
              xml={pinXml(theme, g)}
              x={x}
              y={y}
              on={lit.has(g)}
              reduced={reduced}
            />
          ))}
        </OnbStage>
      ) : null}
    </View>
  );
});
