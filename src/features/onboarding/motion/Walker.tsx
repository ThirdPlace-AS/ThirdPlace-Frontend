import { memo } from "react";
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";

import type { Scheme } from "@/theme/scheme";

import { CachedXml } from "../art/CachedXml";
import { SCENES } from "../art/scenes.generated";
import { bez, keys, type Curve } from "./curves";

// Your pin crossing the street at a change of part (v69: the pin is you). It
// stays at the window's middle while the world moves under it, its feet on the
// street's slab (a straight line, so its height there rides the world's own
// curve), fading in at 28–38 % of the move and out at 62–72 %, with three small
// bobs. Only the view moves (A4).

/** The walker drawing's foot line in its own units (art5.js WALKER.foot). */
export const WALKER_FOOT = 98;

type Props = {
  scheme: Scheme;
  dir: 1 | -1;
  /** Centre x and the foot's y at the start and the end of the move, in px. */
  cx: number;
  foot0: number;
  foot1: number;
  /** Pixels per drawing unit (the street's k × 0.92). */
  kw: number;
  t: SharedValue<number>;
  curve: Curve;
};

export const Walker = memo(function Walker({
  scheme,
  dir,
  cx,
  foot0,
  foot1,
  kw,
  t,
  curve,
}: Props) {
  const s = SCENES.walker;
  const w = s.w * kw;
  const h = s.h * kw;
  const style = useAnimatedStyle(() => {
    const v = t.value;
    // three bobs, each up and down on an ease-in-out
    const phase = (v * 3) % 1;
    const bob = -2.6 * kw * Math.sin(Math.PI * phase);
    return {
      opacity: keys(v, [
        [0, 0],
        [0.28, 0],
        [0.38, 1],
        [0.62, 1],
        [0.72, 0],
        [1, 0],
      ]),
      transform: [
        { translateY: (foot1 - foot0) * bez(curve, v) + bob },
        { scaleX: dir },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          left: cx - w / 2,
          top: foot0 - WALKER_FOOT * kw,
          width: w,
          height: h,
        },
        style,
      ]}
    >
      <CachedXml xml={s[scheme].base} />
    </Animated.View>
  );
});
