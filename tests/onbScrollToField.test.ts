// Onboarding walk 2026-12-21: the search pages (Område, Nasjonalitet,
// Interesser) measured the field against getInnerViewNode()'s number; under
// the new architecture measureLayout wants a view, so it warned on every
// search and never scrolled. scrollChildToTop measures against the content
// view itself.
import { describe, expect, it, jest } from "@jest/globals";
import type { HostInstance, ScrollViewInstance } from "react-native";

import { scrollChildToTop } from "@/features/onboarding/steps/OnbPage";

describe("scrollChildToTop", () => {
  it("measures against the content view and scrolls the field to 8 below the top", () => {
    const inner = { name: "content" };
    const scrollTo = jest.fn();
    const sv = {
      getInnerViewRef: () => inner,
      getInnerViewNode: () => 42,
      scrollTo,
    } as unknown as ScrollViewInstance;
    const measureLayout = jest.fn(
      (_to: unknown, ok: (x: number, y: number) => void) => ok(0, 120),
    );
    scrollChildToTop(sv, { measureLayout } as unknown as HostInstance);
    expect(measureLayout.mock.calls[0]?.[0]).toBe(inner);
    expect(scrollTo).toHaveBeenCalledWith({ y: 112, animated: true });
  });

  it("never scrolls above the top", () => {
    const scrollTo = jest.fn();
    const sv = {
      getInnerViewRef: () => ({}),
      scrollTo,
    } as unknown as ScrollViewInstance;
    const measureLayout = (_to: unknown, ok: (x: number, y: number) => void) =>
      ok(0, 3);
    scrollChildToTop(sv, { measureLayout } as unknown as HostInstance);
    expect(scrollTo).toHaveBeenCalledWith({ y: 0, animated: true });
  });
});
