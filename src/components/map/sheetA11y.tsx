// TalkBack for the map's gorhom sheets (browse + detail). The library's
// defaults are English ("Bottom Sheet", "Bottom sheet handle", "Drag up or
// down to extend or minimize the bottom sheet", "Tap to close the bottom
// sheet") and its "adjustable" handle had no actions, so a screen-reader user
// heard English and could not resize the sheet. Here the container is not
// announced (its content is), the background is silent, and the handle is a
// Norwegian adjustable control: swipe up on it expands the sheet, swipe down
// collapses it, one snap at a time, and the handle says which snap it is at
// (controls review 2026-12-24, item 123: the actions jumped from end to end
// and the control had no value). Kept out of ui/Sheet.tsx so the Modal engine (and its tests)
// never load the gorhom module.
import {
  useBottomSheet,
  type BottomSheetBackgroundProps,
  type BottomSheetHandleProps,
} from "@gorhom/bottom-sheet";
import { useState } from "react";
import { View, type AccessibilityActionEvent } from "react-native";
import { runOnJS, useAnimatedReaction } from "react-native-reanimated";

import { useThemeColors } from "@/theme";

/** The map sheets' three snaps (browse and detail alike), as spoken. */
export const SNAP_NAMES = ["liten", "halv", "full"] as const;
const TOP_SNAP = SNAP_NAMES.length - 1;

/** The snap one step up or down from `at` (pure; clamped to the snaps). */
export function stepSnap(at: number, dir: "increment" | "decrement"): number {
  const from = Math.min(TOP_SNAP, Math.max(0, Math.round(at)));
  return dir === "increment"
    ? Math.min(TOP_SNAP, from + 1)
    : Math.max(0, from - 1);
}

/** Accessibility props for a gorhom handle (spread on its outer View). */
export function useSheetHandleA11y() {
  const { snapToIndex, animatedIndex } = useBottomSheet();
  // The snap the sheet rests nearest, followed only when it changes (one
  // render per snap, not per frame).
  const [at, setAt] = useState(0);
  useAnimatedReaction(
    () => Math.min(TOP_SNAP, Math.max(0, Math.round(animatedIndex.value))),
    (i, prev) => {
      if (i !== prev) runOnJS(setAt)(i);
    },
  );
  return {
    accessible: true,
    accessibilityRole: "adjustable" as const,
    accessibilityLabel: "Endre størrelse",
    accessibilityHint: "Sveip opp for å vise mer, eller ned for å vise mindre.",
    accessibilityValue: { text: SNAP_NAMES[at] },
    accessibilityActions: [
      { name: "increment", label: "Vis mer" },
      { name: "decrement", label: "Vis mindre" },
    ],
    onAccessibilityAction: (e: AccessibilityActionEvent) => {
      const name = e.nativeEvent.actionName;
      if (name !== "increment" && name !== "decrement") return;
      const next = stepSnap(animatedIndex.get(), name);
      setAt(next);
      snapToIndex(next);
    },
  };
}

// Same look as gorhom's default handle with useSheetChrome()'s indicator
// (10 px padding, 40 × 4 bar in the line colour), so the measured peek is
// unchanged.
function SheetHandle(_props: BottomSheetHandleProps) {
  const c = useThemeColors();
  const a11y = useSheetHandleA11y();
  return (
    <View style={{ padding: 10 }} {...a11y}>
      <View
        style={{
          alignSelf: "center",
          width: 40,
          height: 4,
          borderRadius: 2,
          backgroundColor: c.line,
        }}
      />
    </View>
  );
}

function SheetBackground({ style }: BottomSheetBackgroundProps) {
  return <View pointerEvents="none" style={style} />;
}

/** Spread after `useSheetChrome()` on a gorhom BottomSheet. */
export const sheetA11yChrome = {
  // null, not undefined: undefined falls back to the English defaults, and
  // Android still reads a labelled view that is not focusable.
  accessible: false,
  accessibilityLabel: null,
  accessibilityRole: null,
  handleComponent: SheetHandle,
  backgroundComponent: SheetBackground,
} as const;

/** BottomSheetBackdrop labels (its defaults are English). */
export const backdropA11y = {
  accessibilityLabel: "Lukk",
  accessibilityHint: "Lukker detaljene og viser kartet.",
} as const;
