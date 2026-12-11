import { memo, useEffect, useState, type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useScheme } from "@/theme";
import { duration, easing } from "@/theme/motion";

import { CachedXml } from "./CachedXml";
import { SCENES, type SceneLayer, type SceneName } from "./scenes.generated";

// One onboarding drawing (R1): the scene's static base as one SvgXml, each layer
// as its own full-size SvgXml in an Animated.View above it, shown or hidden
// whole (A4: no SVG prop ever animates). A layer with an origin pops (grows
// from 0.4) as the prototype's .al.pop does. Live text (a name, a date, an
// area) is RN Text laid over the drawing by the page: pass it as children,
// placed in the scene's own units with sceneBox().
//
// The prototype moves a layer over var(--me): 320 ms on the standard curve,
// 150 ms linear with reduced motion, and no pop then.

type Props = {
  name: SceneName;
  /** Layers to show, by id; any not named stays hidden. */
  on?: Readonly<Record<string, boolean | undefined>>;
  /** A layer shown at this opacity in place of 1 (the prototype's .wait: an
   *  answer not yet picked shows its default faded). */
  dim?: number;
  /** Override the drawing for a layer id with other XML (composed at run time). */
  xmlFor?: Readonly<Record<string, string>>;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

const STANDARD = Easing.bezier(...easing.standard);

function LayerView({
  layer,
  shown,
  dim,
  reduced,
  xml,
  instant,
}: {
  layer: SceneLayer;
  shown: boolean;
  dim: number;
  reduced: boolean;
  xml: string;
  /** Shown when the drawing mounted: it starts in place, no fade or pop. */
  instant: boolean;
}) {
  const target = shown ? dim : 0;
  const v = useSharedValue(instant ? target : 0);
  useEffect(() => {
    // Only a change animates: a timing started on mount would outlive a copy
    // that unmounts within 320 ms (the step change's world), and Reanimated
    // then retries its updates on the gone view on every event.
    if (v.value === target) return;
    v.value = withTiming(target, {
      duration: reduced ? duration.fast : duration.slow,
      easing: reduced ? Easing.linear : STANDARD,
    });
  }, [target, reduced, v]);
  const pop = !!layer.origin && !reduced;
  const style = useAnimatedStyle(() => {
    if (!pop) return { opacity: v.value };
    const k = dim ? Math.min(1, v.value / dim) : 0;
    return { opacity: v.value, transform: [{ scale: 0.4 + 0.6 * k }] };
  });
  const origin = layer.origin
    ? { transformOrigin: `${layer.origin[0] * 100}% ${layer.origin[1] * 100}%` }
    : null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, origin, style]}
    >
      <CachedXml xml={xml} />
    </Animated.View>
  );
}

export const SceneView = memo(function SceneView({
  name,
  on,
  dim = 1,
  xmlFor,
  style,
  children,
}: Props) {
  const scheme = useScheme();
  const reduced = useReducedMotion();
  const scene = SCENES[name];
  const art = scene[scheme];
  // A layer mounts the first time it shows and then stays (so it can fade
  // out): the hidden ones hold more SVG elements than the bases, and mounting
  // them all made each step change wait on views nobody sees. Layers shown at
  // mount start in place; later ones fade or pop in as before.
  const [atMount] = useState(
    () => new Set(art.layers.filter((l) => on?.[l.id]).map((l) => l.id)),
  );
  const [seen, setSeen] = useState(atMount);
  const fresh = art.layers.filter((l) => on?.[l.id] && !seen.has(l.id));
  if (fresh.length) setSeen(new Set([...seen, ...fresh.map((l) => l.id)]));
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[{ aspectRatio: scene.w / scene.h }, style]}
    >
      <CachedXml xml={art.base} />
      {art.layers.map((l) =>
        seen.has(l.id) ? (
          <LayerView
            key={l.id}
            layer={l}
            shown={!!on?.[l.id]}
            dim={dim}
            reduced={reduced}
            xml={xmlFor?.[l.id] ?? l.xml}
            instant={atMount.has(l.id)}
          />
        ) : null,
      )}
      {children}
    </View>
  );
});

/** A box in a scene's own units as percentages of the drawing, for text laid
 *  over it (the prototype's TAG.name, BIRTH.dd, SIGN.box: [x, y, w, h] in % or
 *  units). */
export function sceneBox(
  name: SceneName,
  [x, y, w, h]: readonly [number, number, number, number],
  unit: "units" | "percent" = "units",
): ViewStyle {
  const s = SCENES[name];
  const fx = unit === "units" ? 100 / s.w : 1;
  const fy = unit === "units" ? 100 / s.h : 1;
  return {
    position: "absolute",
    left: `${x * fx}%`,
    top: `${y * fy}%`,
    width: `${w * fx}%`,
    height: `${h * fy}%`,
  };
}
