// The tab bar's height for the phone's font size (phone check, 0844).
import type { PlatformOSType } from "react-native";

/** React Navigation's bar: 49 pt above the bottom inset (its UIKit height). */
export const TAB_BAR_HEIGHT = 49;

/** The tab labels' size: the smallest HIG allows (HIG review NAV-09, 0842). */
export const TAB_LABEL_SIZE = 11;

/** A label line as a share of its size: Inter's line plus Android's font
 *  padding, rounded up. */
const LABEL_LINE = 1.25;

/**
 * How much taller the bar must be for its labels to fit. Android draws them
 * at the phone's font size while React Navigation keeps the bar at 49 pt,
 * so at 1.3 the labels ran past the bottom of the screen (phone check,
 * 0844). iOS keeps them at their size (a long press shows the large content
 * viewer), so the bar never grows there, nor at or below the normal size.
 */
export function tabBarGrowth(os: PlatformOSType, fontScale: number): number {
  if (os === "ios" || !(fontScale > 1)) return 0;
  return Math.ceil(TAB_LABEL_SIZE * LABEL_LINE * (fontScale - 1));
}
