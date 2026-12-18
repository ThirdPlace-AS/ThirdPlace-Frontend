import { createStore, useStore } from "zustand";

import { keepWithAccount } from "@/lib/newAccount";

// Interests and preferences the user picks in onboarding (PDF p2–p3) and can
// change later under Innstillinger → Preferanser (PDF p13). One list of
// choices for both, and one in-memory store, so what onboarding picked is
// what Preferanser shows. BLOCKED_CONTRACT_GAP: no preference backend, and
// how answers affect recommendations is not specified, so the app makes no
// claim about it. A reload clears the store, like the other demo stores.

export type PreferenceRow = {
  label: string;
  options: readonly string[];
  /** Several answers (Tid på dagen); stored joined with MULTI_SEP. */
  multi?: boolean;
};

/** How a row with several answers is stored («Morgen, Kveld»). */
export const MULTI_SEP = ", ";
/** A stored multi-answer row as its answers. */
export function splitMulti(value: string | undefined): string[] {
  return value ? value.split(MULTI_SEP).filter(Boolean) : [];
}

/** "Hva liker du?" (PDF p3) and Rediger profil's "Legg til" (PDF p13). */
export const INTEREST_OPTIONS: readonly string[] = [
  "Kaffe",
  "Jazz",
  "Løping",
  "Fotografi",
  "Keramikk",
  "Brettspill",
  "Klatring",
  "Vin",
  "Bakst",
  "Design",
  "Litteratur",
  "Yoga",
  "Sjakk",
  "Vinyl",
  "Matlaging",
  "Fotball",
  "Kunst",
  "Padel",
  "Sopp-tur",
  "Strikking",
  "Film",
  "Tech",
];

const SOCIAL: PreferenceRow = {
  label: "Sosial komfort",
  options: ["Liten gruppe", "Middels", "Stor"],
};
const SPENDING: PreferenceRow = {
  label: "Forbruksstil",
  options: ["Budsjett", "Moderat", "Raus"],
};
const ENERGY: PreferenceRow = {
  label: "Energinivå",
  options: ["Rolig", "Balansert", "Høy"],
};
const GROUP_SIZE: PreferenceRow = {
  label: "Gruppestørrelse",
  options: ["2–4", "5–10", "10+"],
};
const ALCOHOL: PreferenceRow = {
  label: "Alkohol",
  // «Ofte» (onboarding v69, user 2026-12-08): «Gjerne» read as a wish.
  options: ["Nei", "Av og til", "Ofte"],
};
// The onboarding's new rows (v69, spec §2.2 table) [F]. Avstand's stops are
// Filtre's (MapFilterSheet DISTANCE_STEPS) with the prototype's last word.
const DISTANCE: PreferenceRow = {
  label: "Avstand",
  options: ["1 km", "5 km", "10 km", "25 km", "50 km", "Uansett avstand"],
};
const TIME_OF_DAY_ROW: PreferenceRow = {
  label: "Tid på dagen",
  options: ["Morgen", "Ettermiddag", "Kveld"],
  multi: true,
};
const PERSONALITY: PreferenceRow = {
  label: "Personlighet",
  options: ["Introvert", "Ambivert", "Ekstrovert"],
};
const PLANNING: PreferenceRow = {
  label: "Planleggingsstil",
  options: ["Spontan", "Fleksibel", "Planlegger"],
};

/** Bruk, onboarding's first question (v69): what the person wants to use
 *  ThirdPlace for, several answers. The options are the page's titles
 *  (src/features/onboarding/data/uses.ts; tests keep the two lists equal). */
const USE_ROW: PreferenceRow = {
  label: "Bruk", // [F]
  options: [
    "Oppdage nye steder",
    "Finne noe å gjøre",
    "Møte nye folk",
    "Bli med i grupper",
    "Planlegge noe",
    "Lagre favoritter",
    "Tipse om steder",
    "Skrive anmeldelser",
    "Starte en gruppe",
    "Arrangere opplevelser",
    "Vise fram stedet mitt",
    "Tilby et lokale",
    "Markedsføre noe",
    "Samarbeide med andre",
  ],
  multi: true,
};

/** Onboarding "Slik er du sosialt" (founder regroup 2026-11-17, 0455). */
export const ONBOARDING_SOCIAL: readonly PreferenceRow[] = [SOCIAL, ENERGY];

/** Onboarding "Dine preferanser" (PDF p3; the social rows moved, 0455). */
export const ONBOARDING_PREFERENCES: readonly PreferenceRow[] = [
  SPENDING,
  ALCOHOL,
];

/** Preferanser: the PDF's five (p13, in its order) with the onboarding's
 *  five new rows (v69) where their questions sit: ten rows, Bruk first as
 *  its question is. */
export const PREFERENCE_ROWS: readonly PreferenceRow[] = [
  USE_ROW,
  DISTANCE,
  TIME_OF_DAY_ROW,
  SOCIAL,
  PERSONALITY,
  PLANNING,
  SPENDING,
  ENERGY,
  GROUP_SIZE,
  ALCOHOL,
];

/** Row label → chosen option. Rows with nothing chosen are absent. */
export type Preferences = Readonly<Record<string, string>>;

const EMPTY: Preferences = {};
const store = createStore(() => ({ current: EMPTY }));
const selectCurrent = (s: { current: Preferences }) => s.current;

/** Replaces the saved preferences; empty choices are dropped. */
export function setPreferences(next: Record<string, string>) {
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(next)) if (v) clean[k] = v;
  store.setState({ current: clean });
}

/** Logout and tests: nothing chosen. */
export function resetPreferences() {
  store.setState({ current: EMPTY });
}

export function getPreferences(): Preferences {
  return store.getState().current;
}

export function usePreferences(): Preferences {
  return useStore(store, selectCurrent);
}

// Kept with a new account across Logg ut (R1, src/lib/newAccount.ts).
keepWithAccount(
  "preferences",
  () => store.getState(),
  (s) => store.setState(s, true),
);
