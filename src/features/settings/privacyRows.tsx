import { blockedCount, useBlocked } from "@/lib/blocked";
import { setShowMeAsAttendee, useShowMeAsAttendee } from "@/lib/going";
import { setPrivacyPref, usePrivacyPrefs } from "@/lib/privacyPrefs";

import { NavRow, ToggleRow } from "./settingsUi";

// Personvern's rows, grouped by the question they answer (Phase 18, screen
// benchmark: Instagram's "who can see you" / "how others can reach you").
// The Personvern page and the Personvernsjekk walk render these same rows, so
// the two never differ. The hints are the ones the page already had; the
// Datadeling rows keep none on Personvern, since what each changes is not
// specified.
// Walk 4 (user 2026-12-25): in Personvernsjekk (`explain`) every switch has
// one plain line under it. The new lines only say the switch's own label back
// in its present state («Du vises ikke på kartet»), never who sees what or
// what happens next: no rule beyond the label is specified.

/** The switches' names, shared by the rows and Personvernsjekk's summary. */
export const PRIVACY_LABELS = {
  mapVisible: "Synlig på kartet",
  profileVisible: "Offentlig profil",
  showMe: "Vis meg som deltaker",
  discoverable: "Vis i Utforsk folk",
  blocked: "Blokkerte brukere",
  shareActivity: "Del aktivitet med venner",
  personalised: "Personalisert innhold",
  analytics: "Analytiske data",
} as const;

/** "Hvem kan se deg" */
export function SeeYouRows({ explain = false }: { explain?: boolean } = {}) {
  const p = usePrivacyPrefs();
  // Phase 16 (founder 2026-11-07): off until you choose it.
  const showMe = useShowMeAsAttendee();
  return (
    <>
      <ToggleRow
        icon="map-outline"
        label={PRIVACY_LABELS.mapVisible}
        hint={
          explain
            ? p.mapVisible
              ? "Du vises på kartet"
              : "Du vises ikke på kartet"
            : undefined
        }
        value={p.mapVisible}
        onValueChange={(v) => setPrivacyPref("mapVisible", v)}
      />
      <ToggleRow
        icon="person-outline"
        label={PRIVACY_LABELS.profileVisible}
        hint={
          p.profileVisible
            ? "Alle kan se profilen din"
            : "Profilen din er ikke offentlig"
        }
        value={p.profileVisible}
        onValueChange={(v) => setPrivacyPref("profileVisible", v)}
      />
      <ToggleRow
        icon="people-circle-outline"
        label={PRIVACY_LABELS.showMe}
        hint="Bildet ditt vises på opplevelser du er med på. Alle telles uansett."
        value={showMe}
        onValueChange={setShowMeAsAttendee}
      />
    </>
  );
}

/** "Hvem kan finne og kontakte deg": the switch for Utforsk folk and the
 *  block list. No new contact rules (who may message you is not specified). */
export function FindYouRows({ onBlocked }: { onBlocked: () => void }) {
  const p = usePrivacyPrefs();
  const blocked = useBlocked();
  return (
    <>
      <ToggleRow
        icon="search-outline"
        label={PRIVACY_LABELS.discoverable}
        hint="Andre kan finne deg basert på felles interesser"
        value={p.discoverable}
        onValueChange={(v) => setPrivacyPref("discoverable", v)}
      />
      <NavRow
        icon="ban-outline"
        label={PRIVACY_LABELS.blocked}
        value={String(blockedCount(blocked))}
        onPress={onBlocked}
      />
    </>
  );
}

/** "Datadeling" (PDF p21 "Data og personvern"). */
export function SharingRows({ explain = false }: { explain?: boolean } = {}) {
  const p = usePrivacyPrefs();
  return (
    <>
      <ToggleRow
        icon="people-outline"
        label={PRIVACY_LABELS.shareActivity}
        hint={
          explain
            ? p.shareActivity
              ? "Aktiviteten din deles med vennene dine"
              : "Aktiviteten din deles ikke"
            : undefined
        }
        value={p.shareActivity}
        onValueChange={(v) => setPrivacyPref("shareActivity", v)}
      />
      <ToggleRow
        // No sparkle glyphs (DESIGN_SYSTEM.md §3 Icons): a literal object.
        icon="options-outline"
        label={PRIVACY_LABELS.personalised}
        hint={
          explain
            ? p.personalised
              ? "Det du ser, er tilpasset deg"
              : "Det du ser, er ikke tilpasset deg"
            : undefined
        }
        value={p.personalised}
        onValueChange={(v) => setPrivacyPref("personalised", v)}
      />
      <ToggleRow
        icon="analytics-outline"
        label={PRIVACY_LABELS.analytics}
        hint={
          explain
            ? p.analytics
              ? "Du deler analytiske data"
              : "Du deler ikke analytiske data"
            : undefined
        }
        value={p.analytics}
        onValueChange={(v) => setPrivacyPref("analytics", v)}
      />
    </>
  );
}
