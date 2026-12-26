// Gruppe-sveip's lobby choices as the map's filters (controls review
// 2026-12-24, item 5: the chips and «Tid tilgjengelig» were shown but never
// applied). The deck runs through the same `applyExperienceFilters` as the
// map and Sveip, so a choice keeps what it says and nothing is scored.
import {
  applyExperienceFilters,
  DEFAULT_FILTERS,
  DEFAULT_GUESTS,
  type MapFilters,
} from "@/components/map/services/mapFilters";
import type { MockExperience } from "@/fixtures";
import type { Origin } from "@/lib/origin";

export const GROUP_FILTERS = ["Rolig", "Kreativt", "Utendørs", "Mat"] as const;
export const GROUP_TIMES = ["1–2 timer", "Hele kvelden", "Hele dagen"] as const;

export type GroupFilter = (typeof GROUP_FILTERS)[number];
export type GroupTime = (typeof GROUP_TIMES)[number];

/** The lobby's choices as MapFilters. «Rolig» is the experiences' vibe; the
 *  other chips are Filtre's categories (OR, as in Kategori). «1–2 timer»
 *  caps the length at two hours, «Hele kvelden» keeps what starts in the
 *  evening, «Hele dagen» sets no limit. */
export function groupMapFilters(
  filters: readonly string[],
  time: string | null,
): MapFilters {
  const categories: MapFilters["categories"] = [];
  if (filters.includes("Kreativt")) categories.push("kreativt");
  if (filters.includes("Utendørs")) categories.push("natur");
  if (filters.includes("Mat")) categories.push("mat");
  return {
    ...DEFAULT_FILTERS,
    categories,
    vibes: filters.includes("Rolig") ? ["Rolig"] : [],
    durationMaxMin: time === "1–2 timer" ? 120 : DEFAULT_FILTERS.durationMaxMin,
    timeOfDay: time === "Hele kvelden" ? ["kveld"] : [],
  };
}

/** The group's deck: the experiences the lobby's choices keep, with room
 *  for the whole party (you and the friends invited), as Filtre's Hvem
 *  counts it (emulator walk 2026-12-26: the group matched on a full
 *  Naturvin-smaking it could not join). */
export function groupDeckExperiences(
  all: MockExperience[],
  filters: readonly string[],
  time: string | null,
  origin?: Origin,
  party = 1,
): MockExperience[] {
  return applyExperienceFilters(
    all,
    "",
    {
      ...groupMapFilters(filters, time),
      guests: { ...DEFAULT_GUESTS, adults: party },
    },
    origin,
  );
}
