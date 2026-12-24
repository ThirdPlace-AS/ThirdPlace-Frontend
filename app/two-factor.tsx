import { GuestPage } from "@/components/GuestPage";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import {
  Button,
  Card,
  Icon,
  pageBody,
  Pressable as UIPressable,
  RadioMark,
  Screen,
  Section,
  Sheet,
  Text,
} from "@/components/ui";
import { RouteHeader } from "@/components/RouteHeader";
import { showToastAfterSheet } from "@/components/Toast";
import { confirmToast } from "@/copy/confirm";
import { maskPhone } from "@/features/settings/maskPhone";
import { useAccountContact } from "@/lib/accountContact";
import {
  disableTwoFactor,
  useTwoFactor,
  type TwoFactorMethod,
} from "@/lib/twoFactor";

const METHODS: {
  key: TwoFactorMethod;
  label: string;
  hint: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    key: "sms",
    label: "SMS",
    // Replaced by the masked number, or by «Legg til et telefonnummer
    // først» when the account has none (controls review 2026-12-24, item 7).
    hint: "Kode sendes til telefonen din",
    icon: "phone-portrait-outline",
  },
  {
    key: "app",
    label: "Autentiseringsapp",
    hint: "Google Authenticator, Authy, o.l.",
    icon: "key-outline",
  },
];

// Totrinnsbekreftelse (PDF p2), from Innstillinger → Kontoinformasjon.
// METODE (SMS / Autentiseringsapp), a QR placeholder for the app method,
// then «Slå på totrinnsbekreftelse» → «Bekreft identiteten». HIG review
// ACCOUNT-23 (0847): the page shows the real state, off until that code is
// confirmed (src/lib/twoFactor.ts), with no switch that reads «på» before
// it is; turning it off asks first, and the page says «totrinnsbekreftelse»
// throughout, not «2FA». BLOCKED_CONTRACT_GAP: no secret is generated and
// no code is checked.
function TwoFactorPage() {
  const active = useTwoFactor();
  // SMS needs a number on Kontoinformasjon (controls review 2026-12-24, item 7):
  // without one it cannot be picked, and the app is the method until a
  // number is added.
  const phone = maskPhone(useAccountContact().phone);
  const [picked, setMethod] = useState<TwoFactorMethod>("sms");
  const method: TwoFactorMethod = picked === "sms" && !phone ? "app" : picked;
  const [askOff, setAskOff] = useState(false);
  const inUse = METHODS.find((m) => m.key === active);

  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Totrinnsbekreftelse" />
      <ScrollView contentContainerClassName={pageBody.sections}>
        <Text variant="caption" tone="muted">
          Legg til et ekstra sikkerhetslag på kontoen din.
        </Text>
        <Card
          accessible
          accessibilityLabel={`Status: ${inUse ? `på, ${inUse.label}` : "av"}`}
          className="flex-row items-center gap-3"
        >
          <Icon
            name={inUse ? "shield-checkmark" : "shield-outline"}
            size="md"
            tone={inUse ? "success" : "muted"}
          />
          <View className="flex-1">
            <Text variant="body" weight="semibold">
              {inUse ? "På" : "Av"}
            </Text>
            <Text variant="caption" tone="muted">
              {inUse
                ? `Du bekrefter med ${inUse.key === "sms" ? "SMS" : "autentiseringsappen"} når du logger inn.`
                : "Du logger inn med passordet alene."}
            </Text>
          </View>
        </Card>

        {inUse ? (
          <Button
            label="Slå av totrinnsbekreftelse"
            variant="secondary"
            onPress={() => setAskOff(true)}
          />
        ) : (
          <>
            <Section title="Metode" className="pt-2">
              {/* One radio group (controls review 2026-12-24, item 124). */}
              <View
                accessibilityRole="radiogroup"
                accessibilityLabel="Metode"
                className="gap-3"
              >
                {METHODS.map((m) => {
                  const on = method === m.key;
                  const off = m.key === "sms" && !phone;
                  const hint =
                    m.key === "sms"
                      ? phone
                        ? `Kode sendes til ${phone}`
                        : "Legg til et telefonnummer først"
                      : m.hint;
                  return (
                    <UIPressable
                      key={m.key}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: on, disabled: off }}
                      accessibilityLabel={`${m.label}, ${hint}`}
                      disabled={off}
                      onPress={() => setMethod(m.key)}
                      contentClassName={`flex-row items-center gap-3 rounded-md border bg-surface p-4 ${
                        on ? "border-ink" : "border-line"
                      }`}
                      press="card"
                    >
                      <Icon name={m.icon} size="md" tone="ink" />
                      <View className="flex-1">
                        <Text variant="body" weight="semibold">
                          {m.label}
                        </Text>
                        <Text variant="caption" tone="muted">
                          {hint}
                        </Text>
                      </View>
                      <RadioMark checked={on} />
                    </UIPressable>
                  );
                })}
              </View>
              {phone ? null : (
                <UIPressable
                  accessibilityRole="button"
                  onPress={() => router.push("/settings/account" as Href)}
                  contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-4"
                  press="card"
                >
                  <Icon name="add-circle-outline" size="md" tone="ink" />
                  <Text variant="label" className="flex-1">
                    Legg til telefonnummer
                  </Text>
                  <Icon name="chevron-forward" size="sm" tone="muted" />
                </UIPressable>
              )}
            </Section>

            {method === "app" ? (
              <Section title="QR-kode" className="pt-2">
                <Card className="items-center gap-2">
                  <View
                    className="items-center justify-center rounded-md bg-surfaceMuted"
                    style={{ height: 128, width: 128 }}
                  >
                    <Icon name="qr-code-outline" size="3xl" tone="muted" />
                  </View>
                  <Text variant="caption" tone="muted">
                    Skann med autentiseringsappen
                  </Text>
                </Card>
              </Section>
            ) : null}

            {/* No «Backupkoder lagres etter aktivering»: no step shows
                backup codes yet (controls review 2026-12-24, item 8). */}

            <Button
              label="Slå på totrinnsbekreftelse"
              variant="ink"
              onPress={() =>
                router.push({
                  pathname: "/verify-code",
                  params: { mode: "identity", method },
                })
              }
            />
          </>
        )}
      </ScrollView>
      <Sheet
        visible={askOff}
        onClose={() => setAskOff(false)}
        title="Slå av totrinnsbekreftelse?"
      >
        <Text variant="label" weight="regular">
          Da logger du inn med passordet alene.
        </Text>
        <View className="mt-1 gap-2">
          <Button
            label="Slå av"
            variant="danger"
            onPress={() => {
              setAskOff(false);
              disableTwoFactor();
              showToastAfterSheet(confirmToast.twoFactorOff);
            }}
          />
          <Button
            label="Behold"
            variant="secondary"
            onPress={() => setAskOff(false)}
          />
        </View>
      </Sheet>
    </Screen>
  );
}

// Account-only (founder 2026-11-19 Q1: guests browse only): a guest sees
// the lock and Logg inn, which returns here once signed in.
export default function TwoFactor() {
  return (
    <GuestPage
      title="Totrinnsbekreftelse"
      message="Logg inn for å slå på totrinnsbekreftelse."
      action="slå på totrinnsbekreftelse"
    >
      <TwoFactorPage />
    </GuestPage>
  );
}
