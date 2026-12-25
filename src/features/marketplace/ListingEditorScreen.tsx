// Ny / Rediger listing (PDF p16), a form page since Phase 12 H4c:
// /my-listings/new and /my-listings/[id]/edit. BLOCKED_CONTRACT_GAP: no
// listing entity, publishing or pricing contract. Publiser adds the listing
// to this session's lists and Lagre endringer saves onto it (created.ts,
// review 2026-11-18 H-04), then it confirms in product voice and goes back.
// Controls review 2026-12-24: a listing has its own photos from the phone
// (item 2: it showed another listing's), a new one can be kept as a draft
// (item 25), and Type is one choice (item 112).
// Business review 2026-12-25 (B-40–B-42): one pinned primary, «Lagre utkast»
// as the header's text action; the title's error shows under the field
// after a press, as on Kontrakt; photos start from a dashed add tile.
import { useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { DiscardChangesSheet } from "@/components/DiscardChangesSheet";
import { showToast, type ToastInput } from "@/components/Toast";
import {
  Button,
  ChipGroup,
  Field,
  FormPage,
  Icon,
  Input,
  Pressable as UIPressable,
  Text,
} from "@/components/ui";
import { confirmToast } from "@/copy";
import { LISTING_TYPES, listingById, type MockListingType } from "@/fixtures";
import {
  createListing,
  isCreatedListing,
  isListingDraft,
  listingOwnPhotoUris,
  updateListing,
} from "@/fixtures/created";
import { pickGalleryPhotos } from "@/features/add/galleryPick";
import { PhotoOrder } from "@/features/add/wizardFields";
import { goBackOr } from "@/lib/navigation";
import { useConfirmLeave } from "@/lib/useConfirmLeave";

type Draft = {
  title: string;
  type: MockListingType;
  about: string;
  photos: string[];
};

const DRAFT_SAVED: ToastInput = {
  title: "Utkastet er lagret",
  icon: "checkmark-circle-outline",
};

export default function ListingEditorScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = id ? listingById(id) : undefined;
  const isNew = !existing;
  // A listing made here can change its photos; a fixture listing keeps its
  // own (they are not the viewer's files).
  const ownPhotos = isNew || isCreatedListing(existing.id);
  const draftOnly = !!existing && isListingDraft(existing.id);
  const [start] = useState<Draft>(() =>
    existing
      ? {
          title: existing.title,
          type: existing.type,
          about: existing.description,
          photos: listingOwnPhotoUris(existing.id),
        }
      : { title: "", type: "Venue", about: "", photos: [] },
  );
  const [d, setD] = useState<Draft>(start);
  // Leaving with unsaved input asks first (review 2026-11-18 H-12).
  const leave = useConfirmLeave(
    d.title !== start.title ||
      d.type !== start.type ||
      d.about !== start.about ||
      d.photos.join() !== start.photos.join(),
  );
  const short = d.title.trim().length < 3;
  // The button always takes the press; a short title says so under the
  // field once pressed (B-41, the Kontrakt page's pattern), not on open.
  const [tried, setTried] = useState(false);
  const finish = (toast: ToastInput) => {
    leave.allowLeave();
    goBackOr("/my-listings" as Href);
    showToast(toast);
  };
  const input = { ...d, photos: ownPhotos ? d.photos : undefined };
  const publishes = isNew || draftOnly;
  // A draft can be kept as soon as it has a name to show under Utkast
  // (B-40: it waited for the 3 characters publishing needs).
  const canDraft = d.title.trim().length > 0;
  return (
    <FormPage
      title={isNew ? "Ny listing" : "Rediger listing"}
      trailing={
        publishes ? (
          <Button
            label="Lagre utkast"
            variant="ghost"
            size="sm"
            fullWidth={false}
            disabled={!canDraft}
            onPress={() => {
              if (existing) updateListing(existing.id, input);
              else createListing(input, "Utkast");
              finish(DRAFT_SAVED);
            }}
          />
        ) : undefined
      }
      footer={
        <Button
          label={publishes ? "Publiser listing" : "Lagre endringer"}
          variant="ink"
          softDisabled={short}
          accessibilityHint={
            short ? "Tittelen trenger minst 3 tegn" : undefined
          }
          onPress={() => {
            if (short) return setTried(true);
            if (existing) updateListing(existing.id, input, draftOnly);
            else createListing(input);
            finish(
              publishes
                ? confirmToast.listingPublished
                : confirmToast.listingSaved,
            );
          }}
        />
      }
    >
      <Text variant="caption" tone="muted">
        Del det du tilbyr med andre skapere og bedrifter.
      </Text>
      <Field label="Type">
        <ChipGroup
          label="Type"
          options={LISTING_TYPES}
          value={d.type}
          onChange={(t) => setD({ ...d, type: t as MockListingType })}
        />
      </Field>
      <Input
        label="Tittel"
        placeholder="F.eks. «Koselig lokale med scene»"
        value={d.title}
        onChangeText={(t) => setD({ ...d, title: t })}
        error={tried && short ? "Tittelen trenger minst 3 tegn." : undefined}
        maxLength={60}
      />
      <Input
        label="Beskrivelse"
        placeholder="Hva tilbyr du? Detaljer …"
        value={d.about}
        onChangeText={(t) => setD({ ...d, about: t })}
        multiline
        maxLength={400}
      />
      {ownPhotos ? (
        <View className="gap-3">
          <Field label="Bilder">
            <Text variant="caption" tone="muted">
              {d.photos.length === 0
                ? "Legg til bilder av det du tilbyr. Første bilde blir hovedbildet."
                : "Første bilde blir hovedbildet."}
            </Text>
            {/* The add tile, as the Legg til wizard's photo grid starts
                (B-42: a plain outline button before). */}
            <UIPressable
              accessibilityRole="button"
              accessibilityLabel="Legg til bilder fra telefonen"
              press="card"
              className="w-[31.5%]"
              onPress={() => {
                void pickGalleryPhotos().then((r) => {
                  if (r.status === "picked")
                    setD((cur) => ({
                      ...cur,
                      photos: [
                        ...cur.photos,
                        ...r.uris.filter((u) => !cur.photos.includes(u)),
                      ],
                    }));
                  else if (r.status === "unavailable")
                    showToast({
                      title: "Fikk ikke åpnet bildene på telefonen",
                      icon: "alert-circle-outline",
                    });
                });
              }}
            >
              <View
                className="items-center justify-center gap-1 rounded-sm border border-dashed border-line"
                style={{ aspectRatio: 1, width: "100%" }}
              >
                <Icon name="camera-outline" size="lg" />
                <Text variant="caption" weight="semibold">
                  Fra telefonen
                </Text>
              </View>
            </UIPressable>
          </Field>
          {d.photos.length > 0 ? (
            <PhotoOrder
              photos={d.photos}
              sourceOf={(uri) => ({ uri })}
              onChange={(photos) => setD((cur) => ({ ...cur, photos }))}
            />
          ) : null}
        </View>
      ) : null}
      <DiscardChangesSheet
        visible={leave.asking}
        onStay={leave.stay}
        onDiscard={leave.leave}
      />
    </FormPage>
  );
}
