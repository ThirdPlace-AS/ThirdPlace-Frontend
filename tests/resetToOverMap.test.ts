// 0582: a sign-in spot off the map lands with the map under it, so back
// from the spot goes to the map instead of closing the app.
import { beforeEach, expect, jest, test } from "@jest/globals";
import { router } from "expo-router";

import { resetToOverMap } from "@/lib/navigation";

jest.mock("expo-router", () => ({
  router: {
    canDismiss: jest.fn(() => true),
    dismissAll: jest.fn(),
    replace: jest.fn(),
    push: jest.fn(),
  },
}));

const r = router as unknown as Record<string, ReturnType<typeof jest.fn>>;

beforeEach(() => {
  jest.clearAllMocks();
});

test("a spot off the map: reset to the map, then push the spot", () => {
  resetToOverMap("/experience/e1");
  expect(r.dismissAll).toHaveBeenCalled();
  expect(r.replace).toHaveBeenCalledWith("/map");
  expect(r.push).toHaveBeenCalledWith("/experience/e1");
});

test("a map spot (with its focus) is reset to directly", () => {
  resetToOverMap("/map?focus=place:p1&at=1");
  expect(r.replace).toHaveBeenCalledWith("/map?focus=place:p1&at=1");
  expect(r.push).not.toHaveBeenCalled();
});
