import { router, useRootNavigationState } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { StatusBarStyle } from "@/components/ui/StatusBarStyle";
import { LogoMark, LogoWordmark } from "@/components/Logo";
import { useThemeColors } from "@/theme";
import { Text } from "@/components/ui";
import { startSplashHandoff } from "@/lib/splashHandoff";
import { preloadWelcomePhoto, WELCOME_PHOTO_WAIT_MS } from "@/lib/welcomePhoto";

// Splash (PDF p1): a pink screen with the arch mark, the wordmark and "Finn
// folk og steder i byen din" (founder copy, 2026-11-06), then on to Welcome.
// The pink is emberStrong, the token for pink fills that carry text (ember
// #FF385C is for text-less fills only; 0466), and the logo and tagline are
// white (the logo's "ember" surface: its i-dot turns white on pink, 0650).
// There is no session check (no backend; the root layout already waits for
// the fonts): it hands over once the root navigator is ready (navigating
// earlier throws) and Welcome's photo is decoded, at most
// WELCOME_PHOTO_WAIT_MS (0648), so Welcome never shows its dark backdrop
// before the photo.
//
// The native splash (app.json, assets/splash-icon.png from
// scripts/build-logo-assets.js) draws this same mark, 72 dp high, at the
// window's centre, so the mark here sits at the exact centre too and the
// wordmark and tagline hang below it: when the native layer fades over this
// screen nothing moves (0648, 0650). On a cold start the native splash covers
// this screen until Welcome is up; when the app reopens in a live process
// (Back closed it on Android 12+) the native layer fades onto this screen,
// and Welcome fades in over it instead of cutting.
const MARK = 72;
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
        <LogoMark height={MARK} surface="ember" />
      </View>
      <View
        className="absolute left-0 right-0 items-center gap-3 px-6"
        style={{ top: "50%", marginTop: MARK / 2 + 20 }}
      >
        <LogoWordmark height={26} surface="ember" />
        <Text variant="label" weight="regular" tone="onMedia">
          Finn folk og steder i byen din
        </Text>
      </View>
    </View>
  );
}
