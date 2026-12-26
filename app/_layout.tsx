import "../global.css";

import { Ionicons } from "@expo/vector-icons";
import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack, useGlobalSearchParams, usePathname } from "expo-router";
import { useEffect } from "react";
import { LogBox, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { PortalHost } from "@rn-primitives/portal";
import { ReducedMotionConfig, ReduceMotion } from "react-native-reanimated";
import {
  initialWindowMetrics,
  SafeAreaProvider,
} from "react-native-safe-area-context";

import { PersonPeekHost } from "@/features/people/PersonPeek";
import { OfflineBanner } from "@/components/OfflineBanner";
import { ToastHost } from "@/components/Toast";
import { KeyboardRoot } from "@/components/ui/KeyboardAvoider";
import { PIN_GLYPH_FONT } from "@/components/ui/PinGlyph";
import { RootPortalHost } from "@/components/ui/RootPortal";
import { queryClient } from "@/services/api/queryClient";
import { useThemeColors } from "@/theme";
import { fontAssets } from "@/theme/fonts";
import { ThemeRoot } from "@/theme/ThemeRoot";
import { useA11yPrefs } from "@/lib/a11yPrefs";
import { setCurrentRoute } from "@/lib/signInReturn";
import { isSplashHandoff } from "@/lib/splashHandoff";
import { preloadWelcomePhoto, welcomePhotoRoute } from "@/lib/welcomePhoto";
import { media } from "@/theme/media";
import {
  hydrateDeviceSettings,
  useDeviceSettingsReady,
} from "@/lib/deviceSettings";

// A crash anywhere below shows the p26 "Noe gikk galt" screen with "Prøv
// igjen" instead of a blank or red screen (Phase 15).
export { CrashScreen as ErrorBoundary } from "@/features/system/CrashScreen";

// Welcome's photo decodes while the fonts below load, so the splash rarely
// waits for it (src/lib/welcomePhoto.ts, 0649).
void preloadWelcomePhoto();

export default function RootLayout() {
  // Preload the Ionicons glyph font before first paint. Without this the icon
  // font loads lazily on web and every icon renders blank (tofu) for a frame —
  // most visible on the full-screen swipe card. Gate the app on it so no screen
  // flashes empty glyphs; the holder uses the theme background to avoid a flash.
  // If the font fails, still render — a blank-forever screen is worse than
  // briefly missing glyphs.
  // Device settings (map type and style, Tilgjengelighet, Utseende) load from
  // the phone behind the same gate, so the first screen already uses them
  // (Phase 15) and a dark choice never flashes light.
  const settingsReady = useDeviceSettingsReady();
  useEffect(() => {
    void hydrateDeviceSettings();
  }, []);
  const [fontsLoaded, fontError] = useFonts({
    ...Ionicons.font,
    // Map pin glyphs (Material Community Icons, Phase 19): loaded before the
    // map mounts, so a pin image is never copied with a blank glyph.
    ...PIN_GLYPH_FONT,
    // Brand typeface (src/theme/fonts.ts) — same gate, so text never
    // flashes in the fallback font.
    ...fontAssets,
  });

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* Seed the insets from the native window so the first frame of a
          deep-linked stack screen never lays its header out with a 0 top
          inset (fresh-eyes review H1). */}
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <QueryClientProvider client={queryClient}>
          {/* Keyboard frames for KeyboardAvoider (react-native-keyboard-controller). */}
          <KeyboardRoot>
            <ThemeRoot>
              {(fontsLoaded || fontError) && settingsReady ? (
                <RootStack />
              ) : (
                <View className="flex-1 bg-background" />
              )}
              <RootPortalHost />
              {/* React Native Reusables' portal (popovers, menus, tooltips from
                src/components/ui/base); above the app, under toasts. */}
              <PortalHost />
              {/* Hold on a person to peek at their profile (2026-12-19). */}
              <PersonPeekHost />
              {/* Under toasts: a toast may cover it for its few seconds. */}
              <OfflineBanner />
              <ToastHost />
              <MotionPreference />
              <RouteTracker />
            </ThemeRoot>
          </KeyboardRoot>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

// "Reduser bevegelse" (Tilgjengelighet, Phase 15) turns Reanimated's own
// animations off app-wide, as the phone's setting does; useReducedMotion
// covers the rest. Reanimated logs the override in development.
LogBox.ignoreLogs(["Reduced motion setting is overwritten"]);
function MotionPreference() {
  const { reduceMotion } = useA11yPrefs();
  return reduceMotion ? (
    <ReducedMotionConfig mode={ReduceMotion.Always} />
  ) : null;
}

// Records the screen in front, so a sign-in asked for there can return to
// it (founder 2026-11-19 Q1, src/lib/signInReturn.ts). Renders nothing.
function RouteTracker() {
  const pathname = usePathname();
  const params = useGlobalSearchParams();
  useEffect(() => {
    setCurrentRoute(pathname, params);
  }, [pathname, params]);
  useEffect(() => welcomePhotoRoute(pathname), [pathname]);
  return null;
}

function RootStack() {
  // Screen containers follow the active scheme (react-navigation defaults to white).
  const c = useThemeColors();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: c.background },
      }}
    >
      {/* Welcome fades in over the splash (app/index.tsx, 0648); every other
          way into (auth) keeps the stack's own animation. */}
      <Stack.Screen
        name="(auth)"
        options={() => (isSplashHandoff() ? { animation: "fade" } : {})}
      />
      {/* Søk opens from the map's search bar, which sits where the page's
          field is, so the field seems to stay put. It opens and closes in
          one frame, as Google Maps' search does (user 2026-11-29, 0607:
          "make the search instant as on Google maps"; 0590 faded it). A
          transparent modal keeps the map drawn under it, so the map is
          there at once when Søk closes. */}
      <Stack.Screen
        name="search"
        options={{ presentation: "transparentModal", animation: "none" }}
      />
      {/* «Du er inne» replaces the code page in one frame: its own token
          run is the motion. The stack's transition showed one frame of both
          pages unpadded and, in dark, a grey film for about four frames
          (parity audit 2026-12-13 M4). */}
      <Stack.Screen name="onboarding-done" options={{ animation: "none" }} />
      {/* The onboarding pages are steps inside one route, so the iOS edge
          swipe would leave the whole flow and drop the answers (HIG review
          NAV-03, 0834). Off here; the header ← and Android back step back
          one page (useStepBack). */}
      <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
      {/* Varsler slides in from the right and back out to it, the way back
          goes (0590). */}
      <Stack.Screen
        name="notifications"
        options={{ animation: "ios_from_right" }}
      />
      {/* Stories (user 2026-12-18) play on black and fade in, as Instagram
          opens them; the composer rises from the bottom like a camera. */}
      <Stack.Screen
        name="stories/[id]"
        options={{
          animation: "fade",
          contentStyle: { backgroundColor: media.black },
        }}
      />
      <Stack.Screen
        name="stories/new"
        options={{ animation: "slide_from_bottom" }}
      />
      {/* Account switcher link (PDF p27): a guest gets its lock here; signed in, it opens Profil's account sheet (0526). */}
      <Stack.Screen
        name="account-switch"
        options={{
          presentation: "transparentModal",
          animation: "fade",
          contentStyle: { backgroundColor: "transparent" },
        }}
      />
    </Stack>
  );
}
