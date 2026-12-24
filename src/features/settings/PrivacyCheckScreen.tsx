import { router, type Href } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { showToast } from "@/components/Toast";
import { FadeSwap, FormPage, ProgressBar, Text, Button } from "@/components/ui";
import { confirmToast } from "@/copy";
import { goBackOr } from "@/lib/navigation";
import { useStepBack } from "@/lib/useStepBack";

import { FindYouRows, SeeYouRows, SharingRows } from "./privacyRows";
import { SettingsSection } from "./settingsUi";

// Personvernsjekk (Phase 18, screen benchmark: WhatsApp's privacy checkup):
// Personvern's rows one question at a time. They are the same rows and the
// same store as on Personvern, and each switch takes effect at once, so
// leaving early keeps what was chosen. Reached from the card at the top of
// Personvern. In memory like Personvern (BLOCKED_CONTRACT_GAP).
const STEPS = [
  { key: "see", title: "Hvem kan se deg" },
  { key: "find", title: "Hvem kan finne og kontakte deg" },
  { key: "share", title: "Hva du deler" },
] as const;

export default function PrivacyCheckScreen() {
  const [step, setStep] = useState(0);
  const current = STEPS[step] ?? STEPS[0];
  const last = step === STEPS.length - 1;
  // System back goes to the step before, like "Forrige" (0454).
  useStepBack(step > 0, () => setStep((s) => s - 1));

  return (
    <FormPage
      title="Personvernsjekk"
      footer={
        <View className="flex-row gap-3">
          {step > 0 ? (
            <Button
              label="Forrige"
              variant="secondary"
              fullWidth={false}
              onPress={() => setStep((s) => s - 1)}
            />
          ) : null}
          <View className="flex-1">
            <Button
              label={last ? "Ferdig" : "Neste"}
              variant="ink"
              onPress={() => {
                if (!last) {
                  setStep((s) => s + 1);
                  return;
                }
                goBackOr("/privacy" as Href);
                showToast(confirmToast.privacyChecked);
              }}
            />
          </View>
        </View>
      }
    >
      {/* The wizards' bar, no visible counter (audit P23); the screen
          reader still hears the step. */}
      <View className="pt-2">
        <ProgressBar
          fill={(step + 1) / STEPS.length}
          label={`Personvernsjekk, ${step + 1} av ${STEPS.length}`}
          valueText={null}
          inset={0}
        />
      </View>
      <FadeSwap swapKey={current.key}>
        <View className="gap-3">
          <Text variant="h2" accessibilityRole="header">
            {current.title}
          </Text>
          <SettingsSection>
            {current.key === "see" ? <SeeYouRows /> : null}
            {current.key === "find" ? (
              <FindYouRows
                onBlocked={() => router.push("/settings/blocked" as Href)}
              />
            ) : null}
            {current.key === "share" ? <SharingRows /> : null}
          </SettingsSection>
        </View>
      </FadeSwap>
    </FormPage>
  );
}
