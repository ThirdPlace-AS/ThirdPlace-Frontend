import { GuestPage } from "@/components/GuestPage";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import {
  ROW_TARGET,
  Icon,
  pageBody,
  Pressable as UIPressable,
  Screen,
  Section,
  Text,
  Button,
} from "@/components/ui";
import { Switch } from "@/components/ui/Switch";
import { RouteHeader } from "@/components/RouteHeader";

type Method = "sms" | "app";

// Totrinnsbekreftelse (PDF p2), from Innstillinger → Kontoinformasjon.
// Toggle, METODE (SMS / Autentiseringsapp), a QR placeholder for the app
// method, then "Aktiver 2FA" → "Bekreft identiteten". DEMO — no secret is
// generated and nothing is enabled (BLOCKED_CONTRACT_GAP).
function TwoFactorPage() {
  const [on, setOn] = useState(true);
  const [method, setMethod] = useState<Method>("sms");
  const methods: {
    key: Method;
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

  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Totrinnsbekreftelse" />
      <ScrollView contentContainerClassName={pageBody.sections}>
        <Text variant="caption" tone="muted">
          Legg til et ekstra sikkerhetslag på kontoen din.
        </Text>
        {/* The whole row toggles (the switch alone is about 27 pt, HIG
            review, 0836); the Switch stays the one accessible control. */}
        <UIPressable
          accessible={false}
          onPress={() => setOn((v) => !v)}
          contentClassName="flex-row items-center justify-between"
          contentStyle={ROW_TARGET}
          pressedScale={0.99}
        >
          <Text variant="body" weight="semibold">
            Aktiver 2FA
          </Text>
          <Switch value={on} onValueChange={setOn} label="Aktiver 2FA" />
        </UIPressable>

        {on ? (
          <>
            <Section title="Metode" className="pt-2">
              {methods.map((m) => {
                const active = method === m.key;
                return (
                  <UIPressable
                    key={m.key}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    onPress={() => setMethod(m.key)}
                    contentClassName={`flex-row items-center gap-3 rounded-md border bg-surface p-4 ${
                      active ? "border-ink" : "border-line"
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
                        active ? "border-ink bg-ink" : "border-line"
                      }`}
                    >
                      {active ? (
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
              label="Aktiver 2FA"
              variant="ink"
              onPress={() =>
                router.push({
                  pathname: "/verify-code",
                  params: { mode: "identity" },
                })
              }
            />
          </>
        ) : null}
      </ScrollView>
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
