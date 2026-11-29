import { useMemo } from "react";

import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { interestForLabel } from "@/fixtures/catalog/interests";
import { useMyProfile } from "@/lib/myProfile";

// The interests the person picked (onboarding "Hva liker du?", Rediger
// profil), as catalogue ids. Founder 2026-11-29 (D3, onboarding report R1):
// For deg and Sveip's For deg list what matches one of these first, nearest
// first inside each group; nothing is hidden and nothing is scored. Skipped
// interests are unknown, not "not interested". A guest has picked none.
// BLOCKED_NOT_V22_CERTIFIED: a plain filter-sort, not a ranking formula; the
// backend's ranking replaces it.

const NONE: ReadonlySet<string> = new Set();

/** Catalogue ids for interest labels (older labels resolve too). */
export function likedInterestIds(
  labels: readonly string[],
): ReadonlySet<string> {
  const ids = new Set<string>();
  for (const l of labels) {
    const i = interestForLabel(l);
    if (i) ids.add(i.id);
  }
  return ids.size ? ids : NONE;
}

/** The liked ids, following the profile; empty for a guest. */
export function useLikedInterests(): ReadonlySet<string> {
  const { isGuest } = useGuestMode();
  const { interests } = useMyProfile();
  return useMemo(
    () => (isGuest ? NONE : likedInterestIds(interests)),
    [isGuest, interests],
  );
}
