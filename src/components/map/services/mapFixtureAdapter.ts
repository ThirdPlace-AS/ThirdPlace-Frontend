// Adapts MOCK fixtures into DiscoveryItems per discovery mode. Pure + deterministic
// so it is unit-testable and safe. NO backend, NO ranking contract: "trending" is
// a demo sort by mock review count, "For You" / "Friends" are non-personalized
// demo shells (flagged `demo`); For You only lists picked interests first
// (D3, 2026-11-29: a plain sort). See docs/map/MAP_BLOCKERS.md.
//
// Founder (2026-11-06): every place and experience shows on the map. For deg,
// Utforsk, Trending and Lagret list places AND experiences; Live stays
// experiences only. Experience pins sit at their meeting point.
//
// Phase 19 (founder 2026-11-08): every list is nearest first, places and
// experiences mixed, measured from the person (src/lib/origin.ts); Trending
// keeps the most-reviewed first and a chosen rating sort (Sorter) wins.

import {
  areaFor,
  experiences,
  places as allPlaces,
  ratingOf,
  reviewsForExperience,
  type MockExperience,
  type MockPlace,
  type TimeWindow,
  placeRating,
} from "@/fixtures";

import {
  type DiscoveryItem,
  type DiscoveryMode,
  markerId,
  type ModeResult,
} from "../types/mapPresentation";

import {
  applyExperienceFilters,
  applyFilters,
  type MapFilters,
  type RatingSort,
} from "./mapFilters";
import { experienceMatchesQuery } from "./mapSearch";
import { goingLine, isFull } from "@/lib/going";
import { interestById } from "@/fixtures/catalog/interests";
import { distanceMeters, formatDistance } from "@/lib/distance";
import { isPlaceOpen } from "@/lib/openingHours";
import { getOrigin, type Origin } from "@/lib/origin";
import { whenLabel } from "@/lib/whenLabel";

import { liveLabel, liveMoment } from "./liveNow";

import {
  experienceType,
  experienceKindLabel,
  placeTypeLabel,
} from "./itemType";

// Each value is worked out once per item (speed pass 0347: the area lookup,
// the opening hours and the rating used to run twice), at one moment per run.
function placeToItem(
  p: MockPlace,
  origin: Origin,
  now: Date = new Date(),
): DiscoveryItem {
  const distanceM = distanceMeters(origin.coord, p.coord);
  const typeLabel = placeTypeLabel(p);
  const area = areaFor(p.coord).name;
  const open = isPlaceOpen(p, now);
  const rating = placeRating(p.id);
  return {
    markerId: markerId("place", p.id),
    kind: "place",
    id: p.id,
    coord: p.coord,
    category: p.category,
    title: p.name,
    // Phase 19: "Buldresenter · Sandvika · 12 km" (a business's or city
    // space's own kind; "Organisasjon" for a club), the distance measured from
    // the person (src/lib/origin.ts), not typed in.
    subtitle: `${typeLabel} · ${area} · ${formatDistance(distanceM)}`,
    distanceM,
    type: p.kind,
    typeLabel,
    area,
    interestId: p.interestId,
    meta: `${"kr".repeat(p.priceLevel)} · ${open ? "Åpent" : "Stengt"}`,
    openNow: open,
    rating: rating.score,
    reviewCount: rating.count,
    tags: p.vibes,
  };
}

function experienceToItem(
  e: MockExperience,
  origin: Origin,
  now: Date = new Date(),
  // Live's own wording («Pågår til 11:30», «Om 40 min»), M5.
  live?: string,
): DiscoveryItem {
  const reviews = reviewsForExperience(e.id);
  const kindLabel = experienceKindLabel(e);
  const area = areaFor(e.meetingPoint.coord).name;
  // One date wording on the card and in its label (M2, phone review
  // 2026-12-15: the card said the fixture's «Ons 09:00», its label
  // «I morgen 09:00»).
  const when = live ?? whenLabel(e, now);
  return {
    markerId: markerId("experience", e.id),
    kind: "experience",
    id: e.id,
    coord: e.meetingPoint.coord,
    // Measured to the meeting point, like the pin (Phase 19).
    distanceM: distanceMeters(origin.coord, e.meetingPoint.coord),
    // Rating and count come from the experience's review list (as on its page).
    rating: ratingOf(reviews).score,
    reviewCount: reviews.length,
    category: "Opplevelse",
    title: e.title,
    // "Klatring · Lillestrøm · Lør 12:00": its activity (2026-11-09).
    subtitle: `${kindLabel} · ${area} · ${when}`,
    when,
    price: e.priceNok ? `${e.priceNok} kr` : "Gratis",
    type: experienceType(e),
    typeLabel: kindLabel,
    area,
    interestId: e.interestId,
    // Who is going (Phase 16): "5 skal · 3 plasser igjen"; the browse card
    // draws it live with the faces (GoingLine).
    meta: goingLine(e),
    tags: e.tags,
    full: isFull(e),
  };
}

// Open to join (Venner lists these).
const isOpen = (e: MockExperience) =>
  e.status === "open" || e.status === "waitlist";
// Live (M5): open, and running now or starting within the next hours
// (liveNow.ts), not every open experience whatever its day.
const isLive = (e: MockExperience, now: Date) =>
  isOpen(e) && liveMoment(e, now) !== null;
const isBookable = (e: MockExperience) => e.status !== "cancelled";

// Matches an experience against free text using the SAME matcher as the overlay
// search (title/host/tags), plus the literal "Opplevelse" category so typing the
// category still matches. Empty query matches all.
function experienceMatchesText(e: MockExperience, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (q === "") return true;
  return experienceMatchesQuery(e, q) || "opplevelse".includes(q);
}

export type AdapterInput = {
  mode: DiscoveryMode;
  // Places already narrowed by search + filters on the screen.
  places: MockPlace[];
  query: string;
  // markerIds the user has saved this session (in-memory demo).
  savedIds: readonly string[];
  // Time window filter (applies to experiences). null = any.
  time?: TimeWindow | null;
  // Only experiences with free spots (capacity - going > 0). Applies to
  // experiences. false = no constraint.
  hasSpots?: boolean;
  // The full filter set: experiences then go through the same facets as the
  // places (applyExperienceFilters); time/hasSpots above are then ignored.
  filters?: MapFilters;
  // Where distances are measured from (Phase 19); defaults to the current
  // origin (the phone, a picked area or Grünerløkka).
  origin?: Origin;
  // The interests the person picked (catalogue ids): For deg lists what
  // matches one first (founder 2026-11-29, D3). Empty for a guest.
  liked?: ReadonlySet<string>;
  // The moment Live and the opening hours are worked out for; tests pin it.
  now?: Date;
};

/** The list's order (Phase 19, founder 2026-11-08), set once after places
 *  and experiences are mixed: a chosen rating sort (Sorter) wins, then
 *  Trending's most-reviewed first, else nearest first. For deg without a
 *  rating sort lists what matches a picked interest first, then the rest,
 *  each group nearest first (founder 2026-11-29, D3: a plain sort, nothing
 *  hidden or scored). Ties go to the nearer item, then keep the fixture
 *  order. Returns a new array. */
export function orderItems(
  items: readonly DiscoveryItem[],
  mode: DiscoveryMode,
  ratingSort: RatingSort | null,
  liked?: ReadonlySet<string>,
): DiscoveryItem[] {
  const dist = (i: DiscoveryItem) => i.distanceM ?? Infinity;
  const nearest = (a: DiscoveryItem, b: DiscoveryItem) => dist(a) - dist(b);
  const byInterest =
    mode === "forYou" && !ratingSort && liked && liked.size > 0;
  const unmatched = (i: DiscoveryItem) =>
    i.interestId && liked?.has(i.interestId) ? 0 : 1;
  const nearer = byInterest
    ? (a: DiscoveryItem, b: DiscoveryItem) =>
        unmatched(a) - unmatched(b) || nearest(a, b)
    : nearest;
  const by =
    ratingSort === "best"
      ? (a: DiscoveryItem, b: DiscoveryItem) =>
          (b.rating ?? 0) - (a.rating ?? 0) || nearest(a, b)
      : ratingSort === "most" || mode === "trending"
        ? (a: DiscoveryItem, b: DiscoveryItem) =>
            (b.reviewCount ?? 0) - (a.reviewCount ?? 0) || nearest(a, b)
        : nearer;
  // Full experiences after the open ones, whatever the order (user
  // 2026-12-26: «Full ones last»); nothing is hidden.
  const open = (i: DiscoveryItem) => (i.full ? 1 : 0);
  return items
    .map((item, i) => ({ item, i }))
    .sort(
      (x, y) => open(x.item) - open(y.item) || by(x.item, y.item) || x.i - y.i,
    )
    .map((x) => x.item);
}

// Resolves the active discovery mode into the items to show on the map + list,
// in list order (orderItems).
export function resultForMode(input: AdapterInput): ModeResult {
  const result = resolveMode(input);
  const ratingSort = input.filters?.ratingSort ?? null;
  const ordered = orderItems(result.items, input.mode, ratingSort, input.liked);
  return {
    ...result,
    items:
      input.mode === "forYou" && !ratingSort
        ? withReasons(ordered, input.liked)
        : ordered,
  };
}

/** For deg: «Du valgte Klatring» on what matches a picked interest (D3). */
function withReasons(
  items: DiscoveryItem[],
  liked: ReadonlySet<string> | undefined,
): DiscoveryItem[] {
  if (!liked || liked.size === 0) return items;
  return items.map((item) => {
    const label =
      item.interestId && liked.has(item.interestId)
        ? interestById(item.interestId)?.label
        : undefined;
    return label ? { ...item, reason: `Du valgte ${label}` } : item;
  });
}

function resolveMode({
  mode,
  places,
  query,
  savedIds,
  time = null,
  hasSpots = false,
  filters,
  origin = getOrigin(),
  now = new Date(),
}: AdapterInput): ModeResult {
  // Experiences after the same filters as the places (H5c: one pipeline
  // for the map and Sveip); without filters, the Når / Ledige plasser /
  // search filters only.
  const filteredExperiences = filterExperiences(
    query,
    time,
    hasSpots,
    filters,
    origin,
  );
  // Lagret goes through the same search and filters (below).
  if (mode === "saved")
    return savedResult(savedIds, places, filteredExperiences, origin, now);
  const placeItems = places.map((p) => placeToItem(p, origin, now));
  // Every bookable experience (not cancelled) for the modes that show all,
  // the open ones for Venner, the ones on now or soon for Live; each item
  // built once.
  const bookable = filteredExperiences.filter(isBookable);
  const allExperienceItems = bookable.map((e) =>
    experienceToItem(e, origin, now),
  );
  const openItems = allExperienceItems.filter((_, i) => isOpen(bookable[i]!));
  const liveItems =
    mode === "live"
      ? bookable.flatMap((e) => {
          const m = isOpen(e) ? liveMoment(e, now) : null;
          return m ? [experienceToItem(e, origin, now, liveLabel(m, now))] : [];
        })
      : [];

  switch (mode) {
    case "explore":
      return {
        items: [...placeItems, ...allExperienceItems],
        demo: false,
        emptyMessage: "Ingenting her i dette området. Juster søk eller filtre.",
      };

    case "trending": {
      // Demo popularity = the length of each item's MOCK review list (places
      // and experiences alike), applied in orderItems. Not a real metric.
      return {
        items: [...placeItems, ...allExperienceItems],
        demo: false,
        emptyMessage: "Ingenting trender her. Juster søk eller filtre.",
      };
    }

    case "live":
      return {
        items: liveItems,
        demo: false,
        emptyMessage: "Ingenting på gang akkurat nå eller de neste timene.",
      };

    case "forYou":
      return {
        items: [...placeItems, ...allExperienceItems],
        demo: true,
        emptyMessage: "Ingenting å vise her. Juster søk eller filtre.",
      };

    case "friends":
      return {
        items: openItems,
        demo: true,
        emptyMessage: "Ingenting å vise her. Juster søk eller filtre.",
      };
  }
}

// Experiences through the full filter set (Filtre), or without one through
// the Når / Ledige plasser / search filters only.
function filterExperiences(
  query: string,
  time: TimeWindow | null,
  hasSpots: boolean,
  filters: MapFilters | undefined,
  origin: Origin,
): MockExperience[] {
  return filters
    ? applyExperienceFilters(experiences, query, filters, origin)
    : experiences
        .filter((e) => time === null || e.day === time)
        .filter((e) => !hasSpots || e.capacity - e.going > 0)
        .filter((e) => experienceMatchesText(e, query));
}

// Saved items. A place or experience is picked by its id before an item is
// built (the list used to build all ~420 items to keep the saved few).
function savedPlaces(saved: ReadonlySet<string>): MockPlace[] {
  return allPlaces.filter((p) => saved.has(markerId("place", p.id)));
}
function savedExperiences(saved: ReadonlySet<string>): MockExperience[] {
  return experiences.filter(
    (e) => isBookable(e) && saved.has(markerId("experience", e.id)),
  );
}

// The saved places and experiences among those the search and filters let
// through. Controls review 2026-12-24 item 18 (reverses ledger 0104, where Lagret
// ignored them): the Filtre badge stayed lit while nothing it said applied,
// and the footer count, the list and the badge disagreed. The empty state
// tells "nothing saved" from "saved, but hidden by the search or filters".
function savedWithin(
  saved: ReadonlySet<string>,
  places: readonly MockPlace[],
  exps: readonly MockExperience[],
): { places: MockPlace[]; experiences: MockExperience[] } {
  return {
    places: places.filter((p) => saved.has(markerId("place", p.id))),
    experiences: exps.filter(
      (e) => isBookable(e) && saved.has(markerId("experience", e.id)),
    ),
  };
}

function savedResult(
  savedIds: readonly string[],
  places: readonly MockPlace[],
  exps: readonly MockExperience[],
  origin: Origin,
  now: Date,
): ModeResult {
  const saved = new Set(savedIds);
  const shown = savedWithin(saved, places, exps);
  const items = [
    ...shown.places.map((p) => placeToItem(p, origin, now)),
    ...shown.experiences.map((e) => experienceToItem(e, origin)),
  ];
  const anySaved =
    items.length > 0 ||
    savedPlaces(saved).length + savedExperiences(saved).length > 0;
  return {
    items,
    demo: false,
    emptyMessage: anySaved
      ? "Ingen av de lagrede passer søket eller filtrene."
      : "Du har ikke lagret noe ennå.",
    hiddenBySearch: items.length === 0 && anySaved,
  };
}

/**
 * How many items the list will show for `mode` once `filters` are applied —
 * the same pipeline the map screen runs (filters → mode rules), so the Filtre
 * footer's "Vis N resultater" always equals the list (benchmark F11). Before,
 * the footer counted places only, so Når / Ledige plasser and the experience
 * modes never changed N.
 */
export function countResults({
  mode,
  allPlaces,
  query,
  filters,
  savedIds,
  origin = getOrigin(),
  now,
}: {
  mode: DiscoveryMode;
  allPlaces: MockPlace[];
  query: string;
  filters: MapFilters;
  savedIds: readonly string[];
  origin?: Origin;
  now?: Date;
}): number {
  // Counted without building or sorting the items (speed pass 0347: the
  // footer recounts on every change in Filtre), by the same rules as
  // resolveMode.
  const exps = filterExperiences(
    query,
    filters.time,
    filters.hasSpots,
    filters,
    origin,
  );
  if (mode === "saved") {
    const shown = savedWithin(
      new Set(savedIds),
      applyFilters(allPlaces, query, filters, origin),
      exps,
    );
    return shown.places.length + shown.experiences.length;
  }
  if (mode === "live") {
    const at = now ?? new Date();
    return exps.filter((e) => isLive(e, at)).length;
  }
  if (mode === "friends") return exps.filter(isOpen).length;
  return (
    applyFilters(allPlaces, query, filters, origin).length +
    exps.filter(isBookable).length
  );
}
