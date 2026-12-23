// The payoffs' tokens (ledger 0657): small ink pills that settle onto the
// pause's words and the tags of «Du er inne» (prototype v67d/v67f). A layer
// over the onboarding screen, untouchable and hidden from screen readers: the
// words and tags are in the page all along. The app's RootPortal holds a
// single slot (the map's page sheet), so the layer sits at the onboarding
// screen's root and measures its own window origin instead.
//
// Each token measures its size, then runs one linear timing; its word shows
// at 84 % through a JS timer, so a dropped frame never keeps a word blank.
// A token cut short (its page left) lands at once. Reduced motion: no tokens,
// every word shows at rest.
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import {
  type LayoutChangeEvent,
  StyleSheet,
  View,
  type HostInstance,
} from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

import { Text } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { mapPalette, useElevation, useThemeColors } from "@/theme";

import {
  landsAt,
  type Rect,
  SAFETY_MS,
  tokenFrame,
  type TokenGroup,
  tokenPath,
  type TokenSpec,
} from "./tokenPlan";

type Point = { x: number; y: number };

/** A view's rectangle in window coordinates, or null if it has none. */
export function rectOf(view: HostInstance | null): Promise<Rect | null> {
  return new Promise((resolve) => {
    if (!view) return resolve(null);
    view.measureInWindow((x, y, w, h) =>
      resolve(w > 0 && h > 0 ? { x, y, w, h } : null),
    );
  });
}

// A token wears the colour of where its answer goes: the map's pin colours,
// ember for a save (the heart's colour).
const GROUP_PALETTE: Record<Exclude<TokenGroup, "save">, string | undefined> = {
  prof: mapPalette.water,
  area: mapPalette.wellness,
  kind: mapPalette.nature,
  int: mapPalette.social,
  use: mapPalette.culture,
  pref: mapPalette.night,
};

function useGroupColor(): (g: TokenGroup) => string {
  const ember = useThemeColors().ember;
  return useCallback(
    (g: TokenGroup) =>
      (g === "save" ? ember : GROUP_PALETTE[g]) ?? "transparent",
    [ember],
  );
}

function Token({
  spec,
  origin,
  color,
  onLand,
}: {
  spec: TokenSpec;
  origin: Point;
  color: string;
  onLand: (key: string) => void;
}) {
  const c = useThemeColors();
  const elev = useElevation();
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const t = useSharedValue(0);
  const landed = useRef(false);
  const land = useCallback(() => {
    if (landed.current) return;
    landed.current = true;
    onLand(spec.key);
  }, [onLand, spec.key]);

  const path = size ? tokenPath(spec, size, origin) : null;

  useEffect(() => {
    if (!size) return;
    t.set(
      withDelay(
        spec.delay,
        withTiming(1, { duration: spec.duration, easing: Easing.linear }),
      ),
    );
    const id = setTimeout(land, landsAt(spec));
    return () => {
      clearTimeout(id);
      cancelAnimation(t);
    };
  }, [size, spec, t, land]);
  // A token cut short (its page left, the layer cleared) shows its word.
  useEffect(() => () => land(), [land]);

  const style = useAnimatedStyle(() => {
    if (!path) return { opacity: 0 };
    const f = tokenFrame(path, t.get());
    return {
      opacity: f.opacity,
      transform: [{ translateX: f.x }, { translateY: f.y }, { scale: f.scale }],
    };
  });

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!size && width > 0) setSize({ w: width, h: height });
  };

  return (
    <Animated.View style={[styles.token, style]} onLayout={onLayout}>
      <View
        className="flex-row items-center rounded-full bg-ink"
        style={[styles.pill, elev.e2]}
      >
        <View
          style={[styles.dot, { backgroundColor: color, borderColor: c.onInk }]}
        />
        <Text
          variant="caption"
          weight="semibold"
          tone="onInk"
          numberOfLines={1}
          style={styles.label}
        >
          {spec.label}
        </Text>
      </View>
    </Animated.View>
  );
}

export function TokenFlight({
  tokens,
  onLand,
}: {
  tokens: readonly TokenSpec[];
  /** A word or tag may show now (its token is 84 % in, or cut short). */
  onLand: (key: string) => void;
}) {
  const reduced = useReducedMotion();
  const colorOf = useGroupColor();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [origin, setOrigin] = useState<Point | null>(null);

  const measure = useCallback(() => {
    ref.current?.measureInWindow((x, y) => setOrigin({ x, y }));
  }, []);

  // Reduced motion, or nothing measured in time: every word shows.
  useEffect(() => {
    if (!tokens.length) return;
    if (reduced) {
      tokens.forEach((t) => onLand(t.key));
      return;
    }
    const id = setTimeout(
      () => tokens.forEach((t) => onLand(t.key)),
      SAFETY_MS,
    );
    return () => clearTimeout(id);
  }, [tokens, reduced, onLand]);

  if (reduced) return null;
  return (
    <View
      ref={ref}
      onLayout={measure}
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {origin
        ? tokens.map((t) => (
            <Token
              key={t.key}
              spec={t}
              origin={origin}
              color={colorOf(t.group)}
              onLand={onLand}
            />
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  token: { position: "absolute", left: 0, top: 0 },
  pill: {
    minHeight: 28,
    maxWidth: 220,
    paddingLeft: 8,
    paddingRight: 11,
    gap: 6,
  },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5 },
  label: { flexShrink: 1 },
});
