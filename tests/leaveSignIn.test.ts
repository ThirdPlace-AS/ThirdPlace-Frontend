import { beforeEach, describe, expect, it, jest } from "@jest/globals";

import { forgetSignInReturn, rememberSignInReturn } from "@/lib/signInReturn";
import { leaveSignIn } from "@/lib/useBackToSignInSpot";

// The visible ← on Logg inn and Opprett konto (HIG review NAV-01/02, 0834).
const mockRouter = {
  canGoBack: jest.fn(() => false),
  canDismiss: jest.fn(() => false),
  back: jest.fn(),
  dismissAll: jest.fn(),
  replace: jest.fn(),
  push: jest.fn(),
};
// jest.mock is hoisted above the imports; the getter reads the router only
// when a test calls it, after the const is set.
jest.mock("expo-router", () => ({
  get router() {
    return mockRouter;
  },
  useFocusEffect: jest.fn(),
}));

describe("leaveSignIn", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRouter.canGoBack.mockReturnValue(false);
    forgetSignInReturn();
  });

  it("goes back when there is a page behind", () => {
    mockRouter.canGoBack.mockReturnValue(true);
    leaveSignIn();
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it("returns a guest to the kept spot, over the map", () => {
    rememberSignInReturn("/experience/e1");
    leaveSignIn();
    expect(mockRouter.replace).toHaveBeenCalledWith("/map");
    expect(mockRouter.push).toHaveBeenCalledWith("/experience/e1");
  });

  it("opens the welcome screen from a cold link", () => {
    leaveSignIn();
    expect(mockRouter.replace).toHaveBeenCalledWith("/welcome");
  });
});
