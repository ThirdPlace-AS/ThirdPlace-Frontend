// A place's actions under its name (walk 4, user 2026-12-25: «Peek and
// page», as Google Maps puts Veibeskrivelse, Lagre and Del under a place's
// name): in the map sheet's peek and under the place page's title block.
// Labelled pills in one row that scrolls sideways when it runs out of room.
// Ring would join them for a place with a phone number; the fixtures have
// none (BLOCKED_CONTRACT_GAP: no contact fields in the place contract yet).
import { useState } from "react";
import { Share } from "react-native";

import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { useMapSaved } from "@/components/map/hooks/useMapSaved";
import { pageInfoFor } from "@/components/map/pageTarget";
import { SignInPrompt } from "@/components/SignInPrompt";
import { showToast } from "@/components/Toast";
import { Button, ScrollRow } from "@/components/ui";
import type { MockPlace } from "@/fixtures";
import { openDirections } from "@/lib/directions";

export function PlaceActions({
  place,
  own = false,
}: {
  place: MockPlace;
  /** The viewer's own place: no Lagre (business review 2026-12-25, B-46). */
  own?: boolean;
}) {
  const { isGuest } = useGuestMode();
  const { isSaved, toggle } = useMapSaved();
  const [promptOpen, setPromptOpen] = useState(false);
  const info = pageInfoFor({ kind: "place", id: place.id });
  const saved = info ? isSaved(info.savedKey) : false;
  return (
    <>
      <ScrollRow>
        <Button
          label="Veibeskrivelse"
          icon="navigate-outline"
          variant="secondary"
          size="sm"
          rounded="full"
          fullWidth={false}
          accessibilityLabel={`Veibeskrivelse til ${place.name}`}
          accessibilityHint="Åpner kartappen"
          onPress={() => {
            void openDirections(place.coord).then((opened) => {
              if (!opened)
                showToast({
                  title: "Fikk ikke åpnet kartappen",
                  icon: "alert-circle-outline",
                });
            });
          }}
        />
        {own || !info ? null : (
          <Button
            label={saved ? "Lagret" : "Lagre"}
            icon={saved ? "bookmark" : "bookmark-outline"}
            variant="secondary"
            size="sm"
            rounded="full"
            fullWidth={false}
            onPress={() =>
              isGuest ? setPromptOpen(true) : toggle(info.savedKey)
            }
          />
        )}
        {info ? (
          <Button
            label="Del"
            icon="share-outline"
            variant="secondary"
            size="sm"
            rounded="full"
            fullWidth={false}
            onPress={() =>
              void Share.share({ message: info.shareMessage }).catch(() => {})
            }
          />
        ) : null}
      </ScrollRow>
      <SignInPrompt
        visible={promptOpen}
        onClose={() => setPromptOpen(false)}
        action="lagre"
      />
    </>
  );
}
