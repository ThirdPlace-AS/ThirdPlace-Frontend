// Skriv anmeldelse (/review/[kind]/[id]), a form page since Phase 12 H4c:
// stars and a few words, "Send anmeldelse" pinned above the keyboard. It
// goes back and confirms in product voice; nothing is stored
// (BLOCKED_CONTRACT_GAP: no review contract).
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { DiscardChangesSheet } from "@/components/DiscardChangesSheet";
import { showToast } from "@/components/Toast";
import {
  EmptyState,
  Field,
  FormPage,
  Header,
  Input,
  Screen,
  StarInput,
  Button,
} from "@/components/ui";
import { confirmToast } from "@/copy";
import { experienceById, placeById } from "@/fixtures";
import { goBackOr } from "@/lib/navigation";
import { useConfirmLeave } from "@/lib/useConfirmLeave";

export default function WriteReviewScreen() {
  const { kind = "place", id = "" } = useLocalSearchParams<{
    kind?: string;
    id?: string;
  }>();
  const experience = kind === "experience";
  const name = experience ? experienceById(id)?.title : placeById(id)?.name;
  // An id that resolves to nothing has nothing to review: it used to show a
  // working form and «Send» (whole-app review 2026-12-19, Detail item 8).
  if (!name) {
    return (
      <Screen edges={["top", "bottom"]}>
        <Header title="Anmeld" />
        <EmptyState
          icon="star-outline"
          title={experience ? "Fant ikke opplevelsen" : "Fant ikke stedet"}
          actionLabel="Til kartet"
          onAction={() => goBackOr("/map")}
        />
      </Screen>
    );
  }
  return <ReviewForm name={name} experience={experience} />;
}

function ReviewForm({
  name,
  experience,
}: {
  name: string;
  experience: boolean;
}) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  // Stars or words picked: leaving asks first (useConfirmLeave).
  const leave = useConfirmLeave(rating > 0 || text.trim() !== "");
  return (
    <FormPage
      title={`Anmeld ${name}`}
      footer={
        <Button
          label="Send anmeldelse"
          variant="ember"
          disabled={rating === 0}
          onPress={() => {
            leave.allowLeave();
            goBackOr("/map");
            showToast(confirmToast.reviewSent);
          }}
        />
      }
    >
      {/* The shared star control (controls review 2026-12-24 item 113). */}
      <Field label="Hvor fornøyd var du?">
        <StarInput
          value={rating}
          onChange={setRating}
          label="Hvor fornøyd var du?"
        />
      </Field>
      {/* The shared field (review 2026-12-19, Detail item 9): label, focus ring,
          text size and dark theme come with it. */}
      <Input
        label="Din anmeldelse"
        placeholder={
          experience
            ? "Skriv noen ord om opplevelsen …"
            : "Skriv noen ord om stedet …"
        }
        value={text}
        onChangeText={setText}
        multiline
        maxLength={1000}
      />
      <DiscardChangesSheet
        visible={leave.asking}
        onStay={leave.stay}
        onDiscard={leave.leave}
      />
    </FormPage>
  );
}
