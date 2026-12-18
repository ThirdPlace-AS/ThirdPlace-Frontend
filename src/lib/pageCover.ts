import { useSegments } from "expo-router";
import { useEffect, useState } from "react";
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

/** Søk has been drawn over the tabs by then (it opens without an animation
 *  since 0607; 450 ms was its fade, 0595). */
export const SEARCH_COVER_MS = 450;

/**
 * Søk (a transparent modal over the tabs, 0590) has covered them.
 * The tab bar goes see-through then (0595), and the map and the tab buttons
 * leave the screen reader's tree, or TalkBack could still reach the map under
 * Søk (user 2026-11-29, 0617). Only after the fade: flipping it at once drew
 * one white map frame (0590).
 */
export function useSearchCovers(): boolean {
  const segments = useSegments() as string[];
  const over = segments[0] === "search";
  const [done, setDone] = useState(false);
  const [last, setLast] = useState(over);
  if (last !== over) {
    setLast(over);
    setDone(false);
  }
  useEffect(() => {
    if (!over) return;
    const t = setTimeout(() => setDone(true), SEARCH_COVER_MS);
    return () => clearTimeout(t);
  }, [over]);
  return over && done;
}
