import { router, type Href } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { showToast } from "@/components/Toast";
import {
  Button,
  FadeSwap,
  FormPage,
  ListRow,
  ProgressBar,
  Section,
  Text,
  TextLink,
  type IconName,
} from "@/components/ui";
import { confirmToast } from "@/copy";
import { blockedCount, useBlocked } from "@/lib/blocked";
import { useShowMeAsAttendee } from "@/lib/going";
import { goBackOr } from "@/lib/navigation";
import { usePrivacyPrefs } from "@/lib/privacyPrefs";
import { useStepBack } from "@/lib/useStepBack";

import {
  FindYouRows,
  PRIVACY_LABELS,
  SeeYouRows,
  SharingRows,
} from "./privacyRows";
import { SettingsCard } from "./settingsUi";

// Personvernsjekk (Phase 18, screen benchmark: WhatsApp's privacy checkup):
// Personvern's rows one question at a time. They are the same rows and the
// same store as on Personvern, and each switch takes effect at once, so
// leaving early keeps what was chosen. Reached from the card at the top of
// Personvern. In memory like Personvern (BLOCKED_CONTRACT_GAP).
// Walk 4 (user 2026-12-25): each switch has one plain line under it here,
// and the check ends on a summary of every setting with its value; «Endre»
// on a row goes back to its step, and «Neste» there returns to the summary.
const STEPS = [
  { key: "see", title: "Hvem kan se deg" },
  { key: "find", title: "Hvem kan finne og kontakte deg" },
  { key: "share", title: "Hva du deler" },
] as const;

/** The summary's index, after the three questions. */
const SUMMARY = STEPS.length;

export default function PrivacyCheckScreen() {
  const [step, setStep] = useState(0);
  // Set while a step was opened from the summary's «Endre».
  const [fromSummary, setFromSummary] = useState(false);
  const summary = step === SUMMARY;
  const current = STEPS[step] ?? STEPS[0];
  const back = () => {
    setFromSummary(false);
    setStep((s) => s - 1);
  };
  // System back goes to the step before, like "Forrige" (0454).
  useStepBack(step > 0, back);
  const edit = (to: number) => {
    setFromSummary(true);
    setStep(to);
  };

  return (
    <FormPage
      title="Personvernsjekk"
      footer={
        <View className="flex-row gap-2">
          {step > 0 && !summary ? (
            <Button
              label="Forrige"
              variant="secondary"
              fullWidth={false}
              onPress={back}
            />
          ) : null}
          <View className="flex-1">
            <Button
              label={summary ? "Ferdig" : "Neste"}
              variant="ink"
              onPress={() => {
                if (!summary) {
                  setStep((s) => (fromSummary ? SUMMARY : s + 1));
                  setFromSummary(false);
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
          reader still hears the step. The summary is the bar full. */}
      <View className="pt-2">
        <ProgressBar
          fill={summary ? 1 : (step + 1) / STEPS.length}
          label={
            summary
              ? "Personvernsjekk, oversikt"
              : `Personvernsjekk, ${step + 1} av ${STEPS.length}`
          }
          valueText={null}
          inset={0}
        />
      </View>
      <FadeSwap swapKey={summary ? "summary" : current.key}>
        {summary ? (
          <Summary onEdit={edit} />
        ) : (
          <Section title={current.title}>
            <SettingsCard>
              {current.key === "see" ? <SeeYouRows explain /> : null}
              {current.key === "find" ? (
                <FindYouRows
                  onBlocked={() => router.push("/settings/blocked" as Href)}
                />
              ) : null}
              {current.key === "share" ? <SharingRows explain /> : null}
            </SettingsCard>
          </Section>
        )}
      </FadeSwap>
    </FormPage>
  );
}

type SummaryRow = { icon: IconName; label: string; value: string };

const onOff = (v: boolean) => (v ? "På" : "Av");

/** Every setting the check walked, with its value now, under its step's
 *  question; «Endre» opens that step. */
function Summary({ onEdit }: { onEdit: (step: number) => void }) {
  const p = usePrivacyPrefs();
  const showMe = useShowMeAsAttendee();
  const blocked = useBlocked();
  const groups: SummaryRow[][] = [
    [
      {
        icon: "map-outline",
        label: PRIVACY_LABELS.mapVisible,
        value: onOff(p.mapVisible),
      },
      {
        icon: "person-outline",
        label: PRIVACY_LABELS.profileVisible,
        value: onOff(p.profileVisible),
      },
      {
        icon: "people-circle-outline",
        label: PRIVACY_LABELS.showMe,
        value: onOff(showMe),
      },
    ],
    [
      {
        icon: "search-outline",
        label: PRIVACY_LABELS.discoverable,
        value: onOff(p.discoverable),
      },
      {
        icon: "ban-outline",
        label: PRIVACY_LABELS.blocked,
        value: String(blockedCount(blocked)),
      },
    ],
    [
      {
        icon: "people-outline",
        label: PRIVACY_LABELS.shareActivity,
        value: onOff(p.shareActivity),
      },
      {
        icon: "options-outline",
        label: PRIVACY_LABELS.personalised,
        value: onOff(p.personalised),
      },
      {
        icon: "analytics-outline",
        label: PRIVACY_LABELS.analytics,
        value: onOff(p.analytics),
      },
    ],
  ];
  return (
    <View className="gap-6">
      {STEPS.map((s, i) => (
        <Section key={s.key} title={s.title}>
          <SettingsCard>
            {(groups[i] ?? []).map((r) => (
              <View key={r.label} className="border-b border-line">
                <ListRow
                  icon={r.icon}
                  title={r.label}
                  value={r.value}
                  trailing={
                    <TextLink
                      accessibilityRole="button"
                      accessibilityLabel={`Endre ${r.label}, ${r.value}`}
                      onPress={() => onEdit(i)}
                      contentClassName="justify-center"
                    >
                      <Text variant="label">Endre</Text>
                    </TextLink>
                  }
                />
              </View>
            ))}
          </SettingsCard>
        </Section>
      ))}
    </View>
  );
}
