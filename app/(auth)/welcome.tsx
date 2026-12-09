import { Image } from "expo-image";
import { Link, router } from "expo-router";
import { useEffect } from "react";
import { Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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
import { Button, LINK_SLOP, Text } from "@/components/ui";
import { media } from "@/theme";

// Welcome (PDF p1): a full-bleed café photo with the ThirdPlace mark, and a
// bottom card — "Velkommen hjem", the pitch, "Kom i gang" (→ register),
// "Fortsett som gjest" and "Allerede medlem? Logg inn". The photo is bundled
// sample art (no media contract).
export default function Welcome() {
  const { setGuest } = useGuestMode();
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
      <SafeAreaView
        className="flex-1 justify-between"
        edges={["top", "bottom"]}
      >
        <View className="items-center pt-4">
          {/* The logo's pink i-dot must never match what is under it (user
              2026-12-03, 0650): on this photo's dark top it measures at
              least 5.3:1 at 360–430 dp wide. Check again if the photo
              changes. */}
          <LogoLockup height={28} surface="photo" />
        </View>

        <View className="mx-3 mb-2 gap-4 rounded-lg bg-background p-6">
          <View className="h-1 w-10 self-center rounded-full bg-line" />
          <Text variant="h1" className="text-center">
            Velkommen hjem
          </Text>
          <Text variant="body" tone="muted" className="text-center">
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
          <Pressable
            accessibilityRole="link"
            hitSlop={LINK_SLOP}
            className="self-center py-1"
            onPress={() => {
              setGuest(true);
              forgetSignInReturn();
              resetTo("/map");
            }}
          >
            <Text variant="label" weight="semibold">
              Fortsett som gjest
            </Text>
          </Pressable>
          <View className="flex-row flex-wrap items-center justify-center">
            <Text variant="caption" tone="muted">
              Allerede medlem?{" "}
            </Text>
            <Link href="/login" asChild>
              <Pressable accessibilityRole="link" hitSlop={LINK_SLOP}>
                <Text variant="caption" weight="semibold" tone="ember">
                  Logg inn
                </Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}
