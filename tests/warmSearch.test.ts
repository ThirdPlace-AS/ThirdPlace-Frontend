import { afterEach, describe, expect, it, jest } from "@jest/globals";

import {
  searchFixtures,
  warmSearch,
} from "@/components/map/services/mapSearch";

describe("warmSearch", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("builds the words between frames and search finds the same", () => {
    const before = searchFixtures("kafe");
    jest.useFakeTimers();
    warmSearch(5);
    jest.runAllTimers();
    expect(searchFixtures("kafe")).toEqual(before);
  });

  it("stops when cancelled", () => {
    jest.useFakeTimers();
    const cancel = warmSearch(5);
    cancel();
    expect(jest.getTimerCount()).toBe(0);
  });
});
