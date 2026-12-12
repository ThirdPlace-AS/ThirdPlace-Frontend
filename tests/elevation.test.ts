// Dark mode has no shadows (user 2026-12-13, 0745); light keeps its tier.
import { describe, expect, it } from "@jest/globals";

import { elevationFor } from "@/theme/elevation";

describe("elevation", () => {
  it("every level is flat in dark", () => {
    for (const level of Object.values(elevationFor("dark"))) {
      expect(level.boxShadow).toBeUndefined();
    }
  });
  it("light keeps its shadow on the raised levels", () => {
    const light = elevationFor("light");
    for (const k of ["card", "e1", "e2", "e3"] as const) {
      expect(light[k].boxShadow).toBeTruthy();
    }
  });
});
