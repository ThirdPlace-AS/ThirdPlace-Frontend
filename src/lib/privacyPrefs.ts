import { createStore, useStore } from "zustand";

import { keepWithAccount } from "@/lib/newAccount";

// Personvern's switches (PDF p19 Synlighet, p21 Datadeling), shared by the
// Personvern page and the Personvernsjekk walk (Phase 18) so both show and
// change the same values. "Vis meg som deltaker" lives in src/lib/going.ts
// (the experience cards read it). In memory like the account's other
// settings: nothing about the account is kept on the phone, and logout
// brings back these defaults. BLOCKED_CONTRACT_GAP: no consent store or
// visibility gate; the switches change nothing outside the app's screens.

export type PrivacyPrefs = {
  mapVisible: boolean;
  profileVisible: boolean;
  discoverable: boolean;
  shareActivity: boolean;
  personalised: boolean;
  analytics: boolean;
};

/** As drawn: p19 Synlighet on, on, off; p21 Datadeling on, on, off. */
export const DEFAULT_PRIVACY_PREFS: PrivacyPrefs = {
  mapVisible: true,
  profileVisible: true,
  discoverable: false,
  shareActivity: true,
  personalised: true,
  analytics: false,
};

const store = createStore(() => ({ prefs: DEFAULT_PRIVACY_PREFS }));
const selectPrefs = (s: { prefs: PrivacyPrefs }) => s.prefs;

export function setPrivacyPref(key: keyof PrivacyPrefs, value: boolean) {
  const { prefs } = store.getState();
  if (prefs[key] === value) return;
  store.setState({ prefs: { ...prefs, [key]: value } });
}

export function getPrivacyPrefs(): PrivacyPrefs {
  return store.getState().prefs;
}

/** Logout and tests. */
export function resetPrivacyPrefs() {
  store.setState({ prefs: DEFAULT_PRIVACY_PREFS });
}

export function usePrivacyPrefs(): PrivacyPrefs {
  return useStore(store, selectPrefs);
}

// Kept with a new account across Logg ut (R1, src/lib/newAccount.ts).
keepWithAccount(
  "privacyPrefs",
  () => store.getState(),
  (s) => store.setState(s, true),
);
