import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { DiscardChangesSheet } from "@/components/DiscardChangesSheet";
import { StoryVideo } from "@/components/stories/StoryVideo";
import { showToast } from "@/components/Toast";
import {
  Button,
  Icon,
  Input,
  Pressable,
  FormPage,
  Text,
} from "@/components/ui";
import { confirmToast } from "@/copy/confirm";
import { goBackOr } from "@/lib/navigation";
import { canPlayVideo, pickStoryMedia } from "@/lib/photoPicker";
import {
  postStory,
  STORY_HOURS,
  tagLabel,
  type StoryMedia,
  type StoryTag,
} from "@/lib/stories";
import { useConfirmLeave } from "@/lib/useConfirmLeave";

import { StoryTagPicker } from "./StoryTagPicker";

/** The preview's shape: a phone screen, 9 : 16. */
const PREVIEW = { aspectRatio: 9 / 16 } as const;
const TEXT_MAX = 80;

// Ny historie (user 2026-12-18: «Photo or video + text + tag»): a photo or
// video from the phone, a short line drawn on it and, if you want, the
// place or experience it is from. The preview shows it as others will see
// it. Del puts it up for 24 hours. BLOCKED_CONTRACT_GAP: no media upload;
// the file stays on the phone and in this session (src/lib/stories.ts).
export default function StoryComposerScreen() {
  const [picked, setPicked] = useState<StoryMedia | null>(null);
  const [text, setText] = useState("");
  const [tag, setTag] = useState<StoryTag | null>(null);
  const [picking, setPicking] = useState(false);
  const [failed, setFailed] = useState(false);
  const leave = useConfirmLeave(
    picked !== null || text.trim().length > 0 || tag !== null,
  );

  async function choose() {
    setFailed(false);
    const r = await pickStoryMedia();
    if (r.status === "picked")
      setPicked(
        r.kind === "video"
          ? { kind: "video", uri: r.uri }
          : { kind: "photo", source: { uri: r.uri } },
      );
    else if (r.status === "unavailable") setFailed(true);
  }

  const tagName = tag ? tagLabel(tag) : null;
  const line = text.trim();

  return (
    <FormPage
      title="Ny historie"
      footer={
        <Button
          label="Del historien"
          variant="ember"
          disabled={!picked}
          onPress={() => {
            if (!picked) return;
            postStory({ media: picked, text: line, tag: tag ?? undefined });
            leave.allowLeave();
            showToast(confirmToast.storyPosted);
            goBackOr("/chat");
          }}
        />
      }
    >
      {picked ? (
        <View className="items-center">
          <View
            className="w-2/3 overflow-hidden rounded-md bg-scrim"
            style={PREVIEW}
            accessible
            accessibilityLabel={`Forhåndsvisning${line ? `: ${line}` : ""}${
              tagName ? `, ${tagName}` : ""
            }`}
          >
            {picked.kind === "photo" ? (
              <Image
                source={picked.source}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                accessible={false}
              />
            ) : (
              <StoryVideo
                uri={picked.uri}
                paused={false}
                onDuration={() => {}}
                onEnd={() => {}}
              />
            )}
            <View className="flex-1 items-center justify-end gap-2 p-3">
              {line ? (
                <View className="rounded-sm bg-scrim/45 px-2 py-1">
                  <Text
                    variant="label"
                    weight="semibold"
                    tone="onMedia"
                    className="text-center"
                  >
                    {line}
                  </Text>
                </View>
              ) : null}
              {tagName ? (
                <View className="flex-row items-center gap-1 rounded-full border border-onMedia/25 bg-scrim/40 px-3 py-1">
                  <Icon
                    name={tag?.kind === "place" ? "location" : "tp-experience"}
                    size="sm"
                    tone="onMedia"
                  />
                  <Text
                    variant="caption"
                    weight="semibold"
                    tone="onMedia"
                    numberOfLines={1}
                  >
                    {tagName}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
          <Button
            label={
              canPlayVideo()
                ? "Velg et annet bilde eller video"
                : "Velg et annet bilde"
            }
            variant="ghost"
            size="sm"
            onPress={choose}
          />
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            canPlayVideo() ? "Velg bilde eller video" : "Velg bilde"
          }
          onPress={choose}
          pressedScale={0.98}
          className="w-2/3 self-center"
          contentClassName="items-center justify-center gap-3 rounded-md border-2 border-dashed border-line bg-surfaceMuted p-6"
          contentStyle={PREVIEW}
        >
          <Icon
            name={canPlayVideo() ? "images-outline" : "image-outline"}
            size="md"
          />
          <Text variant="label" weight="semibold" className="text-center">
            {canPlayVideo() ? "Velg bilde eller video" : "Velg bilde"}
          </Text>
          <Text variant="caption" tone="muted" className="text-center">
            Fra telefonen din
          </Text>
        </Pressable>
      )}

      {failed ? (
        <Text variant="caption" tone="danger" className="text-center">
          Bildene på telefonen kunne ikke åpnes her.
        </Text>
      ) : null}

      <Input
        label="Tekst på bildet"
        placeholder="Skriv noe kort"
        value={text}
        onChangeText={setText}
        maxLength={TEXT_MAX}
        helper={`${text.length}/${TEXT_MAX}`}
      />

      {tag && tagName ? (
        <View className="flex-row items-center gap-3 rounded-md border border-line bg-surface p-3">
          <Icon
            name={tag.kind === "place" ? "location-outline" : "tp-experience"}
            size="md"
          />
          <View className="flex-1">
            <Text variant="caption" tone="muted">
              {tag.kind === "place" ? "Sted" : "Opplevelse"}
            </Text>
            <Text variant="label" weight="semibold" numberOfLines={1}>
              {tagName}
            </Text>
          </View>
          <Button
            label="Fjern"
            variant="ghost"
            size="sm"
            fullWidth={false}
            onPress={() => setTag(null)}
          />
        </View>
      ) : (
        <Button
          label="Merk et sted eller en opplevelse"
          variant="secondary"
          icon="location-outline"
          onPress={() => setPicking(true)}
        />
      )}

      <View className="flex-row items-start gap-2">
        <Icon name="time-outline" size="sm" tone="muted" />
        <Text variant="caption" tone="muted" className="flex-1">
          Historien vises i {STORY_HOURS} timer. Fest den til et høydepunkt for
          å ha den på profilen lenger.
        </Text>
      </View>

      {picking ? (
        <StoryTagPicker
          onPick={(t) => setTag(t)}
          onClose={() => setPicking(false)}
        />
      ) : null}
      <DiscardChangesSheet
        visible={leave.asking}
        onStay={leave.stay}
        onDiscard={leave.leave}
      />
    </FormPage>
  );
}
