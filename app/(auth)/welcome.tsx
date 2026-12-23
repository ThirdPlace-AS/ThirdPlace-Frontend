import { Image } from "expo-image";
import { Link, router } from "expo-router";
import { useEffect, useState } from "react";
import { Dimensions, useWindowDimensions, View } from "react-native";
import Animated, { Keyframe } from "react-native-reanimated";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { StatusBarStyle } from "@/components/ui/StatusBarStyle";
import { LogoLockup } from "@/components/Logo";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { imagePreview } from "@/fixtures/images";
import { resetTo } from "@/lib/navigation";
import { forgetSignInReturn } from "@/lib/signInReturn";
import { endSplashHandoff } from "@/lib/splashHandoff";
import { dropDraft } from "@/features/onboarding/draft";
import {
  forgetWelcomePhoto,
  WELCOME_PHOTO_SOURCE,
  welcomePhoto,
} from "@/lib/welcomePhoto";
import { Button, Text, TextLink } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { media } from "@/theme";

const CENTRE = { alignSelf: "center" } as const;

// Welcome (PDF p1): a full-bleed café photo with the ThirdPlace mark, and a
// bottom sheet — «Møt folk» with «på kafé → i parken → på tur» cycling once
// (prototype Gate 1 B, round 30 R-25 [F]), the pitch, "Kom i gang" (→ register),
// "Fortsett som gjest" and "Allerede medlem? Logg inn". The photo is bundled
// sample art (no media contract).
export default function Welcome() {
  const { setGuest } = useGuestMode();
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();
  // Up: the splash's fade is done with (src/lib/splashHandoff.ts). Gone: the
  // decoded photo is not needed any more (src/lib/welcomePhoto.ts).
  useEffect(() => {
    endSplashHandoff();
    // A1: Welcome drops an onboarding left halfway; «Kom i gang» starts over.
    void dropDraft();
    return forgetWelcomePhoto;
  }, []);
  return (
    <View className="flex-1" style={{ backgroundColor: media.base }}>
      <StatusBarStyle style="light" />
      <Image
        // A portrait photo: the landscape venue shot was stretched ~3× to
        // fill the screen and looked soft. Decoded ahead while the app
        // starts (src/lib/welcomePhoto.ts, 0648, 0649).
        source={welcomePhoto()}
        placeholder={imagePreview(WELCOME_PHOTO_SOURCE)}
        placeholderContentFit="cover"
        contentFit="cover"
        style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
        accessibilityIgnoresInvertColors
      />
      <SafeAreaView className="flex-1 justify-between" edges={["top"]}>
        <View className="items-center pt-4">
          {/* The logo's pink i-dot must never match what is under it (user
              2026-12-03, 0650): on this photo's dark top it measures at
              least 5.3:1 at 360–430 dp wide. Check again if the photo
              changes. */}
          <LogoLockup height={22} surface="photo" />
        </View>

        {/* The sheet sits flush on the bottom edge with xl top corners
            (prototype .card; audit 0680). */}
        <View
          className="items-stretch gap-2 rounded-t-xl bg-background px-6 pt-6"
          // Under the inset, or under a nav bar the inset misses: a Huawei
          // phone (VOG-L29, Android 10) reports 0 while its nav bar covers the
          // window's bottom, and «Logg inn» lost 1 dp of its 44 under it (walk
          // 2026-12-12). A fixed 32 dp floor for that left 71 dp empty under
          // «Logg inn» once the phone hid the bar (gesture navigation, walk
          // 2026-12-23), so the floor is the bar itself: Android leaves a
          // visible nav bar out of the window's size, never out of the screen's.
          style={{
            paddingBottom: Math.max(insets.bottom, navBarGap(win.height)) + 16,
          }}
        >
          <Headline />
          <Text variant="body" tone="muted" className="mb-3 text-center">
            Finn ditt neste stamsted i nabolaget.
          </Text>
          <Button
            label="Kom i gang"
            variant="ember"
            // Founder 2026-11-06: straight to onboarding; the account and
            // its verification come at the end (src/lib/signupProgress.ts).
            onPress={() => router.push("/onboarding")}
          />
          {/* Guest is the secondary path (founder 2026-11-29, D6): a text
              link, not a second button. */}
          <TextLink
            // Its own 44 pt box (HIG review PHONE-19), centred.
            style={CENTRE}
            onPress={() => {
              setGuest(true);
              forgetSignInReturn();
              resetTo("/map");
            }}
          >
            <Text variant="label" weight="semibold">
              Fortsett som gjest
            </Text>
          </TextLink>
          <View className="flex-row flex-wrap items-center justify-center">
            <Text variant="caption" tone="muted">
              Allerede medlem?{" "}
            </Text>
            <Link href="/login" asChild>
              {/* TextLink: a 44 pt tall target of its own, not only the
                  slop (walk 2026-12-12 S7, emulator check 0743). */}
              <TextLink>
                <Text variant="caption" weight="semibold" tone="ember">
                  Logg inn
                </Text>
              </TextLink>
            </Link>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

/** How much of the screen's bottom a nav bar takes that the window leaves
 *  out (0 with gesture navigation, on iOS, and where the window is the whole
 *  screen). */
function navBarGap(windowHeight: number): number {
  return Math.max(
    0,
    Math.round(Dimensions.get("screen").height - windowHeight),
  );
}

// The line under «Møt folk» (prototype WORDS): three swaps at 1.5, 2.7 and
// 3.9 s, ending where it began, on the word the photo shows (under 5 s, WCAG
// 2.2.2). Reduce motion keeps «på kafé». A screen reader hears all three.
const WORDS = ["på kafé", "i parken", "på tur", "på kafé"] as const; // [F]
const SWAPS = [1500, 2700, 3900];
const wordIn = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: 10 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }] },
}).duration(260);
const wordOut = new Keyframe({
  0: { opacity: 1, transform: [{ translateY: 0 }] },
  100: { opacity: 0, transform: [{ translateY: -10 }] },
}).duration(200);

function Headline() {
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const ts = SWAPS.map((ms, k) => setTimeout(() => setI(k + 1), ms));
    return () => ts.forEach(clearTimeout);
  }, [reduced]);
  const at = reduced ? 0 : i;
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel="Møt folk på kafé, i parken og på tur" // [F]
    >
      <Text variant="display" weight="bold" className="text-center">
        Møt folk
      </Text>
      <View>
        {/* Holds the line's height; the words sit over it. */}
        <Text
          variant="display"
          weight="bold"
          className="text-center opacity-0"
          importantForAccessibility="no"
        >
          {WORDS[0]}
        </Text>
        <Animated.View
          key={at}
          entering={at === 0 ? undefined : wordIn}
          exiting={wordOut}
          style={{ position: "absolute", left: 0, right: 0, top: 0 }}
        >
          <Text
            variant="display"
            weight="bold"
            tone="ember"
            className="text-center"
          >
            {WORDS[at]}
          </Text>
        </Animated.View>
      </View>
    </View>
  );
}
