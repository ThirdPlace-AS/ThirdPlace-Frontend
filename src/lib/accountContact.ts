import { createStore, useStore } from "zustand";

import { keepWithAccount, onNewAccount } from "@/lib/newAccount";
import { getSignupEmail } from "@/lib/signupProgress";

// Kontoinformasjon's E-post and Telefon (whole-app review 2026-12-19,
// Profil #7): «Lagre endringer» writes here and the page reads from here. In
// memory like the other demo stores: nothing goes to the device, and a
// logout brings back the demo person's. BLOCKED_CONTRACT_GAP: no account
// backend, so a changed address or number is not verified or sent anywhere.

/** MOCK: the demo person's number and address. */
export const DEMO_PHONE = "+47 912 34 567";
const DEMO_EMAIL = "ola@epost.no";

type Contact = {
  /** null: the address typed at sign-up (O6). */
  email: string | null;
  phone: string;
};

const SEED: Contact = { email: null, phone: DEMO_PHONE };

const store = createStore<Contact>(() => SEED);
const selectAll = (s: Contact) => s;

/** The address the account signs in with: one saved here, else the one
 *  typed at sign-up ("" when neither, e.g. Google or Apple). */
export function signInEmail(): string {
  return store.getState().email ?? getSignupEmail();
}

function shown(s: Contact): { email: string; phone: string } {
  return {
    email: s.email ?? (getSignupEmail() || DEMO_EMAIL),
    phone: s.phone,
  };
}

export function getAccountContact(): { email: string; phone: string } {
  return shown(store.getState());
}

export function useAccountContact(): { email: string; phone: string } {
  return shown(useStore(store, selectAll));
}

export function setAccountContact(next: { email: string; phone: string }) {
  store.setState({ email: next.email.trim(), phone: next.phone.trim() });
}

/** Logout and tests: back to the demo person's. */
export function resetAccountContact() {
  store.setState(SEED, true);
}

export const PHONE_BAD = "Skriv et gyldig telefonnummer med minst 8 sifre."; // [F]

/** The error line for a phone number, or "" when it is fine: digits, spaces
 *  and a leading +, at least 8 digits. Empty is fine (no number). */
export function phoneError(v: string): string {
  const t = v.trim();
  if (!t) return "";
  if (!/^\+?[\d ]+$/.test(t)) return PHONE_BAD;
  return t.replace(/\D/g, "").length >= 8 ? "" : PHONE_BAD;
}

// A new account has no number of its own yet (not the demo person's).
onNewAccount(() => store.setState({ email: null, phone: "" }, true));

// Kept with a new account across Logg ut (R1, src/lib/newAccount.ts).
keepWithAccount(
  "accountContact",
  () => store.getState(),
  (s) => store.setState(s, true),
);
