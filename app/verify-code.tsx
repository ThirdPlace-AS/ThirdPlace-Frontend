import { router, useLocalSearchParams, type Href } from "expo-router";
import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";

import {
  BACK_ICON,
  Button,
  dismissKeyboard,
  Icon,
  KeyboardAvoider,
  LINK_SLOP,
  Screen,
  StickyFooter,
  Text,
} from "@/components/ui";
import { CodeInput } from "@/components/auth/CodeInput";
import { showToast } from "@/components/Toast";
import { setGuestMode } from "@/components/map/hooks/useGuestMode";
import { SceneView } from "@/features/onboarding/art/SceneView";
import { completeOnboarding } from "@/features/onboarding/receipt";
import { SignupBar } from "@/features/onboarding/SignupBar";
import { useKeyboardUp } from "@/hooks/useKeyboardUp";
import { goBackOr, resetTo } from "@/lib/navigation";
import { startSession } from "@/lib/startSession";
import {
  getSignupEmail,
  markAccountCreated,
  requestEmailFocus,
  useSignupProgress,
} from "@/lib/signupProgress";

const RESEND_SECONDS = 60;
const LEN = 6;
const MISSING = "Skriv inn alle 6 sifrene."; // [F]
// iOS opens the mail app's inbox with this link. Android needs an intent the
// app has no library for yet (spec F36 (5)), so the button is left out there.
const MAIL_URL = "message:";

const waitLine = (n: number) =>
  n === 1
    ? "Du kan sende ny kode om 1 sekund" // [F]
    : `Du kan sende ny kode om ${n} sekunder`;

// One-time-code screens (PDF p2). mode=email: «Sjekk innboksen» after
// register (spec §2.24 round 26); it completes the account, then onboarding
// (or, when onboarding came first, «Du er inne») follows. mode=identity:
// «Bekreft identiteten» after turning on 2FA, returns to settings.
// BLOCKED_CONTRACT_GAP: no code is sent; any 6 digits are accepted, and a
// wrong or expired code, no network or a wait cannot happen yet.
export default function VerifyCode() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const identity = mode === "identity";
  const { onboarded } = useSignupProgress();
  const sentTo = getSignupEmail();
  const kb = useKeyboardUp();
  const [code, setCode] = useState("");
  // A new key empties the boxes (the field keeps its own state).
  const [round, setRound] = useState(0);
  const [missing, setMissing] = useState(false);
  const [left, setLeft] = useState(RESEND_SECONDS);
  const [mail, setMail] = useState(false);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  useEffect(() => {
    if (identity || Platform.OS !== "ios") return;
    let live = true;
    Linking.canOpenURL(MAIL_URL)
      .then((ok) => live && setMail(ok))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [identity]);

  const confirm = () => {
    if (code.length < LEN) {
      // The button takes the tap and says what is missing (the Navn rule).
      setMissing(true);
      AccessibilityInfo.announceForAccessibility(MISSING);
      return;
    }
    // The code keyboard must not stay over the next screen (0645).
    dismissKeyboard();
    if (identity) return router.back();
    // The code completes the account: onboarding next, or (after it) the
    // session starts with a clean stack (session boundary).
    const nextHref = markAccountCreated();
    // After onboarding: the answers are written and «Du er inne» lists
    // them before the map (v69). Its button lands like startSession.
    if (nextHref === "/map" && completeOnboarding()) {
      setGuestMode(false);
      resetTo("/onboarding-done" as Href);
    } else if (nextHref === "/map") startSession();
    else router.replace(nextHref);
  };

  const resend = () => {
    if (left > 0) {
      AccessibilityInfo.announceForAccessibility(waitLine(left));
      return;
    }
    setCode("");
    setMissing(false);
    setRound((r) => r + 1);
    setLeft(RESEND_SECONDS);
    showToast({ title: "Ny kode er sendt", icon: "mail-outline" });
  };

  const changeAddress = () => {
    requestEmailFocus();
    goBackOr("/register" as Href);
  };

  const locked = left > 0;
  return (
    <Screen edges={["top"]}>
      <KeyboardAvoider>
        <View className="flex-row items-center px-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tilbake"
            onPress={() => goBackOr("/welcome")}
            hitSlop={8}
            className="h-11 w-11 items-center justify-center"
          >
            <Icon name={BACK_ICON} />
          </Pressable>
        </View>
        {!identity && onboarded ? (
          <View className="pb-2 pt-1">
            <SignupBar at="code" />
          </View>
        ) : null}
        <ScrollView
          className="flex-1"
          contentContainerClassName="gap-6 px-6 pb-6 pt-4"
          keyboardShouldPersistTaps="handled"
        >
          <View className="gap-2">
            <Text variant="display" accessibilityRole="header">
              {identity ? "Bekreft identiteten" : "Sjekk innboksen"}
            </Text>
            {identity ? (
              <Text variant="body" tone="muted">
                Skriv inn 6-sifret kode fra SMS eller appen din.
              </Text>
            ) : sentTo ? (
              <Text variant="body" tone="muted">
                Vi har sendt en 6-sifret kode til{" "}
                <Text variant="body" weight="semibold">
                  {sentTo}
                </Text>
                . Skriv den inn her.
                {/* [F] */}
              </Text>
            ) : (
              <Text variant="body" tone="muted">
                Vi har sendt en 6-sifret kode til e-posten din. Skriv den inn
                her.
              </Text>
            )}
            {!identity ? (
              <Pressable
                accessibilityRole="link"
                onPress={changeAddress}
                hitSlop={LINK_SLOP}
                className="min-h-11 justify-center self-start"
              >
                <Text
                  variant="label"
                  weight="semibold"
                  className="text-emberText underline"
                >
                  Endre e-postadresse
                  {/* [F] */}
                </Text>
              </Pressable>
            ) : null}
          </View>
          <View className="gap-2">
            <CodeInput
              key={round}
              value={code}
              onChange={(v) => {
                setCode(v);
                if (missing) setMissing(false);
              }}
              marked={missing ? "empty" : null}
            />
            {missing ? (
              <View
                className="flex-row items-start gap-2"
                accessibilityLiveRegion="polite"
              >
                <Icon name="alert-circle-outline" size="sm" tone="danger" />
                <Text variant="caption" tone="danger" className="flex-1">
                  {MISSING}
                </Text>
              </View>
            ) : null}
          </View>
          {mail ? (
            <Button
              label="Åpne e-post" // [F]
              icon="mail-outline"
              variant="outline"
              onPress={() => {
                void Linking.openURL(MAIL_URL).catch(() => undefined);
              }}
            />
          ) : null}
          <View className="items-center gap-1">
            <View className="flex-row flex-wrap items-center justify-center">
              <Text variant="caption" tone="muted">
                Fikk du ikke koden?{" "}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: locked }}
                accessibilityHint={locked ? waitLine(left) : undefined}
                onPress={resend}
                hitSlop={LINK_SLOP}
                className="min-h-11 justify-center"
              >
                <Text
                  variant="caption"
                  weight="semibold"
                  className={locked ? "text-muted" : "text-emberText"}
                >
                  Send på nytt
                </Text>
              </Pressable>
            </View>
            {locked ? (
              <Text variant="caption" tone="muted">
                {waitLine(left)}
              </Text>
            ) : null}
          </View>
          {!identity && !kb ? (
            <View className="items-center" accessible={false}>
              <SceneView
                name="envelope"
                on={{ pocket: true, letter: code.length > 0 }}
                style={{ width: 160, height: (160 * 140) / 220 }}
              />
            </View>
          ) : null}
          {identity ? (
            <View className="gap-1 rounded-md border border-line bg-surface p-3">
              <Text variant="label" weight="semibold">
                Mistet tilgang?
              </Text>
              <Text variant="caption" tone="muted">
                Bruk en av backupkodene du lagret da du skrudde på
                totrinnsbekreftelse.
              </Text>
            </View>
          ) : null}
        </ScrollView>
        <StickyFooter safeBottom>
          <Button
            label="Bekreft"
            variant={code.length < LEN ? "secondary" : "ink"}
            onPress={confirm}
          />
        </StickyFooter>
      </KeyboardAvoider>
    </Screen>
  );
}
