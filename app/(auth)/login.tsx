import { Link, router } from "expo-router";
import { useRef, useState } from "react";
import {
  ScrollView,
  useWindowDimensions,
  View,
  type TextInputInstance,
} from "react-native";

import {
  BACK_ICON,
  Button,
  IconButton,
  Input,
  KeyboardAvoider,
  Screen,
  StickyFooter,
  Text,
  TextLink,
} from "@/components/ui";
import { SocialAuthButtons } from "@/components/auth/SocialAuthButtons";
import { useKeyboardUp } from "@/hooks/useKeyboardUp";
import { LogoWordmark } from "@/components/Logo";
import { setForgotEmail } from "@/features/settings/forgotEmail";
import { restoreParkedAccount } from "@/lib/newAccount";
import { emailError } from "@/lib/emailShape";
import { setSignupEmail } from "@/lib/signupProgress";
import { startSession } from "@/lib/startSession";
import { leaveLogin, useBackToSignInSpot } from "@/lib/useBackToSignInSpot";

const END = { alignSelf: "flex-end" } as const;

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
  // The foot link gives way while typing, so «Logg inn» shows above the
  // keyboard (phone walk 2026-12-24: the footer covered it).
  const keyboardUp = useKeyboardUp();
  // Opened from a guest's sign-in prompt: back returns to that spot (0582);
  // during sign-up, to Lag kontoen din.
  useBackToSignInSpot({ toAccountMidSignup: true });
  // Back where sign-in was asked for, else the map (founder 2026-11-19 Q1).
  const signIn = startSession;
  // Return on the e-mail goes to the password, return there signs in (HIG
  // review CREATE-01, 0838).
  const passwordRef = useRef<TextInputInstance>(null);
  // The same address check as Lag kontoen din (review 2026-12-19 #6).
  const emailErr = tried ? emailError(email, true) || undefined : undefined;
  const passwordError =
    tried && !password ? "Skriv inn passordet ditt." : undefined;
  const submit = () => {
    if (emailError(email, true) || !password) {
      setTried(true);
      return;
    }
    // The e-mail of an account made earlier this session brings that account
    // back (R1, phone review 2026-12-15); any other e-mail opens the demo
    // person, as before. Its address stays for Kontoinformasjon and the next
    // Logg ut.
    if (restoreParkedAccount(email)) setSignupEmail(email.trim());
    signIn();
  };
  return (
    <Screen edges={["top"]}>
      {/* Edge-to-edge Android does not resize for the keyboard: pad instead,
          so the button under the fields can be scrolled to. */}
      <KeyboardAvoider>
        <ScrollView
          contentContainerClassName={
            short
              ? "gap-4 px-gutter pb-gutter pt-1"
              : "gap-6 px-gutter pb-gutter pt-2"
          }
          // The first tap on a button lands while the keyboard is open.
          keyboardShouldPersistTaps="handled"
        >
          {/* A visible way out on every entry: iOS has no system back
              (HIG review NAV-01, 0834). */}
          <View className="flex-row items-center">
            <View className="w-11">
              <IconButton
                icon={BACK_ICON}
                label="Tilbake"
                onPress={leaveLogin}
              />
            </View>
            <View className="flex-1 items-center">
              {/* The wordmark alone on the sign-in pages (user
                  2026-12-24). */}
              <LogoWordmark height={short ? 20 : 22} />
            </View>
            <View className="w-11" />
          </View>
          {/* One title in the same size as Lag kontoen din's (display),
              then the fields, the button, and the other ways in. */}
          <View className="gap-2">
            <Text variant="display" accessibilityRole="header">
              Velkommen tilbake
            </Text>
            <Text variant="body" tone="muted">
              Godt å se deg igjen.
            </Text>
          </View>
          <View className="gap-4">
            <Input
              label="E-postadresse"
              placeholder="navn@epost.no"
              type="email"
              // «username» pairs the address with the password below for
              // a password manager (controls review 2026-12-24, item 116).
              autoComplete="username"
              value={email}
              onChangeText={setEmail}
              error={emailErr}
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
            <Input
              label="Passord"
              type="password"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              error={passwordError}
              inputRef={passwordRef}
              returnKeyType="go"
              onSubmitEditing={submit}
            />
            {/* The typed address goes along, in memory (controls review
                2026-12-24, item 99). */}
            <TextLink
              style={END}
              onPress={() => {
                setForgotEmail(email);
                router.push("/forgot-password");
              }}
            >
              <Text variant="label" tone="ember">
                Glemt passord?
              </Text>
            </TextLink>
            {/* The brand's main button, as «Opprett konto» on Lag kontoen
                din (HIG review PHONE-18). */}
            <Button label="Logg inn" variant="ember" onPress={submit} />
          </View>
          {/* The same grid as Lag kontoen din: Apple and Google wide, the
              other two side by side. */}
          <SocialAuthButtons verb="Logg inn med" onContinue={signIn} grid />
        </ScrollView>
        {/* The way to the other page sits at the foot, as in most apps'
            sign-in (user 2026-12-24: layout and hierarchy). */}
        {keyboardUp ? null : (
          <StickyFooter safeBottom>
            <View className="flex-row flex-wrap items-center justify-center">
              <Text variant="label" weight="regular" tone="muted">
                Har du ikke konto?{" "}
              </Text>
              <Link href="/register" replace asChild>
                <TextLink>
                  <Text variant="label" tone="ember">
                    Registrer deg
                  </Text>
                </TextLink>
              </Link>
            </View>
          </StickyFooter>
        )}
      </KeyboardAvoider>
    </Screen>
  );
}
