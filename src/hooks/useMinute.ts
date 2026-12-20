import { useSyncExternalStore } from "react";
import { AppState, type AppStateStatus } from "react-native";

// The current minute, for lists that say what is open or on now (whole-app
// review 2026-12-19, Map #5: Live, Åpent and «Åpent nå» read the clock once
// and kept that answer until something else changed). One timer for every
// reader, started with the first and stopped with the last; it ticks on
// the minute and again when the app comes back to the front.

let minute = Math.floor(Date.now() / 60_000);
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;
let appSub: { remove: () => void } | null = null;

function update() {
  const now = Math.floor(Date.now() / 60_000);
  if (now === minute) return;
  minute = now;
  for (const l of listeners) l();
}

function schedule() {
  // To the next whole minute, so «Åpent» turns at :00 rather than up to a
  // minute late.
  const wait = 60_000 - (Date.now() % 60_000) + 50;
  timer = setTimeout(() => {
    update();
    schedule();
  }, wait);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    update();
    schedule();
    appSub = AppState.addEventListener("change", (s: AppStateStatus) => {
      if (s === "active") update();
    });
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      if (timer) clearTimeout(timer);
      timer = null;
      appSub?.remove();
      appSub = null;
    }
  };
}

const getMinute = () => minute;

/** Minutes since 1970; changes once a minute while anything reads it. Put
 *  it in a memo's dependencies to recompute with the clock. */
export function useMinute(): number {
  return useSyncExternalStore(subscribe, getMinute, getMinute);
}
