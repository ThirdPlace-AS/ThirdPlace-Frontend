import { type Href, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { DiscardChangesSheet } from "@/components/DiscardChangesSheet";
import { showToast } from "@/components/Toast";
import { Button, Card, FormPage, Icon, Input, Text } from "@/components/ui";
import { confirmToast } from "@/copy";
import { experienceById } from "@/fixtures";
import { markComplaintSent } from "@/features/system/complaint";
import { goBackOr } from "@/lib/navigation";
import { useConfirmLeave } from "@/lib/useConfirmLeave";

/** What «Send klage» on the suspended-account page fills in. */
export const COMPLAINT_SUBJECT = "Klage på suspendert konto";

// Opprett supportsak (Phase 18, from the screen benchmark: Uber's and
// Amazon's help that starts from the trip or the order). Reached from Hjelp
// og støtte, or with ?about=<experience id> from a plan row or the
// experience page, which fills in what the case is about. Controls review
// 2026-12-24: ?subject= fills it in from a Vanlige spørsmål row (item 107),
// ?complaint=1 from «Send klage» (item 29, which then reads «Klage sendt»), and
// leaving with something typed asks first (item 95).
// BLOCKED_CONTRACT_GAP: no support backend; sending confirms in product voice.
export default function SupportFormScreen() {
  const {
    about,
    subject: asked,
    complaint,
  } = useLocalSearchParams<{
    about?: string;
    subject?: string;
    complaint?: string;
  }>();
  const exp = about ? experienceById(about) : undefined;
  const isComplaint = complaint === "1";
  const [initial] = useState(() =>
    exp
      ? exp.title
      : isComplaint
        ? COMPLAINT_SUBJECT
        : typeof asked === "string"
          ? asked
          : "",
  );
  const [subject, setSubject] = useState(initial);
  const [text, setText] = useState("");
  const ok = subject.trim().length > 0 && text.trim().length > 0;
  const dirty = subject.trim() !== initial.trim() || text.trim().length > 0;
  const leave = useConfirmLeave(dirty);
  return (
    <FormPage
      title="Opprett supportsak"
      footer={
        <Button
          label="Send"
          variant="ink"
          disabled={!ok}
          onPress={() => {
            leave.allowLeave();
            if (isComplaint) markComplaintSent();
            goBackOr("/settings/help" as Href);
            showToast(
              isComplaint
                ? confirmToast.complaintSent
                : confirmToast.supportCreated,
            );
          }}
        />
      }
    >
      {exp ? (
        <Card className="flex-row items-center gap-3" padding="compact">
          <Icon name="tp-experience" size="md" tone="ink" />
          <View className="flex-1 gap-1">
            <Text variant="caption" tone="muted">
              Gjelder
            </Text>
            <Text variant="label" numberOfLines={2}>
              {exp.title} · {exp.when}
            </Text>
          </View>
        </Card>
      ) : null}
      <Input
        label="Hva gjelder det?"
        placeholder="En opplevelse, et sted eller kontoen din"
        value={subject}
        onChangeText={setSubject}
      />
      <Input
        label="Beskriv saken"
        placeholder="Skriv hva som har skjedd"
        multiline
        value={text}
        onChangeText={setText}
      />
      <DiscardChangesSheet
        visible={leave.asking}
        onStay={leave.stay}
        onDiscard={leave.leave}
      />
    </FormPage>
  );
}
