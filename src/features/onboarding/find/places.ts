// The lookups behind Steder, Utvalget, Interesser and «Her er noen steder»
// (prototype v69: nearPlaces, stackItems, pickerSections, payoff). Pure and
// plain: nothing is ranked or scored, every list is the catalogue's own
// places nearest the origin first. The origin is the area picked on Område,
// or the app's default centre (no position is asked during onboarding), so a
// distance is shown only with an area.
import { MARKER_LABEL } from "@/components/map/services/markerCategory";
import { MAP_CENTER, places, type MockPlace } from "@/fixtures";
import {
  DESIGN_INTEREST_IDS,
  INTEREST_CATEGORIES,
  INTERESTS,
  interestById,
  interestWords,
  interestsInCategory,
  type Interest,
  type InterestCategory,
} from "@/fixtures/catalog/interests";
import type { LibraryKey } from "@/fixtures/images";
import { foldNb } from "@/lib/foldNb";
import { distanceFromOrigin, type Origin } from "@/lib/origin";

import { onbArea } from "../steps/area";

/** Steder's eight kinds: Filtre's Kategori, in its order, with the tile's photo
 *  (the prototype's kinds.js). */
export const KINDS: readonly {
  key: InterestCategory;
  label: string;
  photo: LibraryKey;
}[] = INTEREST_CATEGORIES.map((key) => ({
  key,
  label: MARKER_LABEL[key],
  photo: kindPhoto(key),
}));

// Photos no place has as its cover, so «Her er noen steder» and the stack
// do not show the tile's photo again under a place's name (phone walk
// 2026-12-26: the Kafé and Natur tiles came back as two places' covers, and
// Bøker og kultur showed a concert).
function kindPhoto(k: InterestCategory): LibraryKey {
  switch (k) {
    case "kafe":
      return "kaffe-2";
    case "mat":
      return "mat-4";
    case "sosialt":
      return "brettspill-3";
    case "natur":
      return "friluftsliv-3";
    case "trening":
      return "klatring-3";
    case "kultur":
      return "litteratur-4";
    case "kreativt":
      return "keramikk-5";
    case "velvaere":
      // A sauna, no bottle in view: bading-1's pier had one, which read as
      // drinking, not wellness (onboarding walk 2026-12-21).
      return "badstue-2";
  }
}

const isKind = (k: string): k is InterestCategory =>
  (INTEREST_CATEGORIES as readonly string[]).includes(k);

/** The kinds picked first, in the order picked, then the rest. */
export function kindOrder(kinds: readonly string[]): InterestCategory[] {
  const picked = kinds.filter(isKind);
  return [...picked, ...INTEREST_CATEGORIES.filter((k) => !picked.includes(k))];
}

/** Where distances run from: the area picked, else the default centre. */
export function findOrigin(area: string | null): Origin {
  const a = onbArea(area);
  return a
    ? { coord: a.coord, source: "area" }
    : { coord: MAP_CENTER, source: "default" };
}

type Near = { place: MockPlace; d: number };
const nearCache = new Map<string, Map<string, Near[]>>();

/** Every business and organisation by interest, nearest the origin first. */
export function nearPlaces(origin: Origin): Map<string, Near[]> {
  const key = origin.coord.join(",");
  const hit = nearCache.get(key);
  if (hit && hit.size) return hit;
  const byInt = new Map<string, Near[]>();
  for (const place of places) {
    if (place.kind !== "bedrift" && place.kind !== "organisasjon") continue;
    const l = byInt.get(place.interestId) ?? [];
    l.push({ place, d: distanceFromOrigin(place.coord, origin) });
    byInt.set(place.interestId, l);
  }
  for (const l of byInt.values()) l.sort((a, b) => a.d - b.d);
  nearCache.set(key, byInt);
  return byInt;
}

/** The stack is always five cards (round 54). */
export const STACK_SIZE = 5;

/**
 * The stack's places: round robin over the kinds in the order picked (the
 * kinds not picked fill up when they hold fewer than five); per kind, one
 * place per interest, the nearest of each, nearest first.
 */
export function stackItems(
  kinds: readonly string[],
  origin: Origin,
): MockPlace[] {
  const byInt = nearPlaces(origin);
  const order = kindOrder(kinds);
  const lists = order.map((k) =>
    [...byInt]
      .filter(([i]) => interestById(i)?.category === k)
      .map(([, l]) => l[0])
      .filter((x): x is Near => !!x)
      .sort((a, b) => a.d - b.d),
  );
  const out: MockPlace[] = [];
  const roundRobin = (group: (Near | undefined)[][]) => {
    for (let r = 0; out.length < STACK_SIZE && group.some((l) => l[r]); r++)
      for (const l of group) {
        const c = l[r];
        if (c && out.length < STACK_SIZE) out.push(c.place);
      }
  };
  // The kinds picked go round first; the rest only fill up. One round over
  // all eight put three kinds not picked into a stack of five when two were
  // picked (onboarding walk 2026-12-24, spec O68).
  const picked = kinds.filter(isKind).length;
  roundRobin(lists.slice(0, picked));
  roundRobin(lists.slice(picked));
  return out;
}

/**
 * «Her er noen steder»: for each pick, that interest's business or
 * organisation nearest the origin that the stack did not show; then the
 * five nearest of those, nearest first (emulator walk 2026-12-26: in the
 * order picked, a bakery 17 km away topped the list above places 1 km off).
 */
export function payoff(
  picks: readonly string[],
  kinds: readonly string[],
  origin: Origin,
): { place: MockPlace; interest: Interest }[] {
  const byInt = nearPlaces(origin);
  const taken = new Set(stackItems(kinds, origin).map((p) => p.id));
  const rows: { place: MockPlace; interest: Interest; d: number }[] = [];
  for (const id of picks) {
    const interest = interestById(id);
    const c = (byInt.get(id) ?? []).find((x) => !taken.has(x.place.id));
    if (!interest || !c) continue;
    taken.add(c.place.id);
    rows.push({ place: c.place, interest, d: c.d });
  }
  return rows
    .sort((a, b) => a.d - b.d)
    .slice(0, 5)
    .map(({ place, interest }) => ({ place, interest }));
}

// ---------- Interesser ----------

const fold = foldNb;

/** The interests a search names (a name or an older one), or null when empty. */
export function interestMatches(q: string): Interest[] | null {
  const f = fold(q.trim());
  if (!f) return null;
  return (INTERESTS as readonly Interest[]).filter((i) =>
    interestWords(i.id).some((w) => fold(w).includes(f)),
  );
}

export type PickerSection = {
  kind: InterestCategory;
  title: string;
  items: Interest[];
  open: boolean;
};

const DESIGN_RANK = new Map<string, number>(
  DESIGN_INTEREST_IDS.map((id, i) => [id, i]),
);

/**
 * All 84 by kind: the kinds picked on Steder first, in the order picked, then
 * the rest; in each kind the design's interests first. Open: a kind picked
 * on Steder, every kind with `allCats` (Interesser passes true since walk
 * 2026-12-12 S1), and any that holds a
 * pick (a pick is never hidden).
 */
export function pickerSections(
  kinds: readonly string[],
  picks: readonly string[],
  allCats: boolean,
): PickerSection[] {
  return kindOrder(kinds).map((kind) => {
    const all = interestsInCategory(kind);
    const items = [
      ...all
        .filter((i) => DESIGN_RANK.has(i.id))
        .sort((a, b) => DESIGN_RANK.get(a.id)! - DESIGN_RANK.get(b.id)!),
      ...all.filter((i) => !DESIGN_RANK.has(i.id)),
    ];
    return {
      kind,
      title: MARKER_LABEL[kind],
      items,
      open:
        allCats ||
        kinds.includes(kind) ||
        items.some((i) => picks.includes(i.id)),
    };
  });
}
