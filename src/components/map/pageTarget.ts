// Which map details open as the page sheet, and what its top bar shows
// (pure). Experiences since Phase 11 (G5, the founder's reference video);
// places of every kind since 2026-11-09 (user: "make businesses and places
// the same map details sheet as experience"). Groups and the pushed
// sub-views keep the plain sheet header.
import {
  experienceCaption,
  placeCaption,
} from "@/components/experience/experienceMeta";
import {
  experienceById,
  placeById,
  placeRating,
  ratingOf,
  reviewsForExperience,
} from "@/fixtures";
import { formatRating } from "@/lib/format";
import { isPlaceOpen } from "@/lib/openingHours";
import { distanceLabelFor, type Origin } from "@/lib/origin";
import { whenLabel } from "@/lib/whenLabel";

import { experienceKindLabel, placeTypeLabel } from "./services/itemType";
import type { SheetKind, SheetTarget } from "./sheetTypes";
import { markerId } from "./types/mapPresentation";

/** The peek's name and the facts on the line under it (M1, phone review
 *  2026-12-15: the pin-tap peek showed only the kind, so you pulled up to
 *  learn what you had tapped; Google Maps and Airbnb name it at once). After
 *  the kind come, for a place, whether it is open now and, for an experience,
 *  when it next happens; then how far it is from the origin and its rating
 *  when it has one. Null when the target is not a page. */
export function peekSummaryFor(
  t: SheetTarget | undefined,
  origin: Origin,
  now: Date = new Date(),
): { name: string; facts: string[] } | null {
  if (!t) return null;
  if (t.kind === "experience") {
    const exp = experienceById(t.id);
    if (!exp) return null;
    const { score, count } = ratingOf(reviewsForExperience(exp.id));
    return {
      name: exp.title,
      facts: [
        experienceKindLabel(exp),
        whenLabel(exp, now),
        distanceLabelFor(exp.meetingPoint.coord, origin),
        ...(count > 0 ? [`★ ${formatRating(score)}`] : []),
      ],
    };
  }
  if (t.kind === "place") {
    const place = placeById(t.id);
    if (!place) return null;
    const { score, count } = placeRating(place.id);
    return {
      name: place.name,
      facts: [
        placeTypeLabel(place),
        isPlaceOpen(place, now) ? "Åpent nå" : "Stengt nå",
        distanceLabelFor(place.coord, origin),
        ...(count > 0 ? [`★ ${formatRating(score)}`] : []),
      ],
    };
  }
  return null;
}

export function isPageKind(kind: SheetKind | undefined): boolean {
  return kind === "experience" || kind === "place";
}

/** The page sheet's top snap index (100 %: the full-screen page). */
export const PAGE_SNAP = 2;
/** animatedIndex where the page chrome starts to grow in on the way up. */
export const PAGE_FROM = 1.7;
// Within a hair of the top snap counts as the top: a drag that reaches the
// top and carries on into the content scroll never "snaps" (gorhom reports
// no index), and the sheet can rest just short of 2.
const PAGE_TOP = PAGE_SNAP - 0.02;

/** The sheet is at the top snap (full screen), read from its position. A
 *  worklet: the sheet's animated reactions call it on the UI thread. */
export function atPageTop(index: number): boolean {
  "worklet";
  return index > PAGE_TOP;
}

/** Where the sheet header has faded out and the page top bar starts to
 *  fade in (0461): both at once stacked two headers on the way up. */
export const PAGE_SWAP = 1.85;

export type PageInfo = {
  /** The small centred caption: "Sosialt · Grünerløkka", "Byrom · Kolsås". */
  caption: string;
  /** What the item is, at the top left of the sheet header (user
   *  2026-11-11: "at the top left of the details sheet it should say the
   *  type of the city space, business or experiance"): the caption's first
   *  part, from the same helpers the browse cards use ("Park", "Kafé",
   *  "Klatring"). */
  typeLabel: string;
  /** What Del shares. */
  shareMessage: string;
  /** markerId for the shared Saved store (Lagre). */
  savedKey: string;
};

/** The page top bar's caption, Del text and Lagre key; null when the target
 *  is not a page (or not found). */
export function pageInfoFor(t: SheetTarget | undefined): PageInfo | null {
  if (!t) return null;
  if (t.kind === "experience") {
    const exp = experienceById(t.id);
    return exp
      ? {
          caption: experienceCaption(exp),
          typeLabel: experienceKindLabel(exp),
          shareMessage: `${exp.title} på ThirdPlace: thirdplace.app/experience/${exp.id}`,
          savedKey: markerId("experience", exp.id),
        }
      : null;
  }
  if (t.kind === "place") {
    const place = placeById(t.id);
    return place
      ? {
          caption: placeCaption(place),
          typeLabel: placeTypeLabel(place),
          shareMessage: `${place.name} på ThirdPlace: thirdplace.app/place/${place.id}`,
          savedKey: markerId("place", place.id),
        }
      : null;
  }
  return null;
}
