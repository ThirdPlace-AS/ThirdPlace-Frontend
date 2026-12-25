// Last ned dataene dine (PDF p28 «Eksporter data», GDPR; plain label founder 2026-12-25): one sheet for Innstillinger and
// Personvern (they used to differ). A short choice + confirm, so it stays a
// sheet. BLOCKED_CONTRACT_GAP: nothing is exported; it confirms in product
// voice and states no delivery rule.
// HIG review ACCOUNT-25 (0856): what goes in the export is a pick of items,
// so they are check rows, not switches.
import { useState } from "react";
import { View } from "react-native";

import { CheckboxRow } from "@/components/CheckboxRow";
import { showToastAfterSheet } from "@/components/Toast";
import { Button, Sheet, SheetActions, Text } from "@/components/ui";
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
    <Sheet visible={visible} onClose={onClose} title="Last ned dataene dine">
      {(close) => (
        <>
          {/* The sheet's pick rows, no hairline between them, as Utseende
              (design audit 2026-12-25; DESIGN_SYSTEM.md "Sheets": a Divider
              only before a row set apart, such as a destructive one). */}
          <View>
            {ITEMS.map((i) => (
              <CheckboxRow
                key={i.label}
                label={i.label}
                icon={i.icon}
                checked={!!picked[i.label]}
                onToggle={() =>
                  setPicked((p) => ({ ...p, [i.label]: !p[i.label] }))
                }
              />
            ))}
          </View>
          {none ? (
            <Text variant="caption" tone="muted">
              Velg minst én ting å eksportere.
            </Text>
          ) : null}
          <SheetActions>
            <Button
              label="Be om eksport"
              variant="ink"
              disabled={none}
              onPress={() => {
                close();
                showToastAfterSheet(confirmToast.exportRequested);
              }}
            />
            <Button label="Avbryt" variant="secondary" onPress={close} />
          </SheetActions>
        </>
      )}
    </Sheet>
  );
}
