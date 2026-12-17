// Kinds of place for Legg til → Sted (Add critique 2026-12-16, slice 6):
// «Flere kategorier» offered interests (Jazz, Løping), which are not places.
// A place's kind comes from the kinds the catalogue's businesses and city
// spaces already use (Bakeri, Galleri, Park, Torg …), not an invented list;
// an organisation (a club) is not a place someone suggests, so its kinds stay
// out. Fixture data only (BLOCKED_CONTRACT_GAP: no place-category contract).
import { places } from "@/fixtures";

/** The six tiles on Om stedet. */
export const PLACE_CATEGORIES = [
  "Kafé",
  "Bar",
  "Restaurant",
  "Park",
  "Galleri",
  "Verksted",
] as const;

let cache: { length: number; kinds: string[] } | null = null;

/** Every kind of place in the catalogue, A–Å, the six tiles included. */
export function placeKinds(): string[] {
  if (cache && cache.length === places.length) return cache.kinds;
  const set = new Set<string>(PLACE_CATEGORIES);
  for (const p of places) {
    if (p.kind === "organisasjon" || !p.category) continue;
    set.add(p.category);
  }
  const kinds = [...set].sort((a, b) => a.localeCompare(b, "nb"));
  cache = { length: places.length, kinds };
  return kinds;
}
