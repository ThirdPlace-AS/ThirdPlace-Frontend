// The Filtre sections the onboarding's answers pre-set (user 2026-12-02:
// «Pre-set existing filters»; v69: Tid på dagen, Språk som tilbys,
// Tilgjengelighetsfunksjoner and Mat). Onboarding leaves them here when the
// account is made; the map reads them once, when its filters are first set
// up (useMapFilters' initializer), and clears them once mounted. In memory
// only, like the other demo stores: nothing about the account is kept on the
// device.
import type { MapFilters } from "@/components/map/services/mapFilters";

export type FilterPreset = Pick<
  MapFilters,
  "timeOfDay" | "languages" | "accessibility" | "diet"
>;

let pending: FilterPreset | null = null;

/** Onboarding's finish: the answers' pre-sets for the map to start with. */
export function setPendingPreset(p: FilterPreset | null) {
  const empty =
    !p ||
    (p.timeOfDay.length === 0 &&
      p.languages.length === 0 &&
      p.accessibility.length === 0 &&
      p.diet.length === 0);
  pending = empty ? null : p;
}

/** Read without clearing (an initializer may run twice in development). */
export function peekPendingPreset(): FilterPreset | null {
  return pending;
}

/** The map has started with it: later mounts start plain. */
export function clearPendingPreset() {
  pending = null;
}
