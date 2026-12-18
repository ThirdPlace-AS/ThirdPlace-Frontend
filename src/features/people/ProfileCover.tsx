// The photo across the top of a profile (user 2026-12-18, 0861/0862): the
// one the person picked in Rediger profil, or a soft brand band until then
// («Pick it, plain until picked»). Profil, /people/[id], /people/me and
// Rediger profil's Forhåndsvis all draw it, so your own page shows what
// others see (0860). Pulling the page down past its top stretches the photo
// (iOS bounce; Android has no negative scroll), not with Reduser bevegelse.
import type { ImageProps } from "expo-image";
import type { ReactNode } from "react";
import { Animated, View } from "react-native";

import { LoadingImage } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/** Full-width height; about 2.4 : 1 on a 360 dp phone. */
export const COVER_HEIGHT = 150;
/** Rediger profil's small preview. */
const COMPACT_HEIGHT = 96;

export function ProfileCover({
  source,
  compact = false,
  scrollY,
  children,
}: {
  source?: ImageProps["source"];
  /** Rediger profil: a short rounded preview instead of the full band. */
  compact?: boolean;
  /** The page's scroll offset (native driver) for the pull-down stretch. */
  scrollY?: Animated.Value;
  /** Buttons over the cover's top right (Profil's three icons). */
  children?: ReactNode;
}) {
  const reduced = useReducedMotion();
  const height = compact ? COMPACT_HEIGHT : COVER_HEIGHT;
  // Scaled about its centre by 1 − y/H and moved by y/2, the cover's top
  // stays at the screen's top while the page is pulled down (y < 0).
  const stretch =
    scrollY && !reduced && !compact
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
      className={compact ? "overflow-hidden rounded-md" : undefined}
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
      {children ? (
        <View className="absolute right-2 top-2 flex-row gap-2">
          {children}
        </View>
      ) : null}
    </View>
  );
}
