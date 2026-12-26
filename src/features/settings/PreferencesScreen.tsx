// Preferanser (PDF p13): the PDF's five rows and the onboarding's four new
// ones (v69), one choice each except Tid på dagen, which takes several. Lagre keeps them in the shared
// in-memory store (src/lib/preferences.ts) and goes back. Left out from the
// PDF: "Endringer oppdaterer anbefalingene dine." and "Score beregnes på nytt
// når du lagrer": how preferences feed recommendations is a ranking rule that
// is not specified (BLOCKED_NOT_V22_CERTIFIED).
import { type Href } from "expo-router";
import { useState } from "react";

import { DiscardChangesSheet } from "@/components/DiscardChangesSheet";
import { showToast } from "@/components/Toast";
import { Button, ChipGroup, Field, FormPage } from "@/components/ui";
import { confirmToast } from "@/copy";
import { goBackOr } from "@/lib/navigation";
import { useConfirmLeave } from "@/lib/useConfirmLeave";
import {
  MULTI_SEP,
  PREFERENCE_ROWS,
  setPreferences,
  splitMulti,
  usePreferences,
} from "@/lib/preferences";

export default function PreferencesScreen() {
  const saved = usePreferences();
  const [draft, setDraft] = useState<Record<string, string>>(() => ({
    ...saved,
  }));
  // Controls review 2026-12-24, item 95: Lagre turns on once a row changed, and
  // leaving with changes asks first.
  const dirty = PREFERENCE_ROWS.some(
    (row) => (draft[row.label] ?? "") !== (saved[row.label] ?? ""),
  );
  const leave = useConfirmLeave(dirty);

  return (
    <FormPage
      title="Preferanser"
      footer={
        <Button
          label="Lagre"
          variant="ink"
          disabled={!dirty}
          onPress={() => {
            leave.allowLeave();
            setPreferences(draft);
            goBackOr("/settings" as Href);
            showToast(confirmToast.preferencesSaved);
          }}
        />
      }
    >
      {PREFERENCE_ROWS.map((row) => (
        // A labelled control is a Field (14/500 label, 8 above its chips),
        // as on the other forms.
        <Field key={row.label} label={row.label}>
          {row.multi ? (
            <ChipGroup
              multiple
              label={row.label}
              options={row.options}
              value={splitMulti(draft[row.label])}
              onChange={(o) =>
                setDraft((d) => {
                  const on = splitMulti(d[row.label]);
                  const next = on.includes(o)
                    ? on.filter((x) => x !== o)
                    : [...on, o];
                  // Kept in the row's own order.
                  return {
                    ...d,
                    [row.label]: row.options
                      .filter((x) => next.includes(x))
                      .join(MULTI_SEP),
                  };
                })
              }
            />
          ) : (
            <ChipGroup
              label={row.label}
              options={row.options}
              value={draft[row.label] ?? null}
              onChange={(o) =>
                setDraft((d) => ({
                  ...d,
                  [row.label]: d[row.label] === o ? "" : o,
                }))
              }
            />
          )}
        </Field>
      ))}
      <DiscardChangesSheet
        visible={leave.asking}
        onStay={leave.stay}
        onDiscard={leave.leave}
      />
    </FormPage>
  );
}
