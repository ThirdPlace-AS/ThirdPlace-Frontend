// The top of a profile whose cover photo runs up to the screen's edge (user
// 2026-12-18, 0873: «the profile background cover image should cover all the
// top section»), as X, Strava and LinkedIn draw a profile: the status bar and
// the page's own bar (← · @handle · ••• on someone's page) sit over the photo
// in white, and once the cover has scrolled away a solid bar fades in under
// them and they turn ink. Profil has no bar row, only the status bar's
// backdrop. A soft dark fade under the bar (fixed, not on the cover) keeps
// the white readable on a light photo until the solid bar takes over.
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState, type ReactNode } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { StatusBarStyle } from "@/components/ui";
import { media } from "@/theme";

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
}: {
  /** The page's scroll offset (the same value the cover stretches by). */
  scrollY: Animated.Value;
  /** A photo (white over it) or the plain band (ink, as any page). */
  photo: boolean;
  /** The bar row's content, given the tone to draw it in. */
  bar?: (tone: CoverBarTone) => ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const barTotal = insets.top + (bar ? COVER_BAR_H : 0);
  // The cover is coverHeight tall below its inset; the bar turns solid when
  // what is left of it under the bar is gone.
  const solidAt = coverHeight();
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
  // The dark fade under the white bar stays put while the cover scrolls
  // (design audit 2026-12-25: drawn on the cover, it scrolled away with it
  // and the white ←, handle and ⋯ vanished on a light photo); it gives way
  // as the solid bar comes in.
  const fade = scrollY.interpolate({
    inputRange: [solidAt - 24, solidAt],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });
  return (
    <>
      {photo ? (
        <Animated.View
          pointerEvents="none"
          testID="cover-top-fade"
          style={[
            styles.bar,
            // Past the page's bar, then clear (0885).
            { height: barTotal + 32, opacity: fade },
          ]}
        >
          <LinearGradient
            colors={media.coverTopFade}
            locations={media.coverTopFadeAt}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : null}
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
    </>
  );
}

const styles = StyleSheet.create({
  bar: { position: "absolute", top: 0, left: 0, right: 0 },
});
