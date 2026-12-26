import { useCallback } from "react";
import { createStore, useStore } from "zustand";

import { keepWithAccount, useIsNewAccount, useViewer } from "@/lib/newAccount";
import { cancelReminders } from "@/lib/reminders";

// In-memory join state per experience. BLOCKED_CONTRACT_GAP: there is no
// attendance backend; a reload clears this. Shared so the detail sheet's
// pinned "Bli med" bar (PDF p6) and the detail content (count) agree.
export type JoinState = "none" | "joined" | "waitlisted";

type State = { states: Readonly<Record<string, JoinState>> };
const store = createStore((): State => ({ states: {} }));

/** Test helper: forget every local join. */
export function resetExperienceJoins() {
  store.setState({ states: {} });
}

const selectStates = (s: State) => s.states;

/** Every join, waitlist and leave made this session (experience id → state),
 *  for Mine planer and the profile (J1, phone review 2026-12-15). */
export function useJoinStates(): Readonly<Record<string, JoinState>> {
  return useStore(store, selectStates);
}

export function useExperienceJoin(id: string, initial: JoinState) {
  // Only this experience's entry: a join elsewhere does not re-render it.
  // The demo person's joins are not a new account's (0637).
  const fresh = useIsNewAccount();
  // The account's own plans count as joined too, so the page agrees with
  // Mine planer and Neste plan (walk 2026-12-24: Morgenkaffe offered «Bli
  // med» while Profil listed it as the next plan).
  const { plans } = useViewer();
  const plan = plans.find((p) => p.experienceId === id)?.state;
  const planned: JoinState | undefined =
    plan === "upcoming"
      ? "joined"
      : plan === "waitlisted"
        ? "waitlisted"
        : undefined;
  const base = fresh && initial !== "none" ? "none" : (planned ?? initial);
  const state = useStore(store, (s) => s.states[id]) ?? base;
  const set = useCallback(
    (next: JoinState) => {
      store.setState({ states: { ...store.getState().states, [id]: next } });
      // Left: its reminders go too (D4).
      if (next === "none") void cancelReminders(id);
    },
    [id],
  );
  return [state, set] as const;
}

// Kept with a new account across Logg ut (R1, src/lib/newAccount.ts).
keepWithAccount(
  "experienceJoins",
  () => store.getState(),
  (s) => store.setState(s, true),
);
