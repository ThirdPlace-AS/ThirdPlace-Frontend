import { isHostedByMe } from "@/fixtures/created";
import { ownedBusinesses } from "@/lib/ownedBusinesses";
import { experiences, type MockExperience } from "@/fixtures";

/**
 * The business's own experiences for Arbeidsflate's I dag and Kalender
 * (review 2026-11-18 #18, founder: "at its own places"): those held at, or
 * organised by, a place one of the owned businesses runs, plus what was
 * published in Legg til this session. Before, every non-catalogue
 * experience counted, other hosts' too.
 */
export function ownExperiences(): MockExperience[] {
  const places = new Set(
    // The places this person's businesses run (0638: a new account runs
    // only the one it set up, which runs no place yet).
    ownedBusinesses()
      .map((b) => b.placeId)
      .filter(Boolean),
  );
  return experiences.filter(
    (e) =>
      isHostedByMe(e.id) ||
      (!!e.placeId && places.has(e.placeId)) ||
      (!!e.organizerPlaceId && places.has(e.organizerPlaceId)),
  );
}
