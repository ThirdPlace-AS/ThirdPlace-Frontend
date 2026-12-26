// A place's action under its name (walk 4, user 2026-12-25: «Peek and
// page», as Google Maps puts Veibeskrivelse under a place's name). Lagre
// and Del sit in the page's top bar, which stays while you scroll (info walk
// 2026-12-26 C1: they showed in both). Ring would join it for a place with a
// phone number; the fixtures have none (BLOCKED_CONTRACT_GAP: no contact
// fields in the place contract yet).
import { showToast } from "@/components/Toast";
import { Button, ScrollRow } from "@/components/ui";
import type { MockPlace } from "@/fixtures";
import { openDirections } from "@/lib/directions";

export function PlaceActions({ place }: { place: MockPlace }) {
  return (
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
                tone: "error",
              });
          });
        }}
      />
    </ScrollRow>
  );
}
