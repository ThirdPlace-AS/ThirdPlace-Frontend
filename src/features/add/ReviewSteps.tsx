import { router, type Href } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { Chip, Field, Icon, Screen, Text, Button } from "@/components/ui";
import { ShareSheet } from "@/components/actions/ActionSheets";
import {
  EditLinks,
  ExperiencePage,
  type ExperiencePart,
  HeroGallery,
} from "@/components/experience/ExperiencePage";
import { Gallery } from "@/components/map/Gallery";
import { useFocusOnMount } from "@/hooks/useFocusOnMount";
import { membersLabel } from "@/lib/format";
import { areaNameLabel, type MockChatAccess } from "@/fixtures";
import { buildExperience } from "@/fixtures/created";

import { type AddDraft, type StepKey } from "./types";
import { ChoiceCards } from "./controls";
import { draftPhoto, experienceInput, GROUP_ACCESS } from "./wizardData";
import { Shell } from "./wizardFields";
import { placeLine } from "./StartFrom";

// The last step (review PR-07, 0525: «Se før du publiserer»). An experience
// shows its real page, built from the draft the way publishing builds it,
// with nothing on it that acts and «Endre» on each part. A place (it has no
// public page until it is approved) and a group keep a summary, with «Endre»
// on each part. «Endre» opens that step; its button returns here.
export function ReviewStep({
  draft,
  patch,
  onEdit,
}: {
  draft: AddDraft;
  patch: (p: Partial<AddDraft>) => void;
  onEdit: (step: StepKey) => void;
}) {
  if (draft.kind === "experience") {
    return <ExperiencePreview draft={draft} onEdit={onEdit} />;
  }
  return <SummaryReview draft={draft} patch={patch} onEdit={onEdit} />;
}

function ExperiencePreview({
  draft,
  onEdit,
}: {
  draft: AddDraft;
  onEdit: (step: StepKey) => void;
}) {
  const exp = buildExperience(experienceInput(draft));
  // The page's parts are the wizard's step keys.
  const edit = (part: ExperiencePart) => onEdit(part);
  return (
    <Shell
      title="Se over"
      subtitle="Slik ser andre opplevelsen. Trykk Endre for å rette noe."
    >
      <ExperiencePage
        exp={exp}
        onOpen={() => {}}
        onNavigate={() => {}}
        preview={{ onEdit: edit }}
      />
    </Shell>
  );
}

function SummaryReview({
  draft,
  patch,
  onEdit,
}: {
  draft: AddDraft;
  patch: (p: Partial<AddDraft>) => void;
  onEdit: (step: StepKey) => void;
}) {
  const isGroup = draft.kind === "group";
  const photos = draft.photos.map((i) => draftPhoto(draft, i));
  const area = areaNameLabel(draft.area ?? "");
  // One title on every flow's last step (critique 2026-12-16), and each
  // review shaped like the page others will open.
  return (
    <Shell
      title="Se over"
      subtitle={`Slik ser andre ${isGroup ? "gruppen" : "stedet"}. Trykk Endre for å rette noe.`}
    >
      {isGroup ? (
        <>
          {/* The group page: its name in the header, the gallery, the
              description, the interests and who is in it. */}
          <View className="gap-3">
            <Text variant="h1" accessibilityRole="header">
              {draft.title}
            </Text>
            {photos.length > 0 ? (
              <Gallery photos={photos} height={200} label={draft.title} />
            ) : null}
            <EditLinks
              links={[{ label: "bildene", onPress: () => onEdit("photos") }]}
            />
            {draft.summary ? (
              <Text variant="caption" tone="muted">
                {draft.summary}
              </Text>
            ) : null}
            {draft.interests.length > 0 ? (
              <View className="flex-row flex-wrap gap-2">
                {draft.interests.map((t) => (
                  <Chip key={t} label={t} size="sm" />
                ))}
              </View>
            ) : null}
            <Text variant="caption" tone="muted">
              {`${membersLabel(1)} · ${area}`}
            </Text>
          </View>
          <EditLinks
            links={[
              { label: "teksten", onPress: () => onEdit("about") },
              { label: "interessene", onPress: () => onEdit("topic") },
              { label: "området", onPress: () => onEdit("where") },
            ]}
          />
          {/* Hvem kan bli med is chosen here, on Se over (critique
              2026-12-16): it was a step of its own. */}
          <Field label="Hvem kan bli med?">
            <ChoiceCards
              label="Hvem kan bli med?"
              choices={GROUP_ACCESS.map((a) => ({
                value: a.value,
                title: a.title,
                hint: a.hint,
                icon:
                  a.value === "open"
                    ? "earth-outline"
                    : a.value === "closed"
                      ? "checkmark-circle-outline"
                      : "mail-outline",
              }))}
              value={draft.groupAccess}
              onChange={(v) => patch({ groupAccess: v as MockChatAccess })}
            />
          </Field>
          {/* The rules as the group page shows them; written on Om
              gruppen. */}
          {draft.groupRules.trim() ? (
            <View className="gap-1">
              <Text variant="label">Regler</Text>
              <Text variant="label" weight="regular">
                {draft.groupRules.trim()}
              </Text>
              <EditLinks
                links={[{ label: "reglene", onPress: () => onEdit("about") }]}
              />
            </View>
          ) : null}
        </>
      ) : (
        <>
          {/* The place page: the gallery, then its centred title block
              with small grey tags. What was picked under Detaljer is
              among the tags (phone sweep 2026-11-26), in its own order. */}
          {photos.length > 0 ? (
            <HeroGallery title={draft.title} photos={photos} />
          ) : null}
          <EditLinks
            links={[{ label: "bildene", onPress: () => onEdit("photos") }]}
          />
          <View className="items-center gap-3 px-2">
            <Text
              variant="display"
              weight="semibold"
              className="text-center"
              accessibilityRole="header"
            >
              {draft.title}
            </Text>
            {draft.summary ? (
              <Text
                variant="label"
                weight="regular"
                tone="muted"
                className="text-center"
              >
                {draft.summary}
              </Text>
            ) : null}
            <View className="mt-1 flex-row flex-wrap justify-center gap-2">
              {[draft.category ?? "", area, ...draft.features]
                .filter(Boolean)
                .map((c, i) => (
                  <View
                    key={`${i}-${c}`}
                    className="rounded-sm bg-surfaceMuted px-2 py-1"
                  >
                    <Text variant="caption" weight="medium" tone="muted">
                      {c}
                    </Text>
                  </View>
                ))}
            </View>
          </View>
          {draft.street.trim() ? (
            <View className="flex-row items-center gap-2">
              <Icon name="location" size="sm" tone="ink" />
              <Text variant="label" weight="medium" className="flex-1">
                {placeLine(draft)}
              </Text>
            </View>
          ) : null}
          <EditLinks
            links={[
              { label: "teksten", onPress: () => onEdit("about") },
              { label: "området", onPress: () => onEdit("where") },
            ]}
          />
          {draft.season ? (
            <Text variant="caption" tone="muted">
              {`Sesong: ${draft.season}`}
            </Text>
          ) : null}
          <EditLinks
            links={[{ label: "detaljene", onPress: () => onEdit("details") }]}
          />
        </>
      )}
    </Shell>
  );
}

export function SubmittedState({
  draft,
  editing,
  created,
  onReset,
}: {
  draft: AddDraft;
  editing: boolean;
  created: { groupId?: string; chatId?: string; experienceId?: string };
  onReset: () => void;
}) {
  const isPlace = draft.kind === "place";
  const isGroup = draft.kind === "group";
  const [sharing, setSharing] = useState(false);
  const doneRef = useFocusOnMount();
  // «Del» (review PR-07, 0525): what was just made, by its own link. A
  // place waits for approval, so it has nothing to share yet.
  const shareSlug =
    isGroup && created.groupId
      ? `group/${created.groupId}`
      : created.experienceId
        ? `experience/${created.experienceId}`
        : null;
  return (
    <Screen edges={["top"]}>
      <View className="flex-1 items-center justify-center gap-6 p-gutter">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-success/15">
          <Icon name="checkmark" size="xl" tone="success" />
        </View>
        <View className="items-center gap-2">
          <Text
            variant="label"
            tone="success"
            // Said as the page swaps in (HIG review CREATE-14, 0841) by the
            // focus moving here; a live region on top said it three times
            // (walk 0996). The page's heading.
            accessibilityRole="header"
            ref={doneRef}
          >
            {editing
              ? "Endringene er lagret"
              : isPlace
                ? "Stedet er sendt inn"
                : isGroup
                  ? "Gruppen er opprettet"
                  : "Opplevelsen er publisert"}
          </Text>
          <Text
            variant="h2"
            weight="bold"
            className="text-center"
            accessibilityRole="text"
          >
            {draft.title}
          </Text>
          {editing ? null : (
            <Text variant="body" tone="muted" className="px-6 text-center">
              {isPlace
                ? "Du kan følge stedet under Innleveringer."
                : isGroup
                  ? "Gruppechatten ligger under Chat."
                  : "Del den med folk du vil ha med."}
            </Text>
          )}
        </View>
        <View className="w-full gap-3 pt-2">
          {isGroup && created.groupId ? (
            <>
              <Button
                label="Se gruppen"
                variant="ink"
                onPress={() => router.push(`/group/${created.groupId}` as Href)}
              />
              <Button
                label="Til gruppechatten"
                variant="secondary"
                onPress={() => router.push(`/chat/${created.chatId}` as Href)}
              />
            </>
          ) : null}
          {!isGroup && !isPlace && created.experienceId ? (
            <Button
              label="Se opplevelsen"
              variant="ink"
              onPress={() =>
                router.push(`/experience/${created.experienceId}` as Href)
              }
            />
          ) : null}
          {shareSlug && !editing ? (
            <Button
              label="Del"
              variant={isGroup ? "ghost" : "secondary"}
              onPress={() => setSharing(true)}
            />
          ) : null}
          {isPlace ? (
            <Button
              label="Se innleveringer"
              variant="ink"
              onPress={() => router.push("/submissions")}
            />
          ) : null}
          {/* One main button; the rest step back (Add review 2026-12-15:
              three equal bars). */}
          <Button
            label="Legg til noe nytt"
            variant={
              isPlace || (isGroup && created.groupId) || created.experienceId
                ? "ghost"
                : "ink"
            }
            onPress={onReset}
          />
        </View>
      </View>
      {sharing && shareSlug ? (
        <ShareSheet
          title={draft.title}
          slug={shareSlug}
          onClose={() => setSharing(false)}
        />
      ) : null}
    </Screen>
  );
}
