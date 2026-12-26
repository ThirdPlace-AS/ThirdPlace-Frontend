import { useCallback, useState } from "react";

import { isOnline, useOnline } from "@/lib/network";

/**
 * Whether the network was down when the current load started, for a surface
 * whose load fails without one (the map). A load that has finished stays
 * when the network drops later (review 2026-12-26: a second without signal
 * closed the map's open sheet); only the offline pill says so. Call
 * `noteLoad` as a load starts. Once the network is back the flag clears, so
 * a load that failed for want of it resolves again.
 */
export function useOfflineAtLoad(): {
  offlineAtLoad: boolean;
  noteLoad: () => void;
} {
  const online = useOnline();
  const [offlineAtLoad, setOfflineAtLoad] = useState(() => !isOnline());
  const noteLoad = useCallback(() => setOfflineAtLoad(!isOnline()), []);
  // The network coming back clears the flag in the same render (React's
  // «adjusting state when a prop changes»), not in an effect.
  const [wasOnline, setWasOnline] = useState(online);
  if (online !== wasOnline) {
    setWasOnline(online);
    if (online) setOfflineAtLoad(false);
  }
  return { offlineAtLoad, noteLoad };
}
