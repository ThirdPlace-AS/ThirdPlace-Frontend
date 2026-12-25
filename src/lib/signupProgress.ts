import { createStore, useStore } from "zustand";

import type { Href } from "expo-router";

import { markNewAccount } from "@/lib/newAccount";

// Where a new user is in sign-up (Phase 12 H5e, founder 2026-11-06: "Kom i
// gang" goes straight to onboarding; verification comes last). Two flags in
// memory: onboarding answered, account created (registered + verified, or a
// social sign-in). The order is free — from the welcome screen onboarding
// comes first, from "Registrer deg" the account does — and whichever step
// completes the pair starts the session. BLOCKED_CONTRACT_GAP: no auth
// backend; a reload starts over.
export type SignupProgress = { onboarded: boolean; accountCreated: boolean };

const START: SignupProgress = { onboarded: false, accountCreated: false };
// The e-mail typed earlier in onboarding (business branch), so "Lag kontoen
// din" does not ask for it twice (review 2026-11-18 #17). Memory only.
// `codePending`: Lag kontoen din sent a code and the code page may complete
// the account. Without it the code page is a deep link with nothing to
// confirm, and must not create an account or reset a session (whole-app
// review 2026-12-19, onboarding/auth #7).
// `business`: the business sign-up came before the account page, which then
// speaks to the business (business review 2026-12-25 B-51). Cleared by any
// other onboarding finish.
export type SignupBusiness = { name: string; enterprise: boolean };
const store = createStore(() => ({
  progress: START,
  email: "",
  codePending: false,
  business: null as SignupBusiness | null,
}));
const selectProgress = (s: { progress: SignupProgress }) => s.progress;

export function setSignupEmail(email: string) {
  store.setState({ email });
}

/** Lag kontoen din: the address the code went to; the code page may now
 *  complete the account. */
export function startEmailSignup(email: string) {
  store.setState({ email, codePending: true });
}

/** Whether the code page has a sign-up to complete. */
export function isCodePending(): boolean {
  const s = store.getState();
  return s.codePending && !s.progress.accountCreated;
}

export function getSignupEmail(): string {
  return store.getState().email;
}

// «Endre e-postadresse» on the code page: the account page puts the caret
// back in the address once, when it is in front again.
let emailFocus = false;
export function requestEmailFocus() {
  emailFocus = true;
}
export function takeEmailFocus(): boolean {
  const f = emailFocus;
  emailFocus = false;
  return f;
}

export function getSignupProgress(): SignupProgress {
  return store.getState().progress;
}

export function useSignupProgress(): SignupProgress {
  return useStore(store, selectProgress);
}

const selectBusiness = (s: { business: SignupBusiness | null }) => s.business;

/** The business whose sign-up leads to the account page, if any. */
export function useSignupBusiness(): SignupBusiness | null {
  return useStore(store, selectBusiness);
}

/** Onboarding answered; returns where to go next. The business sign-up
 *  names its business; any other finish clears it. */
export function markOnboarded(opts: { business?: SignupBusiness } = {}): Href {
  const progress = getSignupProgress();
  store.setState({
    progress: { ...progress, onboarded: true },
    business: opts.business ?? null,
  });
  return progress.accountCreated ? "/map" : "/register";
}

// Writes that belong to the account, held until it exists (the business
// sign-up, whole-app review 2026-12-19 #1). One at a time: a second hold
// replaces the first, so a step done twice writes once.
let pendingApply: (() => void) | null = null;

/** Runs `apply` once the account exists: now if it already does, else right
 *  after markAccountCreated (after the new account was cleared). */
export function deferUntilAccount(apply: () => void) {
  if (getSignupProgress().accountCreated) {
    pendingApply = null;
    apply();
  } else pendingApply = apply;
}

/** Account created (code verified or social sign-in); returns where next. */
export function markAccountCreated(): Href {
  const progress = getSignupProgress();
  store.setState({
    progress: { ...progress, accountCreated: true },
    codePending: false,
  });
  // A sign-up, not Logg inn: the account starts with nothing of its own
  // (0637).
  markNewAccount();
  const apply = pendingApply;
  pendingApply = null;
  apply?.();
  return progress.onboarded ? "/map" : "/onboarding";
}

/** Both done: the next step starts the signed-in session. */
export const isSignedUp = (p: SignupProgress) =>
  p.onboarded && p.accountCreated;

/** Test helper / log out: start over. */
export function resetSignupProgress() {
  pendingApply = null;
  store.setState({
    progress: START,
    email: "",
    codePending: false,
    business: null,
  });
}
