// The top of a profile whose cover photo runs up to the screen's edge (user
// 2026-12-18, 0873: «the profile background cover image should cover all the
// top section»), as X, Strava and LinkedIn draw a profile: the status bar and
// the page's own bar (← · @handle · ••• on someone's page) sit over the photo
// in white, and once the cover has scrolled away a solid bar fades in under
// them and they turn ink. Profil has no bar row, only the status bar's
// backdrop. The cover itself draws a soft dark fade at its top so the white
// reads on a light photo (`ProfileCover`'s `topInset`).
import { useEffect, useState, type ReactNode } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { StatusBarStyle } from "@/components/ui";

import { coverHeight } from "./ProfileCover";

/** The page bar's height over the cover (the stack Header's row). */
export const COVER_BAR_H = 56;

/** How far the cover reaches up behind the status bar (and the page bar). */
export function useCoverInset(withBar: boolean) {
  const insets = useSafeAreaInsets();
  return insets.top + (withBar ? COVER_BAR_H : 0);
}

export type CoverBarTone = "onMedia" | undefined;

export function CoverTopBar({
  scrollY,
  photo,
  bar,
  coverInset,
}: {
  /** The page's scroll offset (the same value the cover stretches by). */
  scrollY: Animated.Value;
  /** A photo (white over it) or the plain band (ink, as any page). */
  photo: boolean;
  /** The bar row's content, given the tone to draw it in. */
  bar?: (tone: CoverBarTone) => ReactNode;
  /** How far the cover reaches above the page, when more than this bar
   *  (Profil's cover reaches behind a bar row it does not draw, 0887). */
  coverInset?: number;
}) {
  const insets = useSafeAreaInsets();
  const barTotal = insets.top + (bar ? COVER_BAR_H : 0);
  // The cover is coverHeight tall below its inset; the bar turns solid when
  // what is left of it under the bar is gone.
  const solidAt =
    coverHeight() + Math.max(0, (coverInset ?? barTotal) - barTotal);
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const id = scrollY.addListener(({ value }) => {
      const next = value >= solidAt;
      setSolid((was) => (was === next ? was : next));
    });
    return () => scrollY.removeListener(id);
  }, [scrollY, solidAt]);
  const overPhoto = photo && !solid;
  const backdrop = scrollY.interpolate({
    inputRange: [solidAt - 24, solidAt],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  return (
    <View
      pointerEvents="box-none"
      style={[styles.bar, { height: barTotal }]}
      testID="cover-top-bar"
    >
      <StatusBarStyle style={overPhoto ? "light" : "auto"} />
      {/* Plain style on the animated view: className on an animated
          component is dropped on a cold start (CLAUDE.md). */}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: backdrop }]}
      >
        <View className="flex-1 border-b border-line bg-background" />
      </Animated.View>
      {bar ? (
        <View
          className="flex-row items-center gap-2 px-2"
          style={{ marginTop: insets.top, height: COVER_BAR_H }}
        >
          {bar(overPhoto ? "onMedia" : undefined)}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: "absolute", top: 0, left: 0, right: 0 },
});
