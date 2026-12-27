import { router, type Href } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import {
  Button,
  Field,
  Icon,
  IconDisc,
  Screen,
  Section,
  Tag,
  Text,
} from "@/components/ui";
import { ShareSheet } from "@/components/actions/ActionSheets";
import {
  EditLinks,
  ExperiencePage,
  type ExperiencePart,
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
  const tags = isGroup
    ? draft.interests
    : [draft.category ?? "", area, ...draft.features].filter(Boolean);
  // One title on every flow's last step (critique 2026-12-16). A place has
  // no public page until it is approved and a group's page puts its name in
  // the bar, so both reviews are one summary, laid out the same way (design
  // audit 2026-12-25: the place centred its title over a left-aligned
  // Sesong, the group put its title above the photo, and the place's photo
  // sat 4 px outside the text's edge): the photo, then left-aligned blocks
  // on the page's edge, each with its «Endre» links straight under it.
  return (
    <Shell
      title="Se over"
      subtitle={`Slik ser andre ${isGroup ? "gruppen" : "stedet"}. Trykk Endre for å rette noe.`}
    >
      {photos.length > 0 ? (
        <Gallery photos={photos} height={200} label={draft.title} />
      ) : null}
      <EditLinks
        links={[{ label: "bildene", onPress: () => onEdit("photos") }]}
      />
      <View className="gap-3">
        {/* layout review 2026-12-24: h1, under the step title's weight. */}
        <Text variant="h1" accessibilityRole="header">
          {draft.title}
        </Text>
        {draft.summary ? (
          <Text variant="body" tone="muted">
            {draft.summary}
          </Text>
        ) : null}
        {/* What was picked under Detaljer is among a place's tags (phone
            sweep 2026-11-26), in its own order. */}
        {tags.length > 0 ? (
          <View className="flex-row flex-wrap gap-2">
            {tags.map((c, i) => (
              <Tag key={`${i}-${c}`} label={c} />
            ))}
          </View>
        ) : null}
        {isGroup ? (
          <Text variant="label" weight="regular" tone="muted">
            {`${membersLabel(1)} · ${area}`}
          </Text>
        ) : draft.street.trim() ? (
          <View className="flex-row items-center gap-2">
            <Icon name="location" size="sm" tone="ink" />
            <Text variant="label" weight="medium" className="flex-1">
              {placeLine(draft)}
            </Text>
          </View>
        ) : null}
      </View>
      <EditLinks
        links={
          isGroup
            ? [
                { label: "teksten", onPress: () => onEdit("about") },
                { label: "interessene", onPress: () => onEdit("topic") },
                { label: "området", onPress: () => onEdit("where") },
              ]
            : [
                { label: "teksten", onPress: () => onEdit("about") },
                { label: "området", onPress: () => onEdit("where") },
              ]
        }
      />
      {isGroup ? (
        <>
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
            <Section title="Regler">
              <Text variant="body">{draft.groupRules.trim()}</Text>
              <EditLinks
                links={[{ label: "reglene", onPress: () => onEdit("about") }]}
              />
            </Section>
          ) : null}
        </>
      ) : draft.season ? (
        <>
          <Text variant="label" weight="regular" tone="muted">
            {`Sesong: ${draft.season}`}
          </Text>
          <EditLinks
            links={[{ label: "detaljene", onPress: () => onEdit("details") }]}
          />
        </>
      ) : (
        <EditLinks
          links={[{ label: "detaljene", onPress: () => onEdit("details") }]}
        />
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
        <IconDisc size="xl" tone="success">
          <Icon name="checkmark" size="xl" tone="success" />
        </IconDisc>
        <View className="items-center gap-2">
          {/* layout review 2026-12-24: the status leads, the name follows. */}
          <Text
            variant="h1"
            className="text-center"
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
            variant="body"
            tone="muted"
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
