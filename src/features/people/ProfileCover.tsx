// The photo across the top of a profile (user 2026-12-18, 0861/0862): the
// one the person picked in Rediger profil, or a soft brand band until then
// («Pick it, plain until picked»). Profil, /people/[id], /people/me and
// Rediger profil's Forhåndsvis all draw it, so your own page shows what
// others see (0860). Pulling the page down past its top stretches the photo
// (iOS bounce; Android has no negative scroll), not with Reduser bevegelse.
import type { ImageProps } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { Animated, View } from "react-native";

import { LoadingImage, Pressable } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { media } from "@/theme";

/** Full-width height; about 2.4 : 1 on a 360 dp phone. */
export const COVER_HEIGHT = 150;

/** The cover's height below its inset: the same with or without a photo, on
 *  your Profil and on everyone's page (user 2026-12-19: «Make the background
 *  cover image the same size on the users profile as other users profile»;
 *  0885's shorter plain band is gone). */
export function coverHeight(): number {
  return COVER_HEIGHT;
}
/** Rediger profil's small preview. */

export function ProfileCover({
  source,
  scrollY,
  topLeft,
  bottomRight,
  topInset = 0,
  cornerInset,
  onPressBand,
  children,
}: {
  source?: ImageProps["source"];
  /** The page's scroll offset (native driver) for the pull-down stretch. */
  scrollY?: Animated.Value;
  /** A button over the cover's top left (Profil's Rediger profil, 0862). */
  topLeft?: ReactNode;
  /** Small buttons over the cover's bottom right (the person's other
   *  profiles, 0871). */
  bottomRight?: ReactNode;
  /** How far the cover reaches up behind the status bar and the page's bar
   *  (0873: «cover all the top section»); the photo grows by it and fades
   *  dark at its top so white over it reads. */
  topInset?: number;
  /** Where the corner buttons start, when the cover reaches up behind a bar
   *  row the page does not draw (Profil, 0887); default `topInset`. */
  cornerInset?: number;
  /** Your own empty band opens Rediger profil to pick a photo (0885). */
  onPressBand?: () => void;
  /** Buttons over the cover's top right (Profil's three icons, Rediger
   *  profil's camera). */
  children?: ReactNode;
}) {
  const reduced = useReducedMotion();
  const height = coverHeight() + topInset;
  const corner = { top: (cornerInset ?? topInset) + 8 };
  // Scaled about its centre by 1 − y/H and moved by y/2, the cover's top
  // stays at the screen's top while the page is pulled down (y < 0).
  const stretch =
    scrollY && !reduced
      ? {
          transform: [
            {
              translateY: scrollY.interpolate({
                inputRange: [-height, 0],
                outputRange: [-height / 2, 0],
                extrapolateRight: "clamp",
              }),
            },
            {
              scale: scrollY.interpolate({
                inputRange: [-height, 0],
                outputRange: [2, 1],
                extrapolateRight: "clamp",
              }),
            },
          ],
        }
      : undefined;
  return (
    <View
      testID={source ? "profile-cover-photo" : "profile-cover-band"}
      style={{ height }}
    >
      <Animated.View style={[{ height }, stretch]}>
        {source ? (
          <LoadingImage
            source={source}
            contentFit="cover"
            transition={150}
            accessible={false}
            style={{ height }}
          />
        ) : (
          <View className="bg-ember/10" style={{ height }} />
        )}
      </Animated.View>
      {!source && onPressBand ? (
        <Pressable
          testID="profile-cover-add"
          accessibilityRole="button"
          accessibilityLabel="Legg til bakgrunnsbilde"
          accessibilityHint="Åpner Rediger profil"
          onPress={onPressBand}
          feedback="none"
          className="absolute inset-0"
          contentClassName="flex-1"
        />
      ) : null}
      {source && topInset > 0 ? (
        <LinearGradient
          pointerEvents="none"
          colors={media.coverTopFade}
          locations={media.coverTopFadeAt}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            // Past the page's bar, which sits in the inset (0885).
            height: topInset + 32,
          }}
        />
      ) : null}
      {topLeft ? (
        <View className="absolute left-2" style={corner}>
          {topLeft}
        </View>
      ) : null}
      {children ? (
        <View className="absolute right-2 flex-row gap-2" style={corner}>
          {children}
        </View>
      ) : null}
      {bottomRight ? (
        <View className="absolute bottom-2 right-2 flex-row gap-2">
          {bottomRight}
        </View>
      ) : null}
    </View>
  );
}
