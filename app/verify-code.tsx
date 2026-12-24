import {
  Redirect,
  router,
  useLocalSearchParams,
  useNavigation,
  type Href,
} from "expo-router";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, ScrollView, View } from "react-native";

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
  Pressable,
} from "@/components/ui";
import { CodeInput } from "@/components/auth/CodeInput";
import { showToast } from "@/components/Toast";
import { confirmToast } from "@/copy/confirm";
import { isGuestMode, setGuestMode } from "@/components/map/hooks/useGuestMode";
import { completeOnboarding } from "@/features/onboarding/receipt";
import { SignupBar } from "@/features/onboarding/SignupBar";
import { goBackOr, resetTo } from "@/lib/navigation";
import { canOpenMail, openMail } from "@/lib/openMail";
import { startSession } from "@/lib/startSession";
import {
  getSignupEmail,
  isCodePending,
  markAccountCreated,
  requestEmailFocus,
  useSignupProgress,
} from "@/lib/signupProgress";
import { useAccountContact } from "@/lib/accountContact";
import { enableTwoFactor, twoFactorMethodOf } from "@/lib/twoFactor";
import { maskPhone } from "@/features/settings/maskPhone";
import { useThemeColors } from "@/theme";

const RESEND_SECONDS = 60;
const LEN = 6;
const MISSING = "Skriv inn alle 6 sifrene."; // [F]

const waitLine = (n: number) =>
  n === 1
    ? "Du kan sende en ny kode om 1 sekund." // [F]
    : `Du kan sende en ny kode om ${n} sekunder.`; // [F]

// One-time-code screens (PDF p2). mode=email: «Sjekk innboksen» after
// register (spec §2.24 round 26); it completes the account, then onboarding
// (or, when onboarding came first, «Du er inne») follows. mode=identity:
// «Bekreft identiteten» after turning on 2FA, returns to settings.
// BLOCKED_CONTRACT_GAP: no code is sent; any 6 digits are accepted, and a
// wrong or expired code, no network or a wait cannot happen yet.
//
// The page only opens with something to confirm (whole-app review
// 2026-12-19, onboarding/auth #7): identity needs a signed-in account (a
// guest cannot turn on 2FA), and the e-mail code needs a sign-up that sent
// one (`isCodePending`), so a bare deep link neither creates an account nor
// resets a signed-in session. Decided once, when the page opens: confirming
// changes both flags on the way out.
export default function VerifyCodeRoute() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const [allowed] = useState(() =>
    mode === "identity" ? !isGuestMode() : isCodePending(),
  );
  const [away] = useState<Href>(() => (isGuestMode() ? "/welcome" : "/map"));
  if (!allowed) return <Redirect href={away} />;
  return <VerifyCode />;
}

function VerifyCode() {
  const { mode, method } = useLocalSearchParams<{
    mode?: string;
    method?: string;
  }>();
  const identity = mode === "identity";
  // Totrinnsbekreftelse by app: the code comes from the authenticator, so
  // nothing is sent and there is nothing to wait for or send again (controls
  // review 2026-12-24, item 6). By SMS: the code went to the account's number.
  const byApp = identity && twoFactorMethodOf(method) === "app";
  const smsTo = maskPhone(useAccountContact().phone);
  const navigation = useNavigation();
  const c = useThemeColors();
  const { onboarded } = useSignupProgress();
  const sentTo = getSignupEmail();
  const [code, setCode] = useState("");
  // A new key empties the boxes (the field keeps its own state).
  const [round, setRound] = useState(0);
  const [missing, setMissing] = useState(false);
  const [left, setLeft] = useState(RESEND_SECONDS);
  const [mail, setMail] = useState(false);
  // The sixth digit confirms once per set of boxes (walk 2026-12-12 S2);
  // «Bekreft» stays for a paste, a retry or an edited code.
  const autoSent = useRef(false);

  useEffect(() => {
    if (byApp || left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [byApp, left]);

  useEffect(() => {
    if (identity) return;
    let live = true;
    void canOpenMail().then((ok) => live && setMail(ok));
    return () => {
      live = false;
    };
  }, [identity]);

  const confirm = (typed: string = code) => {
    if (typed.length < LEN) {
      // The button takes the tap and says what is missing (the Navn rule).
      setMissing(true);
      AccessibilityInfo.announceForAccessibility(MISSING);
      return;
    }
    // The code keyboard must not stay over the next screen (0645).
    dismissKeyboard();
    if (identity) {
      // Totrinnsbekreftelse is on once this code is confirmed, not before
      // (HIG review ACCOUNT-23, 0847).
      const picked = twoFactorMethodOf(method);
      if (picked) enableTwoFactor(picked);
      router.back();
      if (picked) showToast(confirmToast.twoFactorOn);
      return;
    }
    // The code completes the account: onboarding next, or (after it) the
    // session starts with a clean stack (session boundary).
    const nextHref = markAccountCreated();
    // After onboarding: the answers are written and «Du er inne» lists
    // them before the map (v69). Its button lands like startSession.
    if (nextHref === "/map" && completeOnboarding()) {
      setGuestMode(false);
      // One reset of the root stack, not dismissAll then replace: between
      // the two, one frame showed this page unpadded over «Du er inne»
      // (parity audit 2026-12-13 M4). The same session boundary: nothing
      // to go back to. React Navigation 8 (SDK 58) refuses a partial reset
      // with only a warning, so the state starts from the stack's own (its
      // key, routeNames and seq) and swaps the routes (0980).
      const state = navigation.getState();
      if (state) {
        navigation.reset({
          ...state,
          index: 0,
          routes: [
            { key: `onboarding-done-${Date.now()}`, name: "onboarding-done" },
          ],
        } as never);
      } else resetTo("/onboarding-done" as Href);
    } else if (nextHref === "/map") startSession();
    // The questions start a fresh stack: back from their first page must
    // not return to the filled-in Lag kontoen din (review #8).
    else resetTo(nextHref);
  };

  const resend = () => {
    setCode("");
    setMissing(false);
    autoSent.current = false;
    setRound((r) => r + 1);
    setLeft(RESEND_SECONDS);
    showToast({
      title: "Ny kode er sendt",
      icon: identity ? "chatbubble-outline" : "mail-outline",
    });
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
            className="h-target w-target items-center justify-center"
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
          // The gutter, so the text lines up with the button in the footer
          // (layout review 2026-12-24).
          contentContainerClassName="gap-6 px-gutter pb-6 pt-4"
          keyboardShouldPersistTaps="handled"
        >
          <View className="gap-2">
            <Text variant="display" accessibilityRole="header">
              {identity ? "Bekreft identiteten" : "Sjekk innboksen"}
            </Text>
            {byApp ? (
              <Text variant="body" tone="muted">
                Skriv inn koden fra autentiseringsappen.
                {/* [F] */}
              </Text>
            ) : identity && smsTo ? (
              <View>
                <Text variant="body" tone="muted">
                  Skriv inn den 6-sifrede koden vi sendte på SMS til
                  {/* [F] */}
                </Text>
                <Text variant="body" weight="semibold" numberOfLines={1}>
                  {smsTo}
                </Text>
              </View>
            ) : identity ? (
              <Text variant="body" tone="muted">
                Skriv inn den 6-sifrede koden vi sendte på SMS.
                {/* [F] */}
              </Text>
            ) : sentTo ? (
              // The address on a line of its own, never broken inside
              // (walk 2026-12-12 S3); a very long one is cut in the middle.
              <View>
                <Text variant="body" tone="muted">
                  Skriv inn den 6-sifrede koden vi sendte til
                  {/* [F] */}
                </Text>
                <Text
                  variant="body"
                  weight="semibold"
                  numberOfLines={1}
                  ellipsizeMode="middle"
                >
                  {sentTo}
                </Text>
              </View>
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
                className="min-h-target justify-center self-start"
              >
                <Text variant="label" tone="ember" className="underline">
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
                if (v.length === LEN && !autoSent.current) {
                  autoSent.current = true;
                  confirm(v);
                }
              }}
              marked={missing ? "empty" : null}
            />
            {missing ? (
              <View
                className="flex-row items-start gap-2"
                accessibilityLiveRegion="polite"
              >
                {/* The error text's red (salmon in dark), as the onboarding
                    footer's line (parity audit 2026-12-13 M7). */}
                <Icon
                  name="alert-circle-outline"
                  size="sm"
                  color={c.dangerText}
                />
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
              rounded="full"
              onPress={() => {
                // Where no mail app answers, the button goes.
                void openMail().then((ok) => {
                  if (!ok) setMail(false);
                });
              }}
            />
          ) : null}
          {/* One line that switches (walk 2026-12-12 S4): the wait while
              locked, then the «Send på nytt» link. None for an
              authenticator app's code. */}
          {byApp ? null : locked ? (
            <View
              className="min-h-target items-center justify-center"
              accessibilityLiveRegion="none"
            >
              <Text variant="caption" tone="muted">
                {waitLine(left)}
              </Text>
            </View>
          ) : (
            <View className="flex-row flex-wrap items-center justify-center">
              <Text variant="caption" tone="muted">
                Fikk du ikke koden?{" "}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={resend}
                hitSlop={LINK_SLOP}
                className="min-h-target justify-center"
              >
                <Text variant="caption" weight="semibold" tone="ember">
                  Send på nytt
                </Text>
              </Pressable>
            </View>
          )}
          {/* No «Mistet tilgang? Bruk en av backupkodene …» box: this page
              only turns totrinnsbekreftelse on (0847), so no backup codes
              exist yet (emulator check of the Medium pass, 0851). */}
        </ScrollView>
        <StickyFooter safeBottom surface border={false}>
          <Button
            label="Bekreft"
            // The disabled look (muted label) while digits are missing; the
            // press still says which (parity audit 2026-12-13 M8).
            variant="ink"
            softDisabled={code.length < LEN}
            onPress={() => confirm()}
          />
        </StickyFooter>
      </KeyboardAvoider>
    </Screen>
  );
}
