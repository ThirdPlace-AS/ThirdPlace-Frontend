// 0586: which tabs fade in when opened (src/components/TabFade.tsx).
import { describe, expect, it, jest } from "@jest/globals";

import { STILL_TAB, TAB_FADE_MS, tabFades } from "@/components/TabFade";

jest.mock("expo-router", () => ({ useIsFocused: () => true }));

describe("tabFades", () => {
  it("fades every tab but the map", () => {
    for (const tab of ["swipe", "add", "chat", "profile"]) {
      expect(tabFades(tab, false)).toBe(true);
    }
    // Mapbox's SurfaceView goes white under a parent's opacity.
    expect(STILL_TAB).toBe("map");
    expect(tabFades("map", false)).toBe(false);
  });

  it("fades nothing under reduced motion", () => {
    for (const tab of ["map", "swipe", "add", "chat", "profile"]) {
      expect(tabFades(tab, true)).toBe(false);
    }
  });

  it("uses a motion token for its length", () => {
    expect(TAB_FADE_MS).toBe(320);
  });
});
