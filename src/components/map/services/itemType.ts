// What a map item is (Phase 19, founder 2026-11-08): a Bedrift, an
// Organisasjon or a Byrom (places), an Opplevelse or an Arrangement (an event,
// or a festival over several days). Shown as a label on cards, the preview
// and search rows ("Bedrift · Sandvika · 12 km") and picked in Filtre's
// "Type" group. On the map a business, a city space and an experience say
// what kind they are instead ("Buldresenter", "Park", "Klatring"). Pure.
import type { BadgeTone, IconName } from "@/components/ui";
import {
  experienceById,
  placeById,
  type MockExperience,
  type MockPlace,
} from "@/fixtures";
import { interestById } from "@/fixtures/catalog/interests";
import { formatDistance } from "@/lib/distance";

import type { DiscoveryItem } from "../types/mapPresentation";

export const ITEM_TYPES = [
  "bedrift",
  "organisasjon",
  "byrom",
  "opplevelse",
  "arrangement",
] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

export const ITEM_TYPE_LABEL: Record<ItemType, string> = {
  bedrift: "Bedrift",
  organisasjon: "Organisasjon",
  byrom: "Byrom",
  opplevelse: "Opplevelse",
  arrangement: "Arrangement",
};

/** Filtre's "Type" chips, drawn like the sheet's other groups. */
export const ITEM_TYPE_ICON: Record<ItemType, IconName> = {
  bedrift: "tp-business",
  organisasjon: "ribbon-outline",
  byrom: "map-outline",
  opplevelse: "tp-experience",
  arrangement: "calendar-outline",
};

export function experienceType(e: Pick<MockExperience, "format">): ItemType {
  return e.format === "event" ? "arrangement" : "opplevelse";
}

/** "Festival" for an event over several days, else the type's label. */
export function experienceTypeLabel(
  e: Pick<MockExperience, "format" | "days">,
): string {
  if (e.format !== "event") return ITEM_TYPE_LABEL.opplevelse;
  return (e.days ?? 1) > 1 ? "Festival" : ITEM_TYPE_LABEL.arrangement;
}

/** What an experience is on the map (user 2026-11-09: "Experiences on the
 *  map details and browse sheets should say the type of experience"): its
 *  activity, the interest's label ("Klatring", "Jazz"); a festival keeps the
 *  word ("Klatring · Festival"). Without an interest it stays Opplevelse /
 *  Arrangement / Festival. Filtre's Type group keeps those words. */
export function experienceKindLabel(
  e: Pick<MockExperience, "format" | "days" | "interestId">,
): string {
  const activity = interestById(e.interestId)?.label;
  if (!activity) return experienceTypeLabel(e);
  return e.format === "event" && (e.days ?? 1) > 1
    ? `${activity} · Festival`
    : activity;
}

/** What to call a place on the map: a city space by the kind of space it is
 *  ("Park", "Torg", "Klatrefelt"; user 2026-11-09: "should say what type of
 *  city space and not just city space") and a business by its kind of
 *  business ("Buldresenter", "Pizzeria", "Kafé"; user 2026-11-11: "it should
 *  say the business type and not just a business"). An Organisasjon keeps
 *  the word, and so does a place without a category. Filtre's Type group
 *  and search's type words still say "Bedrift" and "Byrom". */
export function placeTypeLabel(
  p: Pick<MockPlace, "kind" | "category">,
): string {
  return p.kind !== "organisasjon" && p.category
    ? p.category
    : ITEM_TYPE_LABEL[p.kind];
}

/** The type of a map item (places by kind, experiences by format). */
export function itemTypeOf(
  item: Pick<DiscoveryItem, "kind" | "id">,
): ItemType | undefined {
  if (item.kind === "place") return placeById(item.id)?.kind;
  if (item.kind === "experience") {
    const e = experienceById(item.id);
    return e ? experienceType(e) : undefined;
  }
  return undefined;
}

type CardItem = Pick<
  DiscoveryItem,
  "kind" | "type" | "typeLabel" | "when" | "openNow" | "distanceM"
>;

/** A Bedrift or Byrom card wears its opening as a badge on the photo, and its
 *  line gives the distance instead (user 2026-11-09: Bedrift first, then
 *  "city spaces should also have the same open close as the business").
 *  An Organisasjon card keeps its opening in the line. */
function opensOnPhoto(item: CardItem): boolean {
  return (
    item.kind === "place" && (item.type === "bedrift" || item.type === "byrom")
  );
}

/** The browse card's "what is it" line (founder 2026-11-08), no area:
 *  - a Bedrift or a Byrom: its kind and how far away it is ("Buldresenter ·
 *    1,2 km", from the person, the number the list is sorted by; 2026-11-09,
 *    the kind of business since 2026-11-11);
 *  - an Organisasjon: the type, how far away and its opening
 *    ("Organisasjon · 1,2 km · Åpent"; user 2026-12-26, E1: the list is
 *    sorted by a distance its cards did not show);
 *  - an experience: its activity and its time ("Klatring · Lør 10:00",
 *    a festival "Klatring · Festival · Lør 10:00"; 2026-11-09). */
export function browseCardLine(item: CardItem): string {
  if (item.kind === "experience")
    return [item.typeLabel, item.when].filter(Boolean).join(" · ");
  const distance =
    item.distanceM === undefined ? undefined : formatDistance(item.distanceM);
  const open =
    opensOnPhoto(item) || item.openNow === undefined
      ? undefined
      : item.openNow
        ? "Åpent"
        : "Stengt";
  return [item.typeLabel, distance, open].filter(Boolean).join(" · ");
}

export type OpenBadge = {
  label: "Åpent" | "Stengt";
  tone: Extract<BadgeTone, "success" | "danger">;
};

/** A Bedrift's or Byrom's opening, a solid badge on the photo's top left:
 *  green "Åpent" or red "Stengt" (2026-11-09). Null on other cards. */
export function browseCardOpenBadge(item: CardItem): OpenBadge | null {
  if (!opensOnPhoto(item) || item.openNow === undefined) return null;
  return item.openNow
    ? { label: "Åpent", tone: "success" }
    : { label: "Stengt", tone: "danger" };
}
