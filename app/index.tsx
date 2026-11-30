import { router, useRootNavigationState } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { StatusBarStyle } from "@/components/ui/StatusBarStyle";
import { LogoMark } from "@/components/Logo";
import { useThemeColors } from "@/theme";
import { Text } from "@/components/ui";
import { startSplashHandoff } from "@/lib/splashHandoff";
import { preloadWelcomePhoto, WELCOME_PHOTO_WAIT_MS } from "@/lib/welcomePhoto";

// Splash (PDF p1): a pink screen with the mark, "ThirdPlace" and "Finn folk og
// steder i byen din" (founder copy, 2026-11-06), then on to Welcome. The pink
// is emberStrong, the token for pink fills that carry text (ember #FF385C is
// for text-less fills only; 0466), and the tagline keeps full white. There is
// no session check (no backend; the root layout already waits for the fonts):
// it hands over once the root navigator is ready (navigating earlier throws)
// and Welcome's photo is decoded, at most WELCOME_PHOTO_WAIT_MS (0648), so
// Welcome never shows its dark backdrop before the photo.
//
// The native splash (app.json, assets/splash-icon.png from
// scripts/build-splash-icon.js) draws this same tile, 72 dp, at the window's
// centre, so the tile here sits at the exact centre too and the text hangs
// below it: when the native layer fades over this screen nothing moves
// (0648). On a cold start the native splash covers this screen until Welcome
// is up; when the app reopens in a live process (Back closed it on Android
// 12+) the native layer fades onto this screen, and Welcome fades in over it
// instead of cutting.
const TILE = 72;
export default function Splash() {
  const colors = useThemeColors();
  const navKey = useRootNavigationState()?.key;
  const [photoReady, setPhotoReady] = useState(false);
  useEffect(() => {
    // The root layout started the decode already; this joins it.
    let live = true;
    const done = () => live && setPhotoReady(true);
    const cap = setTimeout(done, WELCOME_PHOTO_WAIT_MS);
    void preloadWelcomePhoto().then(done);
    return () => {
      live = false;
      clearTimeout(cap);
    };
  }, []);
  useEffect(() => {
    if (!navKey || !photoReady) return;
    const frame = requestAnimationFrame(() => {
      startSplashHandoff();
      router.replace("/welcome");
    });
    return () => cancelAnimationFrame(frame);
  }, [navKey, photoReady]);

  return (
    <View className="flex-1" style={{ backgroundColor: colors.emberStrong }}>
      <StatusBarStyle style="light" />
      <View className="absolute inset-0 items-center justify-center">
        <View
          className="items-center justify-center rounded-md bg-white"
          style={{ width: TILE, height: TILE }}
        >
          <LogoMark size={56} variant="mark" />
        </View>
      </View>
      <View
        className="absolute left-0 right-0 items-center gap-3 px-6"
        style={{ top: "50%", marginTop: TILE / 2 + 12 }}
      >
        <Text variant="h1" tone="onMedia" style={{ letterSpacing: -0.4 }}>
          ThirdPlace
        </Text>
        <Text variant="label" weight="regular" tone="onMedia">
          Finn folk og steder i byen din
        </Text>
      </View>
    </View>
  );
}
