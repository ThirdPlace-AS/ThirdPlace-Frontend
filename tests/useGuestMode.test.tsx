import { afterEach, describe, expect, it } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";

import { redirectSystemPath } from "../app/+native-intent";
import {
  isGuestMode,
  resetGuestModeForTests,
  setGuestMode,
  useGuestMode,
} from "@/components/map/hooks/useGuestMode";

describe("useGuestMode", () => {
  it("toggles and shares state across consumers", () => {
    const a = renderHook(() => useGuestMode());
    const b = renderHook(() => useGuestMode());
    act(() => a.result.current.setGuest(false));

    expect(a.result.current.isGuest).toBe(false);

    act(() => a.result.current.toggle());
    // Shared store: the second consumer sees the change too.
    expect(a.result.current.isGuest).toBe(true);
    expect(b.result.current.isGuest).toBe(true);

    act(() => b.result.current.setGuest(false));
    expect(a.result.current.isGuest).toBe(false);
  });
});

describe("a link before the first sign-in (flow review F2)", () => {
  afterEach(() => resetGuestModeForTests());

  it("browses as a guest until a sign-in", () => {
    resetGuestModeForTests();
    expect(redirectSystemPath({ path: "/experience/e2", initial: true })).toBe(
      "/experience/e2",
    );
    expect(isGuestMode()).toBe(true);
    // Signing in (startSession, the code, onboarding's end) ends it.
    setGuestMode(false);
    expect(isGuestMode()).toBe(false);
  });

  it("after a sign-in, a link changes nothing", () => {
    resetGuestModeForTests();
    setGuestMode(false);
    redirectSystemPath({ path: "/place/p1", initial: false });
    expect(isGuestMode()).toBe(false);
  });
});
