import { createStore, useStore } from "zustand";

// Whether the phone has a network (info walk 2026-12-26 follow-up: no screen
// could say «you are offline»). One store, so the banner and the screens that
// load read the same answer. Nothing measures the network yet: the app has no
// endpoints, and a real reading needs a native module (NetInfo) and a new
// dev-client build. Until then the dev switch on `thirdplace://_sandbox/simulate`
// sets it; a native source later calls `setOnline` and nothing else changes.

type State = { online: boolean };
const store = createStore((): State => ({ online: true }));
const selectOnline = (s: State) => s.online;

export function setOnline(online: boolean) {
  if (store.getState().online !== online) store.setState({ online });
}

export function isOnline(): boolean {
  return store.getState().online;
}

export function useOnline(): boolean {
  return useStore(store, selectOnline);
}
