import { Linking, View } from "react-native";

import { Icon, Text, Button, Sheet } from "@/components/ui";
import { CategoryArt } from "@/components/illustrations/CategoryArt";
import { AreaChips } from "@/components/pickers/AreaChips";
import type { MockArea } from "@/fixtures";

import type { LocationStatus } from "./hooks/useMapLocation";

// Location UX: contextual permission explainer + request, denied/unavailable
// fallback, and a manual Oslo-area picker so content stays browsable without GPS.
export function MapLocationSheet({
  visible,
  onClose,
  status,
  areaLabel,
  selectedAreaName,
  onRequest,
  onSelectArea,
}: {
  visible: boolean;
  onClose: () => void;
  status: LocationStatus;
  areaLabel: string | null;
  selectedAreaName: string | null;
  onRequest: () => void;
  onSelectArea: (a: MockArea) => void;
}) {
  const denied = status === "denied";
  const unavailable = status === "unavailable";
  const granted = status === "granted";

  return (
    <Sheet visible={visible} onClose={onClose} title="Posisjon">
      <View className="items-center">
        <CategoryArt name="location" size={96} />
      </View>
      {/* One body line, the explanation role in every sheet; the notices
          below share one text role and the card radius (sheets review
          2026-12-24: caption and label, rounded-sm). */}
      <Text variant="body" tone="muted">
        Vi bruker posisjonen din bare til å vise steder og opplevelser i
        nærheten. Du kan også velge et område manuelt.
      </Text>

      {denied ? (
        <View className="flex-row items-start gap-2 rounded-sm border border-line bg-surfaceMuted p-3">
          <Icon name="information-circle-outline" size="md" tone="muted" />
          <Text
            variant="label"
            weight="regular"
            tone="muted"
            className="flex-1"
          >
            Posisjon er avslått. Du kan slå den på i innstillinger, eller velge
            et område under.
          </Text>
        </View>
      ) : null}

      {unavailable ? (
        <View className="flex-row items-start gap-2 rounded-sm border border-line bg-surfaceMuted p-3">
          <Icon name="warning-outline" size="md" tone="muted" />
          <Text
            variant="label"
            weight="regular"
            tone="muted"
            className="flex-1"
          >
            Fant ikke posisjonen din. Sjekk at posisjon er slått på i telefonen
            og prøv igjen, eller velg et område under.
          </Text>
        </View>
      ) : null}

      {granted && areaLabel ? (
        <View className="flex-row items-center gap-2 rounded-sm border border-success bg-success/10 p-3">
          <Icon name="location" size="md" tone="success" />
          <Text variant="label" weight="regular" className="flex-1">
            {areaLabel}
          </Text>
        </View>
      ) : null}

      {/* Turned off for good: only the phone's settings can bring it back,
          so the request button gives way to «Åpne innstillinger» (review
          2026-12-19, Map #12). */}
      {!granted && !denied ? (
        <Button
          label={
            status === "requesting"
              ? "Henter posisjon…"
              : unavailable
                ? "Prøv igjen"
                : "Bruk posisjonen min"
          }
          variant="ink"
          // A spinner while the phone looks for the position (HIG review
          // MAP-07); the label still says it to a screen reader.
          loading={status === "requesting"}
          onPress={onRequest}
        />
      ) : null}

      {/* Once location is turned off, the system will not ask again: the
          phone's settings for the app are the way back (Phase 15). */}
      {denied ? (
        <Button
          label="Åpne innstillinger"
          variant="secondary"
          onPress={() => void Linking.openSettings()}
        />
      ) : null}

      <View className="gap-2">
        <Text variant="title">Velg område</Text>
        <AreaChips value={selectedAreaName ?? null} onChange={onSelectArea} />
      </View>
    </Sheet>
  );
}
