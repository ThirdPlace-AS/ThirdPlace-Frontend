import { useCallback } from "react";
import { createStore, useStore } from "zustand";

// Demo guest-mode flag (in-memory, shared). There is NO real auth yet — account
// gating is CONTRACT-BLOCKED. Default is a signed-in demo user so the demo
// interactions work; flipping this (e.g. from Profile) lets you experience the
// honest guest restrictions (account-only actions prompt sign-in).

const store = createStore(() => ({ guest: false }));
const selectGuest = (s: { guest: boolean }) => s.guest;

// Whether a sign-in has happened in this run. Every cold start shows Welcome,
// whose ways out either sign in or pick guest; a link that opens the app goes
// around it, so it counts as a guest until a sign-in (flow review F2,
// 2026-12-23: a shared experience let you join its waitlist with no account).
let signedIn = false;

function write(guest: boolean) {
  if (!guest) signedIn = true;
  store.setState({ guest });
}

/** For code outside React: whether the app is in guest mode now. */
export function isGuestMode(): boolean {
  return store.getState().guest;
}

/** Signed in during this run and not signed out since: the splash goes to
 *  the map instead of Welcome when Android reopens the app in a live process
 *  (Back closed it; emulator check 2026-12-25: Welcome showed over a live
 *  session). A cold start has no session, so it still shows Welcome. */
export function hasSession(): boolean {
  return signedIn && !store.getState().guest;
}

/** For code outside React (signOut): a signed-out app is a guest. */
export function setGuestMode(next: boolean) {
  write(next);
}

/** A link opened the app or arrived in it (app/+native-intent.tsx): before
 *  the run's first sign-in it browses as a guest; after one, nothing changes. */
export function guestUntilSignIn() {
  if (!signedIn) store.setState({ guest: true });
}

/** Tests: a fresh run, no sign-in yet. */
export function resetGuestModeForTests() {
  signedIn = false;
  store.setState({ guest: false });
}

export function useGuestMode() {
  const isGuest = useStore(store, selectGuest);
  const setGuest = useCallback((next: boolean) => {
    write(next);
  }, []);
  const toggle = useCallback(() => {
    write(!store.getState().guest);
  }, []);
  return { isGuest, setGuest, toggle };
}
