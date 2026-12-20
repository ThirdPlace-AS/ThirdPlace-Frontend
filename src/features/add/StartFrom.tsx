import { Image } from "expo-image";
import { Pressable, ScrollView, View } from "react-native";

import {
  Icon,
  Pressable as UIPressable,
  Sheet,
  Text,
  LoadingImage,
} from "@/components/ui";
import { interestById } from "@/fixtures/catalog/interests";
import { showToast } from "@/components/Toast";
import { pickGalleryPhoto } from "@/lib/photoPicker";
import { areaFor } from "@/components/experience/experienceMeta";
import {
  areaNameLabel,
  places,
  chatById,
  sessionsFor,
  type MockExperience,
  type MockGroup,
} from "@/fixtures";
import { createdGroups, hostedExperiences } from "@/fixtures/created";
import { smallImage } from "@/fixtures/images";

import { type AddDraft, draftCopyOf, draftFromExperience } from "./types";
import { draftPhoto, draftPhotosOf, PHOTO_POOL } from "./wizardData";

// A place's address line: «Gate 12, Område», or the area alone.
export function placeLine(d: AddDraft): string {
  const area = d.area ? areaNameLabel(d.area) : "";
  const street = d.street.trim();
  return street && area ? `${street}, ${area}` : street || area;
}

// The «Start fra en tidligere …» row, for experiences and groups.
export function StartFromCard({
  title,
  hint,
  onPress,
}: {
  title: string;
  hint: string;
  onPress: () => void;
}) {
  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityHint="Fyller inn fra en du har laget før"
      onPress={onPress}
      contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-4"
      pressedScale={0.99}
    >
      <View className="h-10 w-10 items-center justify-center rounded-full bg-surfaceMuted">
        <Icon name="copy-outline" size="md" tone="ink" />
      </View>
      <View className="flex-1">
        <Text variant="label" weight="semibold">
          {title}
        </Text>
        <Text variant="caption" tone="muted">
          {hint}
        </Text>
      </View>
      <Icon name="chevron-forward" size="md" tone="muted" />
    </UIPressable>
  );
}

// «Start fra en tidligere gruppe»: what the group says, not its name (two
// groups with one name read as the same group) or photos (picked again).
export function groupCopyOf(g: MockGroup): Partial<AddDraft> {
  const access = g.chatId ? chatById(g.chatId)?.access : undefined;
  return {
    summary: g.about,
    interests: g.interests.flatMap((id) => {
      const i = interestById(id);
      return i ? [i.label] : [];
    }),
    groupRules: g.rules ?? "",
    ...(access ? { groupAccess: access } : {}),
  };
}

export function StartFromGroupSheet({
  visible,
  onClose,
  onPick,
}: {
  visible: boolean;
  onClose: () => void;
  onPick: (g: MockGroup) => void;
}) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Start fra en tidligere">
      <View className="gap-2">
        {createdGroups().map((g) => (
          <UIPressable
            key={g.id}
            accessibilityRole="button"
            accessibilityLabel={g.name}
            onPress={() => {
              onClose();
              onPick(g);
            }}
            contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-3"
            pressedScale={0.99}
          >
            <Image
              source={smallImage(g.cover)}
              contentFit="cover"
              style={{ width: 48, height: 48, borderRadius: 8 }}
              accessible={false}
            />
            <Text
              variant="label"
              weight="semibold"
              numberOfLines={1}
              className="flex-1"
            >
              {g.name}
            </Text>
          </UIPressable>
        ))}
      </View>
    </Sheet>
  );
}

// "Start fra en tidligere opplevelse": the copy, with the photos that are
// in the pool and the place (or area) it happened in.
export function copyOf(e: MockExperience): AddDraft {
  const place = e.placeId ? places.find((p) => p.id === e.placeId) : undefined;
  return withStepPhotos(
    draftCopyOf(e, {
      area: place?.name ?? areaFor(e.meetingPoint.coord),
      ...draftPhotosOf(e.photos),
    }),
    e,
  );
}

// Rediger: the same fields, and the date and time of its next session.
export function editOf(e: MockExperience): AddDraft {
  const place = e.placeId ? places.find((p) => p.id === e.placeId) : undefined;
  return withStepPhotos(
    draftFromExperience(e, {
      area: place?.name ?? areaFor(e.meetingPoint.coord),
      ...draftPhotosOf(e.photos),
      next: sessionsFor(e)[0]?.start ?? null,
    }),
    e,
  );
}

// A step whose photo is not the listing's photo in turn kept its own: find
// it in the pool or the phone's picks (adding it there), else null.
export function withStepPhotos(d: AddDraft, e: MockExperience): AddDraft {
  const own = [...d.ownPhotos];
  const n = e.photos.length;
  const stepPhotos = e.itinerary.map((s, i) => {
    if (n > 0 && s.photo === e.photos[i % n]) return null;
    const p = PHOTO_POOL.indexOf(s.photo);
    if (p >= 0) return p;
    const src = s.photo as { uri?: string } | null;
    if (src && typeof src === "object" && src.uri) {
      const j = own.indexOf(src.uri);
      if (j >= 0) return PHOTO_POOL.length + j;
      own.push(src.uri);
      return PHOTO_POOL.length + own.length - 1;
    }
    return null;
  });
  return { ...d, ownPhotos: own, stepPhotos };
}

// A step's photo (user 2026-12-17: «match the images or add to each step»):
// one of the listing's own photos, or a new one from the phone. Nothing
// picked = the listing's photos in turn; the picked one again clears it.
export function StepPhotoRow({
  step,
  draft,
  onChange,
  onAdd,
}: {
  step: number;
  draft: AddDraft;
  onChange: (photo: number | null) => void;
  onAdd: (uri: string) => void;
}) {
  const picked = draft.stepPhotos[step] ?? null;
  // The listing's photos, then a step-only one picked from the phone.
  const choices =
    picked != null && !draft.photos.includes(picked)
      ? [...draft.photos, picked]
      : draft.photos;
  return (
    <View className="gap-2">
      <Text variant="label" weight="medium">
        {`Bilde til steg ${step + 1}`}
      </Text>
      {/* A step field may still have focus: "handled" lets the first tap
          pick a photo instead of only closing that field (phone check of
          0831: the first tap after the keyboard closed was lost). */}
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Legg til bilde til steg ${step + 1} fra telefonen`}
          onPress={() => {
            void pickGalleryPhoto().then((r) => {
              if (r.status === "picked") onAdd(r.uri);
              else if (r.status === "unavailable")
                showToast({
                  title: "Fikk ikke åpnet bildene på telefonen",
                  icon: "alert-circle-outline",
                });
            });
          }}
        >
          <View
            className="items-center justify-center rounded-sm border border-dashed border-line"
            style={{ width: 64, height: 64 }}
          >
            <Icon name="camera-outline" size="md" />
          </View>
        </Pressable>
        {choices.map((p, k) => {
          const on = picked === p;
          return (
            <Pressable
              key={p}
              accessibilityRole="radio"
              accessibilityLabel={`Bilde ${k + 1} til steg ${step + 1}`}
              accessibilityState={{ checked: on }}
              onPress={() => onChange(on ? null : p)}
            >
              {/* Picked: a thick ink ring and a tick, so it reads at a
                  glance (phone check of 0831: a 2 px ring was missed). */}
              <View
                className={
                  on
                    ? "rounded-sm border-4 border-ink"
                    : "rounded-sm border-4 border-transparent"
                }
              >
                <LoadingImage
                  source={draftPhoto(draft, p)}
                  thumb
                  contentFit="cover"
                  style={{ width: 56, height: 56, borderRadius: 4 }}
                />
              </View>
              {on ? (
                <View className="absolute right-1 top-1 h-6 w-6 items-center justify-center rounded-full bg-ink">
                  <Icon name="checkmark" size="sm" tone="onInk" />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

// A short choice, so a sheet: the experiences you host, newest first.
export function StartFromSheet({
  visible,
  onClose,
  onPick,
}: {
  visible: boolean;
  onClose: () => void;
  onPick: (e: MockExperience) => void;
}) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Start fra en tidligere">
      <View className="gap-2">
        {hostedExperiences().map((e) => (
          <UIPressable
            key={e.id}
            accessibilityRole="button"
            accessibilityLabel={`${e.title}, ${e.category}, ${e.when}`}
            onPress={() => {
              onClose();
              onPick(e);
            }}
            contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-3"
            pressedScale={0.99}
          >
            <Image
              source={smallImage(e.photos[0])}
              contentFit="cover"
              style={{ width: 48, height: 48, borderRadius: 8 }}
              accessible={false}
            />
            <View className="flex-1">
              <Text variant="label" weight="semibold" numberOfLines={1}>
                {e.title}
              </Text>
              <Text variant="caption" tone="muted" numberOfLines={1}>
                {e.category} · {e.when}
              </Text>
            </View>
          </UIPressable>
        ))}
      </View>
    </Sheet>
  );
}
