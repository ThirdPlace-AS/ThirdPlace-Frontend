// Ny / Rediger listing (PDF p16), a form page since Phase 12 H4c:
// /my-listings/new and /my-listings/[id]/edit. BLOCKED_CONTRACT_GAP: no
// listing entity, publishing or pricing contract. Publiser adds the listing
// to this session's lists and Lagre endringer saves onto it (created.ts,
// review 2026-11-18 H-04), then it confirms in product voice and goes back.
// Controls review 2026-12-24: a listing has its own photos from the phone
// (item 2: it showed another listing's), a new one can be kept as a draft
// (item 25), and Type is one choice (item 112).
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
  Input,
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
  const finish = (toast: ToastInput) => {
    leave.allowLeave();
    goBackOr("/my-listings" as Href);
    showToast(toast);
  };
  const input = { ...d, photos: ownPhotos ? d.photos : undefined };
  const publishes = isNew || draftOnly;
  return (
    <FormPage
      title={isNew ? "Ny listing" : "Rediger listing"}
      footer={
        <>
          <Button
            label={publishes ? "Publiser listing" : "Lagre endringer"}
            variant="ink"
            disabled={short}
            onPress={() => {
              if (existing) updateListing(existing.id, input, draftOnly);
              else createListing(input);
              finish(
                publishes
                  ? confirmToast.listingPublished
                  : confirmToast.listingSaved,
              );
            }}
          />
          {publishes ? (
            <Button
              label="Lagre utkast"
              variant="secondary"
              disabled={short}
              onPress={() => {
                if (existing) updateListing(existing.id, input);
                else createListing(input, "Utkast");
                finish(DRAFT_SAVED);
              }}
            />
          ) : null}
          {short ? (
            <Text variant="caption" tone="muted" className="text-center">
              Tittelen trenger minst 3 tegn.
            </Text>
          ) : null}
        </>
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
            <Button
              label="Legg til bilder fra telefonen"
              variant="outline"
              icon="camera-outline"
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
            />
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
