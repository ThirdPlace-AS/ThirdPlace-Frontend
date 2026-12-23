import { useRef, useState } from "react";
import { usePreventRemove } from "expo-router/react-navigation";

// Sheets close in 200 ms; leave after that so the page does not go while its
// sheet is still on screen.
const AFTER_SHEET_MS = 240;

/**
 * Ask before a page with unsaved changes is left (Phase 18, screen
 * benchmark: Hinge's "discard changes?"). Covers the header back, Android
 * back and the iOS swipe, since all of them remove the route. The page shows
 * its own "Forkaste endringene?" sheet while `asking` is true.
 *
 * `allowLeave()` goes right before leaving on purpose (after Lagre): the
 * render that clears `dirty` has not happened yet when the page navigates.
 *
 * Leaving goes through the hook's `repeat()` / `disablePrevention()`
 * (expo-router 58): dispatching the blocked action again by hand is blocked
 * again, which looped until React gave up ("Maximum update depth").
 */
export function useConfirmLeave(dirty: boolean) {
  const [asking, setAsking] = useState(false);
  const pending = useRef<(() => void) | null>(null);
  const allowed = useRef(false);

  const disablePrevention = usePreventRemove(dirty, ({ repeat }) => {
    if (allowed.current) {
      repeat();
      return;
    }
    pending.current = repeat;
    setAsking(true);
  });

  return {
    asking,
    /** "Fortsett å redigere", or the sheet closed. */
    stay: () => {
      pending.current = null;
      setAsking(false);
    },
    /** "Forkast": leave the way the person tried to. */
    leave: () => {
      const repeat = pending.current;
      pending.current = null;
      allowed.current = true;
      setAsking(false);
      if (repeat) setTimeout(repeat, AFTER_SHEET_MS);
    },
    allowLeave: () => {
      allowed.current = true;
      disablePrevention();
    },
  };
}
