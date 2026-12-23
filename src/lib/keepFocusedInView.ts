import {
  TextInput,
  type HostInstance,
  type ScrollViewInstance,
} from "react-native";

// Room left above the focused field, and under it: enough for the helper
// or counter line under an Input (W5: «0/280» stayed under the footer).
const MARGIN = 16;
const BELOW = 44;

/**
 * Scroll the focused field back into view after its scroll view got shorter.
 * Edge-to-edge Android does not resize for the keyboard: KeyboardAvoider pads
 * the page frame by frame, so the scroll view shrinks after the field took
 * focus and Android's own scroll-to-focused never sees it (walk 2026-12-23
 * W5: the wizard's Beskrivelse sat under the keyboard and the footer).
 * Call it from the scroll view's onLayout when its height went down;
 * `viewportH` is the new height, `scrollY` the current offset.
 */
export function keepFocusedInView(
  scroll: ScrollViewInstance | null,
  viewportH: number,
  scrollY: number,
) {
  const input = TextInput.State.currentlyFocusedInput();
  const inner = scroll?.getInnerViewRef();
  if (!scroll || !input || !inner) return;
  (input as HostInstance).measureLayout(
    inner,
    (_x, y, _w, h) => {
      const bottom = y + h + BELOW;
      if (bottom <= scrollY + viewportH) return;
      scroll.scrollTo({
        // A field taller than the view keeps its top in view.
        y: Math.max(0, Math.min(y - MARGIN, bottom - viewportH)),
        animated: false,
      });
    },
    // Not inside this scroll view (another page's field): leave it.
    () => {},
  );
}
