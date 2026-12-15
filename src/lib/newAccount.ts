import { createStore, useStore } from "zustand";

import { profile } from "@/fixtures";

// Whether this session's account was made just now (Lag kontoen din → code,
// or Google/Apple on that screen), as opposed to Logg inn (onboarding review
// 2026-11-29, 0637). A new account starts with nothing of its own: no
// followers or follows, no plans, no hosted experiences, no visited places,
// no reviews, no chats and no notices. Logg inn keeps the demo world the
// fixtures describe (the returning person), so the default is false. In
// memory like the other demo stores and reset on logout
// (BLOCKED_CONTRACT_GAP: no account backend).

type Viewer = Pick<
  typeof profile,
  | "followerIds"
  | "followingIds"
  | "activity"
  | "visited"
  | "plans"
  | "reviews"
  | "creatorPath"
  | "memberSince"
>;

const EMPTY: Viewer = {
  followerIds: [],
  followingIds: [],
  activity: [],
  visited: [],
  plans: [],
  reviews: [],
  creatorPath: { ...profile.creatorPath, hosted: 0, rating: "" },
  // Made this year (the device's clock; no account record to read).
  memberSince: `Medlem siden ${new Date().getFullYear()}`,
};

const store = createStore(() => ({ fresh: false }));
const selectFresh = (s: { fresh: boolean }) => s.fresh;

const listeners = new Set<() => void>();

/** A store whose seed belongs to the demo person registers its reset here;
 *  it runs when a new account starts (and again on logout via its own
 *  reset). */
export function onNewAccount(reset: () => void): void {
  listeners.add(reset);
}

/** The account was just made: start it empty. */
export function markNewAccount(): void {
  store.setState({ fresh: true });
  for (const reset of listeners) reset();
}

/** Logout and tests: the next sign-in is a returning person again. */
export function resetNewAccount(): void {
  store.setState({ fresh: false });
}

export function isNewAccount(): boolean {
  return store.getState().fresh;
}

export function useIsNewAccount(): boolean {
  return useStore(store, selectFresh);
}

// ── The new account across a sign-out (phone review 2026-12-15, R1) ─────
// Signing back in with the e-mail a new account was made with brings that
// account back for the rest of the session, instead of the demo person. Each
// store holding the account's own things registers here; Logg ut parks a
// snapshot of them under the e-mail before it resets them, and Logg inn with
// that e-mail puts them back. Memory only, like the stores themselves
// (BLOCKED_CONTRACT_GAP: no account backend; nothing is checked or sent).
type Keeper = { save: () => unknown; restore: (snapshot: unknown) => void };
const keepers = new Map<string, Keeper>();
const parked = new Map<string, Map<string, unknown>>();
const emailKey = (email: string) => email.trim().toLowerCase();

/** Register a store whose state belongs to the signed-in account. */
export function keepWithAccount<S>(
  key: string,
  save: () => S,
  restore: (snapshot: S) => void,
): void {
  keepers.set(key, {
    save,
    restore: restore as (snapshot: unknown) => void,
  });
}

/** Logg ut: a new account with an e-mail is kept for a later Logg inn. */
export function parkNewAccount(email: string): void {
  const key = emailKey(email);
  if (!isNewAccount() || !key) return;
  const snapshot = new Map<string, unknown>();
  for (const [name, keeper] of keepers) snapshot.set(name, keeper.save());
  parked.set(key, snapshot);
}

/** Logg inn: the parked account for this e-mail comes back. Returns false
 *  (and changes nothing) for an e-mail no new account was made with. */
export function restoreParkedAccount(email: string): boolean {
  const snapshot = parked.get(emailKey(email));
  if (!snapshot) return false;
  store.setState({ fresh: true });
  for (const [name, keeper] of keepers)
    if (snapshot.has(name)) keeper.restore(snapshot.get(name));
  return true;
}

/** Tests: forget every parked account. */
export function resetParkedAccounts(): void {
  parked.clear();
}

/** The viewer's own history: the fixture person's, or nothing for a new
 *  account. Read this instead of `profile.followerIds`, `profile.plans` … */
export function viewer(): Viewer {
  return store.getState().fresh ? EMPTY : profile;
}

/** The same, re-rendering when a new account starts. */
export function useViewer(): Viewer {
  return useIsNewAccount() ? EMPTY : profile;
}
