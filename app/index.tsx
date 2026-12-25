import { router, useRootNavigationState } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { StatusBarStyle } from "@/components/ui/StatusBarStyle";
import { LogoMark, LogoWordmark } from "@/components/Logo";
import { hasSession } from "@/components/map/hooks/useGuestMode";
import { useThemeColors } from "@/theme";
import { Text } from "@/components/ui";
import { showToast } from "@/components/Toast";
import { resumeDraft, useOnbDraft } from "@/features/onboarding/draft";
import { markOnboarded, setSignupEmail } from "@/lib/signupProgress";
import { startSplashHandoff } from "@/lib/splashHandoff";
import { preloadWelcomePhoto, WELCOME_PHOTO_WAIT_MS } from "@/lib/welcomePhoto";

// Splash (PDF p1): a pink screen with the arch mark, the wordmark and "Finn
// folk og steder i byen din" (founder copy, 2026-11-06), then on to Welcome.
// The pink is emberStrong, the token for pink fills that carry text (ember
// #FF385C is for text-less fills only; 0466), and the logo and tagline are
// white (the logo's "ember" surface: its i-dot turns white on pink, 0650).
// There is no stored session (no backend; the root layout already waits for
// the fonts). It hands over once the root navigator is ready (navigating
// earlier throws), to the map when a sign-in earlier in this run is still
// live (hasSession: Back closed the app and Android reopened it in the same
// process), else to Welcome once its photo is decoded, at most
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
  // A1: an onboarding left halfway reopens where it was left, with a line
  // that says so; with no draft the splash goes on to Welcome.
  const [resume, setResume] = useState<"onb" | "reg" | null | undefined>();
  useEffect(() => {
    let live = true;
    void resumeDraft()
      .catch(() => null)
      .then((r) => live && setResume(r));
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (!navKey || !photoReady || resume === undefined) return;
    const frame = requestAnimationFrame(() => {
      if (resume === null && hasSession()) {
        router.replace("/map");
        return;
      }
      if (resume === null) {
        startSplashHandoff();
        router.replace("/welcome");
        return;
      }
      if (resume === "reg") {
        // The questions were done: the account page, its e-mail as typed.
        markOnboarded();
        const typed = useOnbDraft.getState().email;
        if (typed) setSignupEmail(typed);
        router.replace("/register");
      } else router.replace("/onboarding");
      showToast({ title: "Du fortsetter der du slapp." }); // [F] (prototype A1)
    });
    return () => cancelAnimationFrame(frame);
  }, [navKey, photoReady, resume]);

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
