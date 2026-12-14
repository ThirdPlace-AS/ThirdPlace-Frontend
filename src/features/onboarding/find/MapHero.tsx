// The town from above over Interesser and «Her er noen steder» (prototype v69
// buildHero): Gate 1's drawn map, full-bleed under the status bar, with the
// page's sheet over its lower 30 pt (audit 2026-12-09 a21/b11). Each place is
// a quiet dot; a pick lights every place of its pin group (INTEREST_PIN_GROUP
// → HERO_GROUPS, so Kaffe lights the cup and the fork and knife, as in the
// prototype; a22), popping in as paintLit does, and an unpick puts the dot
// back. Only whole views move (A4). At Større tekst the map is a 96 pt strip.
import { memo, useEffect, useMemo, useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

import { INTEREST_PIN_GROUP } from "@/components/map/services/pinGroup";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useTextScale } from "@/lib/a11yPrefs";
import { useScheme } from "@/theme";
import { duration, easing } from "@/theme/motion";

import { CachedXml } from "../art/CachedXml";
import { FRAGMENTS, HERO_GROUPS, HERO_SIZE } from "../art/scenes.generated";

type HeroLayer = {
  n: number;
  x: number;
  y: number;
  w: number;
  h: number;
  xml: string;
};
type HeroTheme = { base: string; quiet: HeroLayer[]; lit: HeroLayer[] };
const HERO = (FRAGMENTS as unknown as { hero: Record<string, HeroTheme> }).hero;

/** The crop at 390 pt wide, in scene units: the hero's height and the scene
 *  y at its top (prototype heroGeom; the shore sits at y 290). */
const CROP_H = 330;
const CROP_TOP = 40;
/** The strip at Større tekst (prototype HSTRIP), around the places' middle. */
const STRIP_H = 96;
const STRIP_MID = 222;
/** How far the page's sheet comes up over the map. */
export const HERO_OVERLAP = 30;
const STANDARD = Easing.bezier(...easing.standard);

function Place({
  quiet,
  lit,
  k,
  on,
  order,
  reduced,
}: {
  quiet: HeroLayer;
  lit: HeroLayer;
  k: number;
  on: boolean;
  order: number;
  reduced: boolean;
}) {
  const v = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    const to = on ? 1 : 0;
    if (v.get() === to) return;
    const t = withTiming(to, {
      duration: reduced ? duration.fast : on ? 300 : duration.fast,
      easing: reduced ? Easing.linear : STANDARD,
    });
    // Several places of one group pop in one after the other (70 ms apart).
    v.set(on && !reduced ? withDelay(order * 70, t) : t);
  }, [on, order, reduced, v]);
  const litStyle = useAnimatedStyle(() => ({
    opacity: v.get(),
    transform: [{ scale: reduced ? 1 : 0.4 + 0.6 * v.get() }],
  }));
  const dotStyle = useAnimatedStyle(() => ({ opacity: 1 - v.get() }));
  const box = (l: HeroLayer) => ({
    position: "absolute" as const,
    left: l.x * k,
    top: l.y * k,
    width: l.w * k,
    height: l.h * k,
  });
  return (
    <>
      <Animated.View pointerEvents="none" style={[box(quiet), dotStyle]}>
        <CachedXml xml={quiet.xml} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[box(lit), litStyle]}>
        <CachedXml xml={lit.xml} />
      </Animated.View>
    </>
  );
}

export const MapHero = memo(function MapHero({
  picks,
}: {
  picks: readonly string[];
}) {
  const theme = useScheme();
  const reduced = useReducedMotion();
  const big = useTextScale() > 1;
  const [w, setW] = useState(0);
  const onLayout = (e: LayoutChangeEvent) =>
    setW(Math.round(e.nativeEvent.layout.width));
  const lit = useMemo(
    () => new Set<string>(picks.flatMap((p) => INTEREST_PIN_GROUP[p] ?? [])),
    [picks],
  );
  const k = w / HERO_SIZE.w;
  const h = big ? STRIP_H : Math.round(CROP_H * k);
  const top = big ? STRIP_MID - STRIP_H / 2 / (k || 1) : CROP_TOP;
  const art = HERO[theme] ?? HERO.light!;
  const seen = new Map<string, number>();
  return (
    <View
      onLayout={onLayout}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      className="w-full overflow-hidden bg-surfaceMuted"
      style={{ height: h }}
    >
      {w > 0 ? (
        <View
          style={{
            width: w,
            height: HERO_SIZE.h * k,
            marginTop: -Math.round(top * k),
          }}
        >
          <View style={StyleSheet.absoluteFill}>
            <CachedXml xml={art.base} />
          </View>
          {art.quiet.map((q) => {
            const l = art.lit.find((x) => x.n === q.n);
            const g = HERO_GROUPS[q.n] ?? "";
            if (!l) return null;
            const on = lit.has(g);
            const order = seen.get(g) ?? 0;
            seen.set(g, order + 1);
            return (
              <Place
                key={q.n}
                quiet={q}
                lit={l}
                k={k}
                on={on}
                order={order}
                reduced={reduced}
              />
            );
          })}
        </View>
      ) : null}
    </View>
  );
});
