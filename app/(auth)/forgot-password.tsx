import { useEffect, useState } from "react";
import { AccessibilityInfo, Pressable, ScrollView, View } from "react-native";

import {
  Button,
  Icon,
  Input,
  KeyboardAvoider,
  LINK_SLOP,
  pageBody,
  Screen,
  Text,
} from "@/components/ui";
import { ScreenHeader } from "@/components/ScreenHeader";
import { emailError } from "@/lib/emailShape";
import { goBackOr } from "@/lib/navigation";
import { canOpenMail, openMail } from "@/lib/openMail";

// "Glemt passord?" (PDF p1). The address is checked for its shape before the
// button sends; the page then says where the link went and offers the mail
// app, as «Sjekk innboksen» does. The old «Åpne lenken» shortcut to the reset
// page is gone (whole-app review 2026-12-19 #3): the reset page opens from
// the link itself. BLOCKED_CONTRACT_GAP: nothing is sent (no auth backend).
export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [tried, setTried] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [mail, setMail] = useState(false);
  const error = tried ? emailError(email, true) || undefined : undefined;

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
          <ScreenHeader
            title="Glemt passord?"
            subtitle="Skriv inn e-posten din, så sender vi deg en lenke for å tilbakestille passordet."
            showBack
          />
          {sentTo ? (
            <View className="gap-4">
              <View className="flex-row gap-3 rounded-md bg-muted p-4">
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
                  variant="ink"
                  onPress={() => void openMail()}
                />
              ) : null}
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
          <Pressable
            accessibilityRole="link"
            hitSlop={LINK_SLOP}
            className="self-start"
            onPress={() => goBackOr("/login")}
          >
            <Text variant="label" weight="semibold">
              Tilbake til innlogging
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoider>
    </Screen>
  );
}
