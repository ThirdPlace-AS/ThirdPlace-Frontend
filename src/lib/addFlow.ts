import { createStore, useStore } from "zustand";

// Legg til's wizard is open (a kind picked, not yet sent): the tab bar
// steps aside, as Instagram's and TikTok's create screens do (phone walk
// 2026-12-20: the bar sat under every step). The chooser «Hva vil du legge
// til?» and the success page keep it. AddWizard sets this; the tabs layout
// reads it for the Legg til tab only.
type State = { open: boolean };
const store = createStore((): State => ({ open: false }));
const selectOpen = (s: State) => s.open;

export function setAddFlowOpen(open: boolean) {
  if (store.getState().open !== open) store.setState({ open });
}

export function useAddFlowOpen(): boolean {
  return useStore(store, selectOpen);
}
