import { createStore, useStore } from "zustand";

import { keepWithAccount } from "@/lib/newAccount";

// Totrinnsbekreftelse's state (HIG review ACCOUNT-23, 0847): off until the
// code on «Bekreft identiteten» is confirmed, then on with the method picked.
// The page and the Innstillinger row read it, so neither shows «på» before
// it is. In memory like the other account stores, reset on logout.
// BLOCKED_CONTRACT_GAP: no secret is generated and no code is checked.

export type TwoFactorMethod = "sms" | "app";

const store = createStore(() => ({
  method: null as TwoFactorMethod | null,
}));
const selectMethod = (s: { method: TwoFactorMethod | null }) => s.method;

/** The identity code was confirmed: totrinnsbekreftelse is on. */
export function enableTwoFactor(method: TwoFactorMethod): void {
  store.setState({ method });
}

/** Turned off on the page (after its confirm sheet). */
export function disableTwoFactor(): void {
  store.setState({ method: null });
}

/** Logout and tests. */
export function resetTwoFactor(): void {
  store.setState({ method: null });
}

/** The method in use, or null while totrinnsbekreftelse is off. */
export function useTwoFactor(): TwoFactorMethod | null {
  return useStore(store, selectMethod);
}

/** A route param read back as a method (anything else is none). */
export function twoFactorMethodOf(v: unknown): TwoFactorMethod | null {
  return v === "sms" || v === "app" ? v : null;
}

// Kept with a new account across Logg ut (R1, src/lib/newAccount.ts).
keepWithAccount(
  "twoFactor",
  () => store.getState(),
  (s) => store.setState(s, true),
);
