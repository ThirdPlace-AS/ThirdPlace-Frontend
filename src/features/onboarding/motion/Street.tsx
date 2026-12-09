import { memo, useMemo } from "react";
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";

import type { Scheme } from "@/theme/scheme";

import { CachedXml } from "../art/CachedXml";
import { skylineXml, streetXml } from "../art/street";
import type { District } from "../flow";
import { bez, keys, type Curve } from "./curves";

// The street between two drawings during a step change, and the far town
// behind it (the prototype's ART5.street and ART5.skyline). Both are drawn
// once per move as one SvgXml each; only their views move (A4). The street
// rides with the world; it fades in over the first 10 % and out over the last.
// The far town moves at half the world's speed and shows only mid-move.

export type StreetGeom = {
  x: number;
  y: number;
  w: number;
  h: number;
  k: number;
  /** Ground line at the street's left and right ends, in the street's own px. */
  gl: number;
  gr: number;
};
export type FarGeom = {
  x: number;
  y: number;
  w: number;
  h: number;
  k: number;
  gy: number;
};

type StreetProps = {
  scheme: Scheme;
  district: District;
  walk: boolean;
  dir: 1 | -1;
  geom: StreetGeom;
  t: SharedValue<number>;
};

/** The street, placed in the world (StepTransition moves the world). */
export const Street = memo(function Street({
  scheme,
  district,
  walk,
  dir,
  geom,
  t,
}: StreetProps) {
  // A walk (a change of district) puts the new district's sign in the street.
  const sign = walk ? district : null;
  const xml = useMemo(
    () =>
      streetXml(scheme, {
        w: geom.w,
        h: geom.h,
        k: geom.k,
        gl: geom.gl,
        gr: geom.gr,
        district,
        sign,
        dir,
        n: walk ? 3 : 2,
      }),
    [scheme, geom, district, sign, dir, walk],
  );
  const style = useAnimatedStyle(() => ({
    opacity: keys(t.value, [
      [0, 0],
      [0.1, 1],
      [0.9, 1],
      [1, 0],
    ]),
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          left: geom.x,
          top: geom.y,
          width: geom.w,
          height: geom.h,
        },
        style,
      ]}
    >
      <CachedXml xml={xml} />
    </Animated.View>
  );
});

type FarProps = {
  scheme: Scheme;
  district: District;
  dir: 1 | -1;
  geom: FarGeom;
  /** Distance the world travels (px); the far town goes half of it. */
  T: number;
  t: SharedValue<number>;
  curve: Curve;
};

/** The far town behind the world, at half its speed, only mid-move. */
export const FarTown = memo(function FarTown({
  scheme,
  district,
  dir,
  geom,
  T,
  t,
  curve,
}: FarProps) {
  const xml = useMemo(
    () =>
      skylineXml(scheme, {
        w: geom.w,
        h: geom.h,
        k: geom.k,
        gy: geom.gy,
        door: district === "Smak og behov" || district === "Til slutt",
      }),
    [scheme, geom, district],
  );
  const style = useAnimatedStyle(() => ({
    opacity: keys(t.value, [
      [0, 0],
      [0.3, 1],
      [0.7, 1],
      [1, 0],
    ]),
    transform: [{ translateX: (-T / 2) * dir * bez(curve, t.value) }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          left: geom.x,
          top: geom.y,
          width: geom.w,
          height: geom.h,
        },
        style,
      ]}
    >
      <CachedXml xml={xml} />
    </Animated.View>
  );
});
