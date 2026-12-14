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
import { LogoLockup } from "@/components/Logo";
import { ScreenHeader } from "@/components/ScreenHeader";
import { startSession } from "@/lib/startSession";
import { useBackToSignInSpot } from "@/lib/useBackToSignInSpot";

// Sign-in. BLOCKED_CONTRACT_GAP: no auth backend; signing in leaves guest mode.
export default function Login() {
  // Typed values stay on the device; nothing is checked or sent.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // An empty field says so under it once «Logg inn» is pressed (0641).
  const [tried, setTried] = useState(false);
  // Short phones (< 700 dp): tighter rhythm and a smaller mark, so "Logg
  // inn" clears the fold. «Logg inn» sits right under the fields, above
  // Google/Apple, as «Opprett konto» does on Lag kontoen din (0641).
  const short = useWindowDimensions().height < 700;
  // Opened from a guest's sign-in prompt: back returns to that spot (0582).
  useBackToSignInSpot();
  // Back where sign-in was asked for, else the map (founder 2026-11-19 Q1).
  const signIn = startSession;
  const emailError =
    tried && !email.trim() ? "Skriv inn e-postadressen din." : undefined;
  const passwordError =
    tried && !password ? "Skriv inn passordet ditt." : undefined;
  const submit = () => {
    if (!email.trim() || !password) {
      setTried(true);
      return;
    }
    signIn();
  };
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
            <LogoLockup height={short ? 24 : 28} />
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
              error={emailError}
            />
            <Input
              label="Passord"
              type="password"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              error={passwordError}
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
            <Button label="Logg inn" variant="ink" onPress={submit} />
            <SocialAuthButtons verb="Logg inn med" onContinue={signIn} />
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
