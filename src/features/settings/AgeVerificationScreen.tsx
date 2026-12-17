import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import {
  Icon,
  pageBody,
  Pressable as UIPressable,
  Screen,
  Section,
  Text,
} from "@/components/ui";
import { RouteHeader } from "@/components/RouteHeader";

// Aldersverifisering, per the design (PDF p22): methods BankID /
// ID-dokument / Vipps and what verification unlocks. The 18+ launch gate
// itself is the birthday step in onboarding (TP-D-001); this screen is the
// stronger, optional check. BLOCKED_CONTRACT_GAP: no identity provider is
// wired — choosing a method verifies nothing.
const METHODS: {
  key: string;
  label: string;
  hint: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    key: "bankid",
    label: "BankID",
    hint: "Automatisk via BankID (Norge)",
    icon: "shield-checkmark-outline",
  },
  {
    key: "id",
    label: "ID-dokument",
    hint: "Last opp pass eller førerkort",
    icon: "camera-outline",
  },
  {
    key: "vipps",
    label: "Vipps",
    hint: "Bekreft via Vipps-appen",
    icon: "phone-portrait-outline",
  },
];
const BENEFITS = [
  "Tilgang til 18+ opplevelser",
  "Verifisert-merke på profilen",
  "Høyere tillit hos verter",
];

export default function AgeVerificationScreen() {
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Aldersverifisering" />
      <ScrollView contentContainerClassName={pageBody.sections}>
        <Text variant="caption" tone="muted">
          Noen opplevelser krever verifisert alder. Bekreft alderen din for
          tilgang.
        </Text>

        {/* HIG review ACCOUNT-21 (0847): the rows showed a chevron ("goes
            deeper") but only lit up, and nothing came next. They are a
            choice now (radio, like Totrinnsbekreftelse's Metode), and the
            pick says plainly that the check cannot start yet; no button
            pretends to start it. */}
        <Section title="Verifiseringsmetode">
          {METHODS.map((m) => {
            const picked = chosen === m.label;
            return (
              <UIPressable
                key={m.key}
                accessibilityRole="radio"
                accessibilityState={{ checked: picked }}
                onPress={() => setChosen(m.label)}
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
          {chosen ? (
            <Text
              variant="caption"
              tone="muted"
              accessibilityLiveRegion="polite"
            >
              Verifisering med {chosen} kan ikke startes ennå.
            </Text>
          ) : null}
        </Section>

        <Section title="Fordeler">
          <View className="gap-2">
            {BENEFITS.map((b) => (
              <View key={b} className="flex-row items-center gap-2">
                <Icon name="checkmark" size="sm" tone="success" />
                <Text variant="label" weight="regular">
                  {b}
                </Text>
              </View>
            ))}
          </View>
        </Section>
      </ScrollView>
    </Screen>
  );
}
