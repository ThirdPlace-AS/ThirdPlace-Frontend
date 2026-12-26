import { useEffect, useRef } from "react";
import { AccessibilityInfo, type TextInstance } from "react-native";

// Long enough for the new page to lay out before TalkBack or VoiceOver is
// sent to it.
const FOCUS_DELAY_MS = 300;

/**
 * Moves the screen reader to this element when it mounts, so a page that
 * swaps in place (the onboarding steps) reads its new title instead of
 * staying on the footer button (HIG review NAV-07, 0841). Only while a
 * screen reader is on.
 */
export function useFocusOnMount<T extends TextInstance = TextInstance>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => {
      AccessibilityInfo.isScreenReaderEnabled()
        .then((on) => {
          if (alive && on && ref.current)
            AccessibilityInfo.sendAccessibilityEvent(ref.current, "focus");
        })
        .catch(() => {});
    }, FOCUS_DELAY_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);
  return ref;
}
