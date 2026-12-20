import { useMemo, useState } from "react";

import type { MockPlace, TimeWindow } from "@/fixtures";
import type { MapFilters } from "../services/mapFilters";
import { useCreatedVersion } from "@/fixtures/created";
import { useMinute } from "@/hooks/useMinute";
import { useLikedInterests } from "@/lib/likedInterests";
import { useOrigin } from "@/lib/origin";

import { resultForMode } from "../services/mapFixtureAdapter";
import type { DiscoveryMode } from "../types/mapPresentation";

// Owns the active discovery mode and resolves it (over the already-filtered
// places + saved ids) into the items the map/list render. Default mode is
// "forYou" per the design (PDF p5). It is a non-personalized DEMO shell
// (DEMO_MODES), except that it lists picked interests first (D3: a plain
// sort, nothing scored or hidden).
export function useMapDiscovery({
  places,
  query,
  savedIds,
  time = null,
  hasSpots = false,
  filters,
  initial = "forYou",
}: {
  places: MockPlace[];
  query: string;
  savedIds: readonly string[];
  time?: TimeWindow | null;
  hasSpots?: boolean;
  /** The full filter set: experiences go through the same facets. */
  filters?: MapFilters;
  initial?: DiscoveryMode;
}) {
  const [mode, setMode] = useState<DiscoveryMode>(initial);
  // An experience published in Legg til joins the map right away.
  const created = useCreatedVersion();
  // Distances (and, from S4, the order) follow the person; the origin only
  // moves on a real move, so this doesn't recompute on GPS jitter.
  const origin = useOrigin();
  // For deg lists what matches a picked interest first (D3).
  const liked = useLikedInterests();
  // Live and Åpent follow the clock (review 2026-12-19, Map #5).
  const minute = useMinute();

  const result = useMemo(
    () =>
      resultForMode({
        mode,
        places,
        query,
        savedIds,
        time,
        hasSpots,
        filters,
        origin,
        liked,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- created: the fixture lists grew; minute: the clock moved
    [
      mode,
      places,
      query,
      savedIds,
      time,
      hasSpots,
      filters,
      created,
      origin,
      liked,
      minute,
    ],
  );

  return { mode, setMode, ...result };
}
