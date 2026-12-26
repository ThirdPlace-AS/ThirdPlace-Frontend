import { NativeModules } from "react-native";
import { createStore, useStore } from "zustand";

// Whether the phone has a network (info walk 2026-12-26 follow-up: no screen
// could say «you are offline»). One store, so the banner and the screens that
// load read the same answer.
//
// Two inputs: the phone's own reading from NetInfo (`watchNetwork`, started
// once by the root layout's OfflineBanner), and the dev switch on
// `thirdplace://_sandbox/simulate` (`setOnline`), which can force «offline»
// on top of a working network. The app is online when the phone says so and
// the switch does not say otherwise. NetInfo is required lazily and guarded:
// a dev client built before it was added has no native module, and then the
// reading stays «online» (the switch still works).

type State = { phone: boolean; simulatedOffline: boolean };
const store = createStore(
  (): State => ({ phone: true, simulatedOffline: false }),
);
const selectOnline = (s: State) => s.phone && !s.simulatedOffline;

/** The sandbox switch (and tests): force offline, or let the phone decide. */
export function setOnline(online: boolean) {
  if (store.getState().simulatedOffline !== !online)
    store.setState({ simulatedOffline: !online });
}

/** The phone's own reading. Unknown (null) counts as online, so a slow first
 *  reading never flashes «Ingen internettforbindelse». */
export function setPhoneReading(
  isConnected: boolean | null,
  isInternetReachable: boolean | null,
) {
  const phone = isConnected !== false && isInternetReachable !== false;
  if (store.getState().phone !== phone) store.setState({ phone });
}

export function isOnline(): boolean {
  return selectOnline(store.getState());
}

export function useOnline(): boolean {
  return useStore(store, selectOnline);
}

type NetInfoState = {
  isConnected: boolean | null;
  isInternetReachable: boolean | null;
};

/** Follows the phone's network from NetInfo; returns the unsubscribe. A no-op
 *  where the native module is missing (an older dev client, tests). */
export function watchNetwork(): () => void {
  // No native module (a dev client built before NetInfo was added): leave
  // the reading at «online». Requiring the package there starts native reads
  // that reject in the background.
  if (!NativeModules.RNCNetInfo) return () => {};
  try {
    // Lazy, guarded native require (interop boundary, as in src/lib/haptics.ts).
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod: any = require("@react-native-community/netinfo");
    const NetInfo = mod.default ?? mod;
    const unsubscribe: unknown = NetInfo.addEventListener((s: NetInfoState) =>
      setPhoneReading(s.isConnected, s.isInternetReachable),
    );
    return typeof unsubscribe === "function"
      ? (unsubscribe as () => void)
      : () => {};
  } catch {
    return () => {};
  }
}
