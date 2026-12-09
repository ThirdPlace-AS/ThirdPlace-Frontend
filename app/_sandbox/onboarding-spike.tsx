import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { SvgXml } from "react-native-svg";

import { Screen, Text } from "@/components/ui";
import { SceneView } from "@/features/onboarding/art/SceneView";
import { SCENES } from "@/features/onboarding/art/scenes.generated";
import { streetXml } from "@/features/onboarding/art/street";
import { useScheme } from "@/theme";

// R0 spike (ledger 0653): the heaviest step change the onboarding makes, a
// «walk» (560 ms): two steps mounted, each with its drawing, the street between
// them, your pin crossing, and three tokens settling. Run it in a loop and read
// `adb shell dumpsys gfxinfo com.thirdplace.app framestats`. Dev-only route.
const WALK_MS = 560;
const INOUT = Easing.bezier(0.45, 0, 0.25, 1);

function Page({ title, scene }: { title: string; scene: "room" | "planWall" }) {
  return (
    <View className="flex-1 gap-4 px-6 pt-6">
      <Text variant="title">{title}</Text>
      <SceneView name={scene} on={{ Introvert: true, Spontan: true }} />
      <View className="gap-2">
        {["Rolig", "Litt av begge", "Mye folk"].map((l) => (
          <View key={l} className="rounded-sm border border-line p-4">
            <Text>{l}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function OnboardingSpike() {
  const { width } = useWindowDimensions();
  const scheme = useScheme();
  const p = useSharedValue(0);
  const [moving, setMoving] = useState(false);
  const [full, setFull] = useState(true);
  const T = width * 1.15;
  const k = (width - 48) / SCENES.room.w;
  const street = useMemo(
    () =>
      streetXml(scheme, {
        w: T,
        h: 220,
        k,
        gl: 190,
        gr: 190,
        district: "Deg og andre",
        sign: "Deg og andre",
        dir: 1,
      }),
    [scheme, T, k],
  );
  const walker = SCENES.walker[scheme].base;

  const finish = useCallback(() => setMoving(false), []);
  const run = (times: number, all: boolean) => {
    setFull(all);
    setMoving(true);
    p.set(0);
    p.set(
      withRepeat(
        withTiming(1, { duration: WALK_MS, easing: INOUT }),
        times,
        false,
        (f) => {
          if (f) runOnJS(finish)();
        },
      ),
    );
  };

  const oldStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -T * p.value }],
    opacity: interpolate(p.value, [0, 0.35, 1], [1, 0, 0]),
  }));
  const newStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: T * (1 - p.value) }],
    opacity: interpolate(p.value, [0, 0.35, 1], [0, 0, 1]),
  }));
  const streetStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: width * 0.5 - T * p.value }],
    opacity: interpolate(p.value, [0, 0.1, 0.9, 1], [0, 1, 1, 0]),
  }));
  const walkStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      p.value,
      [0, 0.28, 0.38, 0.62, 0.72, 1],
      [0, 0, 1, 1, 0, 0],
    ),
    transform: [
      { translateY: -2.6 * Math.abs(Math.sin(p.value * Math.PI * 3)) },
    ],
  }));
  const tok = (i: number) =>
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useAnimatedStyle(() => ({
      transform: [
        { translateY: interpolate(p.value, [0, 1], [-40 - i * 10, 0]) },
        { scale: interpolate(p.value, [0, 0.5, 1], [0.6, 1.1, 1]) },
      ],
      opacity: interpolate(p.value, [0, 0.2, 1], [0, 1, 1]),
    }));
  const t0 = tok(0);
  const t1 = tok(1);
  const t2 = tok(2);

  return (
    <Screen>
      <View className="flex-1" style={{ overflow: "hidden" }}>
        {full && (
          <Animated.View
            style={[StyleSheet.absoluteFill, streetStyle]}
            renderToHardwareTextureAndroid={moving}
            pointerEvents="none"
          >
            <View
              style={{ position: "absolute", top: 80, width: T, height: 220 }}
            >
              <SvgXml xml={street} width="100%" height="100%" />
            </View>
          </Animated.View>
        )}
        <Animated.View
          style={[StyleSheet.absoluteFill, oldStyle]}
          renderToHardwareTextureAndroid={moving}
        >
          <Page title="Hvordan lader du opp?" scene="room" />
        </Animated.View>
        <Animated.View
          style={[StyleSheet.absoluteFill, newStyle]}
          renderToHardwareTextureAndroid={moving}
        >
          <Page title="Hvordan planlegger du?" scene="planWall" />
        </Animated.View>
        {full && (
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: "absolute",
                left: width / 2 - 18,
                top: 190,
                width: 37,
                height: 96,
              },
              walkStyle,
            ]}
          >
            <SvgXml xml={walker} width="100%" height="100%" />
          </Animated.View>
        )}
        {full &&
          [t0, t1, t2].map((s, i) => (
            <Animated.View
              key={i}
              pointerEvents="none"
              className="rounded-full bg-ember"
              style={[
                {
                  position: "absolute",
                  left: 60 + i * 40,
                  top: 420,
                  width: 28,
                  height: 28,
                },
                s,
              ]}
            />
          ))}
      </View>
      <View className="flex-row gap-4 p-4">
        <Pressable
          testID="spike-run"
          onPress={() => run(20, true)}
          className="rounded-sm bg-ink px-6 py-4"
        >
          <Text className="text-background">Kjør 20</Text>
        </Pressable>
        <Pressable
          testID="spike-push"
          onPress={() => run(20, false)}
          className="rounded-sm bg-ink px-6 py-4"
        >
          <Text className="text-background">Bare skyv</Text>
        </Pressable>
        <Text>{moving ? "…" : "klar"}</Text>
      </View>
    </Screen>
  );
}
