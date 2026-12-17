// Eksporter data (PDF p28, GDPR): one sheet for Innstillinger and
// Personvern (they used to differ). A short choice + confirm, so it stays a
// sheet. BLOCKED_CONTRACT_GAP: nothing is exported; it confirms in product
// voice and states no delivery rule.
// HIG review ACCOUNT-25 (0856): what goes in the export is a pick of items,
// so they are check rows, not switches.
import { useState } from "react";
import { View } from "react-native";

import { CheckboxRow } from "@/components/CheckboxRow";
import { showToastAfterSheet } from "@/components/Toast";
import { Text, Button, Sheet } from "@/components/ui";
import { confirmToast } from "@/copy";

const ITEMS = [
  { label: "Profil og preferanser", icon: "person-outline" },
  { label: "Chathistorikk", icon: "chatbubble-outline" },
  { label: "Opplevelser og påmeldinger", icon: "tp-experience" },
  { label: "Anmeldelser", icon: "star-outline" },
  { label: "Betalingshistorikk", icon: "card-outline" },
] as const;

const START: Record<string, boolean> = {
  "Profil og preferanser": true,
  Chathistorikk: true,
  "Opplevelser og påmeldinger": true,
  Anmeldelser: true,
};

export function ExportSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const [picked, setPicked] = useState(START);
  const none = !ITEMS.some((i) => picked[i.label]);
  return (
    <Sheet visible={visible} onClose={onClose} title="Eksporter data">
      <Text variant="caption" tone="muted">
        Få en kopi av alt ThirdPlace vet om deg (GDPR).
      </Text>
      <View>
        {ITEMS.map((i, n) => (
          <CheckboxRow
            key={i.label}
            label={i.label}
            icon={i.icon}
            checked={!!picked[i.label]}
            onToggle={() =>
              setPicked((p) => ({ ...p, [i.label]: !p[i.label] }))
            }
            divider={n < ITEMS.length - 1}
          />
        ))}
      </View>
      {none ? (
        <Text variant="caption" tone="muted">
          Velg minst én ting å eksportere.
        </Text>
      ) : null}
      <Button
        label="Be om eksport"
        variant="ink"
        disabled={none}
        onPress={() => {
          onClose();
          showToastAfterSheet(confirmToast.exportRequested);
        }}
      />
    </Sheet>
  );
}
