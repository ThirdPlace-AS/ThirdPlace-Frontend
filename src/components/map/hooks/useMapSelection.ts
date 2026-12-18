import { useCallback, useMemo, useState } from "react";

import type { SheetTarget } from "../sheetTypes";
import { type DiscoveryItem, markerId } from "../types/mapPresentation";

// Google-Maps-style selection: a single draggable detail sheet (see
// MapDetailSheet) with snap points [peek, mid, full]. Tapping a map marker opens
// the sheet at the PEEK snap (index 0, ~35%) so a slice of the detail shows right
// away; the user drags up for more. Opening from a list row / search result goes
// straight to the top snap (SNAP_FULL, 0787). `openIndex` tells the sheet which snap to
// animate to when a new target opens.
export const SNAP_PEEK = 0;
export const SNAP_MID = 1;
// A list or search pick opens the page at its top snap (M5, phone review
// 2026-12-15; Airbnb: a list card opens the listing). A group's sheet tops
// out at 92 %.
export const SNAP_FULL = 2;

// What the Android back key does on the map, from the detail-stack depth and
// whether the experience page is full screen: step back inside the sheet,
// collapse the page to the mid snap, close the sheet, or (nothing open) let
// navigation handle it. Page → 60 % → close (Phase 11 G5).
// An item picked on the /search page returns there on back, query and all
// (0469): its sheet closes in one step, page or not ("search"). So does a
// query submitted there («Vis alle N på kartet», the keyboard's search) while
// no detail is open (phone sweep 2026-11-26: back left the app).
export type MapBackAction = "back" | "collapse" | "close" | "search" | "none";
export function mapBackAction(
  stackDepth: number,
  isPage = false,
  fromSearch = false,
  queryFromSearch = false,
): MapBackAction {
  if (stackDepth > 1) return "back";
  if (stackDepth === 1) {
    if (fromSearch) return "search";
    return isPage ? "collapse" : "close";
  }
  return queryFromSearch ? "search" : "none";
}

// With no detail open, back lowers a pulled-up browse list to its peek
// instead of leaving the map or the app (0454). `index` is the sheet's
// animated index; a sliver above 0 still counts as resting at the peek.
export function browseBackCollapses(index: number, hidden: boolean): boolean {
  return !hidden && index > 0.05;
}

export function useMapSelection() {
  const [sheetStack, setSheetStack] = useState<SheetTarget[]>([]);
  const [openIndex, setOpenIndex] = useState<number>(SNAP_PEEK);
  // Bumped on every selection so the detail sheet re-snaps open EVERY time a
  // marker/row is tapped — even when the target is unchanged (e.g. re-tapping
  // the marker already in focus) or the sheet stayed mounted. Without it, the
  // open effect keyed on the target alone silently skips repeat taps.
  const [openNonce, setOpenNonce] = useState(0);

  // Marker tap: open the detail sheet at the peek snap (shows ~16% immediately).
  const selectMarker = useCallback((item: DiscoveryItem) => {
    setOpenIndex(SNAP_PEEK);
    setOpenNonce((n) => n + 1);
    setSheetStack([{ kind: item.kind, id: item.id }]);
  }, []);

  // Open a detail target directly (e.g. from a list row or search) at the mid
  // snap, skipping the peek; a link may ask for the peek instead.
  const openTarget = useCallback((t: SheetTarget, index = SNAP_MID) => {
    setOpenIndex(index);
    setOpenNonce((n) => n + 1);
    setSheetStack([t]);
  }, []);

  const push = useCallback(
    (t: SheetTarget) => setSheetStack((s) => [...s, t]),
    [],
  );
  const back = useCallback(() => setSheetStack((s) => s.slice(0, -1)), []);
  const close = useCallback(() => setSheetStack([]), []);

  // The marker currently in focus (the sheet root) — drives pin highlight + list
  // row selected state so map and list stay in sync.
  const selectedMarkerId = useMemo(() => {
    const root = sheetStack[0];
    return root ? markerId(root.kind, root.id) : null;
  }, [sheetStack]);

  // One object per selection state (speed pass review): a caller that keeps
  // the whole object in a dependency list then changes only with it.
  return useMemo(
    () => ({
      sheetStack,
      openIndex,
      openNonce,
      selectedMarkerId,
      selectMarker,
      openTarget,
      push,
      back,
      close,
    }),
    [
      sheetStack,
      openIndex,
      openNonce,
      selectedMarkerId,
      selectMarker,
      openTarget,
      push,
      back,
      close,
    ],
  );
}
