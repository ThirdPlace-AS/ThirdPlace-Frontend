// Phone check (0844): Android draws the tab labels at the phone's font size
// while React Navigation keeps the bar at 49 pt; at 1.3 they ran off the
// bottom of the screen. The bar grows with them.
import { describe, expect, it } from "@jest/globals";

import { TAB_BAR_HEIGHT, TAB_LABEL_SIZE, tabBarGrowth } from "@/lib/tabBarSize";

// React Navigation's bar item: 5 pt padding, then the 28 pt icon box, then
// the label (Inter's line is about 1.21 of its size).
const labelBottom = (fontScale: number) =>
  5 + 28 + TAB_LABEL_SIZE * 1.21 * fontScale;

describe("tabBarGrowth", () => {
  it("leaves the bar alone at or below the normal size", () => {
    expect(tabBarGrowth("android", 1)).toBe(0);
    expect(tabBarGrowth("android", 0.85)).toBe(0);
    expect(tabBarGrowth("android", Number.NaN)).toBe(0);
  });

  it("never grows on iOS, whose labels keep their size", () => {
    expect(tabBarGrowth("ios", 1.3)).toBe(0);
    expect(tabBarGrowth("ios", 2)).toBe(0);
  });

  it("fits the label inside the bar at every Android size up to 2.0", () => {
    expect(labelBottom(1)).toBeLessThanOrEqual(TAB_BAR_HEIGHT);
    for (const scale of [1.1, 1.15, 1.3, 1.5, 1.75, 2]) {
      expect(labelBottom(scale)).toBeLessThanOrEqual(
        TAB_BAR_HEIGHT + tabBarGrowth("android", scale),
      );
    }
  });
});
