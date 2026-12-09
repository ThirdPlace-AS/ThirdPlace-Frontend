import { router, useLocalSearchParams, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";

import {
  dismissKeyboard,
  pageBody,
  Screen,
  Text as UIText,
  Button,
} from "@/components/ui";
import { CodeInput } from "@/components/auth/CodeInput";
import { ScreenHeader } from "@/components/ScreenHeader";
import { showToast } from "@/components/Toast";
import { setGuestMode } from "@/components/map/hooks/useGuestMode";
import { completeOnboarding } from "@/features/onboarding/receipt";
import { resetTo } from "@/lib/navigation";
import { startSession } from "@/lib/startSession";
import { getSignupEmail, markAccountCreated } from "@/lib/signupProgress";

const RESEND_SECONDS = 60;

// One-time-code screens (PDF p2). mode=email: "Sjekk innboksen" after
// register; it completes the account, then onboarding (or, when onboarding
// came first, the session) follows. mode=identity: "Bekreft identiteten"
// after turning on 2FA, returns to settings. BLOCKED_CONTRACT_GAP: no code is
// sent; any 6 digits are accepted.
export default function VerifyCode() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  // The address from «Lag kontoen din», so a typo shows before the wait.
  const sentTo = getSignupEmail();
  const identity = mode === "identity";
  const [code, setCode] = useState("");
  const [left, setLeft] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const confirm = () => {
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

  return (
    <Screen>
      <ScrollView
        contentContainerClassName={pageBody.sections}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          title={identity ? "Bekreft identiteten" : "Sjekk innboksen"}
          subtitle={
            identity
              ? "Skriv inn 6-sifret kode fra SMS eller appen din."
              : sentTo
                ? `Vi har sendt en 6-sifret kode til ${sentTo}. Skriv den inn her.` // [F]
                : "Vi har sendt en 6-sifret kode til e-posten din. Skriv den inn her."
          }
          showBack
        />
        <CodeInput value={code} onChange={setCode} />
        <Button
          label="Bekreft"
          variant="ink"
          disabled={code.length < 6}
          onPress={confirm}
        />
        <View className="items-center gap-1">
          <UIText variant="caption" tone="muted">
            Fikk du ikke koden?{" "}
            <UIText
              variant="caption"
              weight="semibold"
              onPress={
                left <= 0
                  ? () => {
                      setLeft(RESEND_SECONDS);
                      showToast({
                        title: "Ny kode er sendt",
                        icon: "mail-outline",
                      });
                    }
                  : undefined
              }
              className={left <= 0 ? "text-emberText" : "text-muted"}
            >
              Send på nytt
            </UIText>
          </UIText>
          {left > 0 ? (
            <UIText variant="caption" tone="muted">
              Du kan sende ny kode om {left} sekunder
            </UIText>
          ) : null}
        </View>
        {identity ? (
          <View className="gap-1 rounded-md border border-line bg-surface p-3">
            <UIText variant="label" weight="semibold">
              Mistet tilgang?
            </UIText>
            <UIText variant="caption" tone="muted">
              Bruk en av backupkodene du lagret da du skrudde på
              totrinnsbekreftelse.
            </UIText>
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
