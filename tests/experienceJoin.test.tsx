// The experience detail's pinned join bar and its content read one local
// join state (PDF p6 bar + count in the body).
import { afterEach, describe, expect, it } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";

import {
  resetExperienceJoins,
  useExperienceJoin,
} from "@/components/map/hooks/useExperienceJoin";

afterEach(() => act(() => resetExperienceJoins()));

describe("useExperienceJoin", () => {
  it("starts from the given state and shares changes between readers", () => {
    const bar = renderHook(() => useExperienceJoin("x-a", "none"));
    const body = renderHook(() => useExperienceJoin("x-a", "none"));
    expect(bar.result.current[0]).toBe("none");
    act(() => bar.result.current[1]("joined"));
    expect(body.result.current[0]).toBe("joined");
  });

  it("starts from the account's own plans, as Mine planer", () => {
    // The demo account: e1 is an upcoming plan, e2 waits on the list, e3 is
    // past (history, so the page offers it again).
    const planned = renderHook(() => useExperienceJoin("e1", "none"));
    const waiting = renderHook(() => useExperienceJoin("e2", "none"));
    const past = renderHook(() => useExperienceJoin("e3", "none"));
    expect(planned.result.current[0]).toBe("joined");
    expect(waiting.result.current[0]).toBe("waitlisted");
    expect(past.result.current[0]).toBe("none");
    // Leaving still wins over the plan.
    act(() => planned.result.current[1]("none"));
    expect(planned.result.current[0]).toBe("none");
  });

  it("keeps experiences apart", () => {
    const a = renderHook(() => useExperienceJoin("x-a", "none"));
    const b = renderHook(() => useExperienceJoin("x-b", "joined"));
    act(() => a.result.current[1]("waitlisted"));
    expect(a.result.current[0]).toBe("waitlisted");
    expect(b.result.current[0]).toBe("joined");
  });
});
