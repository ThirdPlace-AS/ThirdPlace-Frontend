import { createStore, useStore } from "zustand";

// Whether the map's page sheet fills the screen (0580). The page lives in the
// root portal and covers the tab bar, but TalkBack still read Kart, Sveip,
// Legg til, Chat and Profil before the page's own top bar; the tab layout
// reads this to take its buttons out of the screen reader's way.
type State = { covered: boolean };
const store = createStore<State>(() => ({ covered: false }));

export function setPageCovers(covered: boolean) {
  if (store.getState().covered !== covered) store.setState({ covered });
}

export function usePageCovers(): boolean {
  return useStore(store, (s) => s.covered);
}
