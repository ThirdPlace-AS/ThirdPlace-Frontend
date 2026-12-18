// A pin tap's loading state (user 2026-11-28, 0583: "there need to be a
// loading state when the map pins are clicked so it's not just nothing before
// the map update"). The selection's render (map screen, the page sheet's
// header and gallery) kept the JS thread about 0.4 s on the emulator before
// anything but the pin's ring moved. The waiting page sheet (0384) registers
// here; the map screen calls preOpenSheet() from the press, before it sets
// the selection, so the sheet starts sliding up on the UI thread at once with
// its skeleton peek, and the content takes the skeleton's place when it has
// mounted. Nothing waits on it: no minimum time.

let opener: (() => void) | null = null;

/** The waiting page sheet: how to start opening it. */
export function registerSheetPreOpen(fn: () => void) {
  opener = fn;
  return () => {
    if (opener === fn) opener = null;
  };
}

/** A pin tap on a place or an experience: start the sheet sliding up now. */
export function preOpenSheet() {
  opener?.();
}
