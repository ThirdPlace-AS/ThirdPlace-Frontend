import { Link } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, useWindowDimensions, View } from "react-native";

import {
  Button,
  Input,
  KeyboardAvoider,
  LINK_SLOP,
  Screen,
  Text,
} from "@/components/ui";
import { SocialAuthButtons } from "@/components/auth/SocialAuthButtons";
import { Logo } from "@/components/Logo";
import { ScreenHeader } from "@/components/ScreenHeader";
import { startSession } from "@/lib/startSession";
import { useBackToSignInSpot } from "@/lib/useBackToSignInSpot";

// Sign-in. BLOCKED_CONTRACT_GAP: no auth backend; signing in leaves guest mode.
export default function Login() {
  // Typed values stay on the device; nothing is checked or sent.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Short phones (< 700 dp): tighter rhythm and a smaller mark, so "Logg
  // inn" clears the fold without changing the PDF order (social first).
  const short = useWindowDimensions().height < 700;
  // Opened from a guest's sign-in prompt: back returns to that spot (0582).
  useBackToSignInSpot();
  // Back where sign-in was asked for, else the map (founder 2026-11-19 Q1).
  const signIn = startSession;
  return (
    <Screen>
      {/* Edge-to-edge Android does not resize for the keyboard: pad instead,
          so the button under the fields can be scrolled to. */}
      <KeyboardAvoider>
        <ScrollView
          contentContainerClassName={
            short ? "gap-4 px-gutter pb-gutter pt-1" : "gap-6 p-gutter"
          }
          // The first tap on a button lands while the keyboard is open.
          keyboardShouldPersistTaps="handled"
        >
          <View className="items-center">
            <Logo size={short ? 36 : 48} />
          </View>
          <ScreenHeader
            title="Velkommen tilbake"
            subtitle="Godt å se deg igjen."
          />
          <View className="gap-4">
            <Input
              label="E-postadresse"
              placeholder="navn@epost.no"
              type="email"
              value={email}
              onChangeText={setEmail}
            />
            <Input
              label="Passord"
              type="password"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
            <Link href="/forgot-password" asChild>
              <Pressable
                accessibilityRole="link"
                hitSlop={LINK_SLOP}
                className="self-end"
              >
                <Text variant="label" weight="semibold" tone="ember">
                  Glemt passord?
                </Text>
              </Pressable>
            </Link>
            <SocialAuthButtons verb="Logg inn med" onContinue={signIn} />
            <Button label="Logg inn" variant="ink" onPress={signIn} />
          </View>
          <View className="flex-row flex-wrap items-center justify-center">
            <Text variant="caption" tone="muted">
              Har du ikke konto?{" "}
            </Text>
            <Link href="/register" asChild>
              <Pressable accessibilityRole="link" hitSlop={LINK_SLOP}>
                <Text variant="caption" weight="semibold" tone="ember">
                  Registrer deg
                </Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoider>
    </Screen>
  );
}
