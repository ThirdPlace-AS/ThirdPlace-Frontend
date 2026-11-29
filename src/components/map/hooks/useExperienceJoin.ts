import { useCallback } from "react";
import { createStore, useStore } from "zustand";

import { useIsNewAccount } from "@/lib/newAccount";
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

export function useExperienceJoin(id: string, initial: JoinState) {
  // Only this experience's entry: a join elsewhere does not re-render it.
  // The demo person's joins are not a new account's (0637).
  const fresh = useIsNewAccount();
  const base = fresh && initial !== "none" ? "none" : initial;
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
