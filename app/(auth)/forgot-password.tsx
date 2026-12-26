import { useEffect, useState } from "react";
import { AccessibilityInfo, ScrollView, View } from "react-native";

import {
  Button,
  Icon,
  Input,
  KeyboardAvoider,
  pageBody,
  Screen,
  Text,
  TextLink,
  TitleBlock,
} from "@/components/ui";
import { showToast } from "@/components/Toast";
import { takeForgotEmail } from "@/features/settings/forgotEmail";
import { emailError } from "@/lib/emailShape";
import { canOpenMail, openMail } from "@/lib/openMail";

// "Glemt passord?" (PDF p1). The address is checked for its shape before the
// button sends; the page then says where the link went and offers the mail
// app, as «Sjekk innboksen» does. The old «Åpne lenken» shortcut to the reset
// page is gone (whole-app review 2026-12-19 #3): the reset page opens from
// the link itself. Controls review 2026-12-24: the field starts with the
// address typed on Logg inn (item 99, handed over in memory), and the sent page
// has «Send på nytt» after the same wait as «Sjekk innboksen», with «Åpne
// e-post» gone where no mail app answers (item 105).
// BLOCKED_CONTRACT_GAP: nothing is sent (no auth backend).
const RESEND_SECONDS = 60;

const waitLine = (n: number) =>
  n === 1
    ? "Du kan sende en ny lenke om 1 sekund." // [F]
    : `Du kan sende en ny lenke om ${n} sekunder.`; // [F]

export default function ForgotPassword() {
  const [email, setEmail] = useState(takeForgotEmail);
  const [tried, setTried] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [mail, setMail] = useState(false);
  const [left, setLeft] = useState(0);
  const error = tried ? emailError(email, true) || undefined : undefined;

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  useEffect(() => {
    let live = true;
    void canOpenMail().then((ok) => live && setMail(ok));
    return () => {
      live = false;
    };
  }, []);

  const send = () => {
    const e = emailError(email, true);
    setTried(true);
    if (e) {
      AccessibilityInfo.announceForAccessibility(e);
      return;
    }
    const to = email.trim();
    setSentTo(to);
    setLeft(RESEND_SECONDS);
    AccessibilityInfo.announceForAccessibility(`Lenken er sendt til ${to}.`); // [F]
  };

  return (
    <Screen>
      {/* Edge-to-edge Android does not resize for the keyboard: pad instead,
          so the button under the fields can be scrolled to. */}
      <KeyboardAvoider>
        <ScrollView
          contentContainerClassName={pageBody.sections}
          // The first tap on a button lands while the keyboard is open.
          keyboardShouldPersistTaps="handled"
        >
          <TitleBlock
            // The sign-in pages' one title size (layout review 2026-12-24).
            size="display"
            title="Glemt passord?"
            // Once sent, the box below says what happened; the ask goes.
            subtitle={
              sentTo
                ? undefined
                : "Skriv inn e-posten din, så sender vi deg en lenke for å tilbakestille passordet."
            }
            back
          />
          {sentTo ? (
            <View className="gap-4">
              <View className="flex-row gap-3 rounded-sm bg-surfaceMuted p-4">
                <Icon name="mail-outline" size="lg" />
                <View className="flex-1 gap-1">
                  <Text variant="body" weight="semibold">
                    Sjekk innboksen
                  </Text>
                  <Text variant="body" tone="muted">
                    Vi har sendt en lenke til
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
              </View>
              {mail ? (
                <Button
                  label="Åpne e-post"
                  icon="mail-outline"
                  variant="outline"
                  onPress={() => {
                    // Where no mail app answers, the button goes.
                    void openMail().then((ok) => {
                      if (!ok) setMail(false);
                    });
                  }}
                />
              ) : null}
              {/* The wait, then «Send på nytt» (one line that switches). */}
              {left > 0 ? (
                <View className="min-h-target items-center justify-center">
                  <Text variant="label" weight="regular" tone="muted">
                    {waitLine(left)}
                  </Text>
                </View>
              ) : (
                <View className="flex-row flex-wrap items-center justify-center">
                  <Text variant="label" weight="regular" tone="muted">
                    Fikk du ikke lenken?{" "}
                  </Text>
                  <TextLink
                    accessibilityRole="button"
                    onPress={() => {
                      setLeft(RESEND_SECONDS);
                      showToast({
                        title: "Ny lenke er sendt",
                        icon: "mail-outline",
                      });
                    }}
                  >
                    <Text variant="label" tone="ember">
                      Send på nytt
                    </Text>
                  </TextLink>
                </View>
              )}
              <Button
                label="Bruk en annen e-postadresse"
                variant="secondary"
                onPress={() => {
                  setSentTo("");
                  setTried(false);
                }}
              />
            </View>
          ) : (
            <View className="gap-4">
              <Input
                label="E-postadresse"
                placeholder="navn@epost.no"
                type="email"
                value={email}
                onChangeText={setEmail}
                error={error}
                returnKeyType="send"
                onSubmitEditing={send}
              />
              <Button
                label="Send tilbakestillingslenke"
                variant="ink"
                onPress={send}
              />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoider>
    </Screen>
  );
}
