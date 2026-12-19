import { GuestPage } from "@/components/GuestPage";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import {
  Icon,
  pageBody,
  Pressable as UIPressable,
  Screen,
  Section,
  Sheet,
  Text,
  Button,
} from "@/components/ui";
import { RouteHeader } from "@/components/RouteHeader";
import { showToastAfterSheet } from "@/components/Toast";
import { confirmToast } from "@/copy/confirm";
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
  const [method, setMethod] = useState<TwoFactorMethod>("sms");
  const [askOff, setAskOff] = useState(false);
  const inUse = METHODS.find((m) => m.key === active);

  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Totrinnsbekreftelse" />
      <ScrollView contentContainerClassName={pageBody.sections}>
        <Text variant="caption" tone="muted">
          Legg til et ekstra sikkerhetslag på kontoen din.
        </Text>
        <View
          accessible
          accessibilityLabel={`Status: ${inUse ? `på, ${inUse.label}` : "av"}`}
          className="flex-row items-center gap-3 rounded-md border border-line bg-surface p-4"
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
        </View>

        {inUse ? (
          <Button
            label="Slå av totrinnsbekreftelse"
            variant="secondary"
            onPress={() => setAskOff(true)}
          />
        ) : (
          <>
            <Section title="Metode" className="pt-2">
              {METHODS.map((m) => {
                const picked = method === m.key;
                return (
                  <UIPressable
                    key={m.key}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: picked }}
                    onPress={() => setMethod(m.key)}
                    contentClassName={`flex-row items-center gap-3 rounded-md border bg-surface p-4 ${
                      picked ? "border-ink" : "border-line"
                    }`}
                    pressedScale={0.99}
                  >
                    <Icon name={m.icon} size="md" tone="ink" />
                    <View className="flex-1">
                      <Text variant="body" weight="semibold">
                        {m.label}
                      </Text>
                      <Text variant="caption" tone="muted">
                        {m.hint}
                      </Text>
                    </View>
                    <View
                      className={`h-5 w-5 items-center justify-center rounded-full border-2 ${
                        picked ? "border-ink bg-ink" : "border-line"
                      }`}
                    >
                      {picked ? (
                        <Icon name="checkmark" size="sm" tone="onInk" />
                      ) : null}
                    </View>
                  </UIPressable>
                );
              })}
            </Section>

            {method === "app" ? (
              <Section title="QR-kode" className="pt-2">
                <View className="items-center gap-2 rounded-md border border-line bg-surface p-4">
                  <View
                    className="items-center justify-center rounded-md bg-surfaceMuted"
                    style={{ height: 128, width: 128 }}
                  >
                    <Icon name="qr-code-outline" size="3xl" tone="muted" />
                  </View>
                  <Text variant="caption" tone="muted">
                    Skann med autentiseringsappen
                  </Text>
                </View>
              </Section>
            ) : null}

            <Text variant="caption" tone="muted">
              Backupkoder lagres etter aktivering.
            </Text>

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
