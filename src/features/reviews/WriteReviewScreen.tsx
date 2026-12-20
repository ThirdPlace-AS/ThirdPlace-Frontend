// Skriv anmeldelse (/review/[kind]/[id]), a form page since Phase 12 H4c:
// stars and a few words, "Send anmeldelse" pinned above the keyboard. It
// goes back and confirms in product voice; nothing is stored
// (BLOCKED_CONTRACT_GAP: no review contract).
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { DiscardChangesSheet } from "@/components/DiscardChangesSheet";
import { showToast } from "@/components/Toast";
import {
  ICON_TARGET,
  EmptyState,
  FormPage,
  Header,
  Icon,
  Input,
  Screen,
  Text,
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
  // working form and «Send» (whole-app review 2026-12-19, Detail #8).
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
      <Text variant="label" weight="semibold">
        Hvor fornøyd var du?
      </Text>
      <View className="flex-row" accessibilityRole="radiogroup">
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            accessibilityRole="radio"
            accessibilityState={{ checked: n === rating }}
            accessibilityLabel={n === 1 ? "1 stjerne" : `${n} stjerner`}
            onPress={() => setRating(n)}
            // 44 × 44 each, side by side (HIG review PAGES-07, 0836).
            style={ICON_TARGET}
          >
            <Icon
              name={n <= rating ? "star" : "star-outline"}
              size="xl"
              tone={n <= rating ? "ink" : "muted"}
            />
          </Pressable>
        ))}
      </View>
      {/* The shared field (review 2026-12-19, Detail #9): label, focus ring,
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
