// Walk 2026-12-23 (W5): the Add wizard's Beskrivelse sat under the keyboard
// and the footer, because the keyboard's padding shrinks the scroll view
// after the field took focus. keepFocusedInView scrolls the focused field
// back above the new bottom, with room for the counter line under it.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  TextInput,
  type HostInstance,
  type ScrollViewInstance,
} from "react-native";

import { keepFocusedInView } from "@/lib/keepFocusedInView";

const inner = { name: "content" };

function setup(field: { y: number; h: number } | null) {
  const scrollTo = jest.fn();
  const sv = {
    getInnerViewRef: () => inner,
    scrollTo,
  } as unknown as ScrollViewInstance;
  const measureLayout = jest.fn(
    (to: unknown, ok: (x: number, y: number, w: number, h: number) => void) => {
      if (field) ok(0, field.y, 300, field.h);
    },
  );
  jest
    .spyOn(TextInput.State, "currentlyFocusedInput")
    .mockReturnValue(
      field ? ({ measureLayout } as unknown as HostInstance) : undefined,
    );
  return { sv, scrollTo, measureLayout };
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("keepFocusedInView", () => {
  it("scrolls a field under the new bottom up, with room for its counter", () => {
    const { sv, scrollTo, measureLayout } = setup({ y: 900, h: 120 });
    keepFocusedInView(sv, 600, 400);
    expect(measureLayout.mock.calls[0]?.[0]).toBe(inner);
    // bottom = 900 + 120 + 44 = 1064; 1064 - 600 = 464
    expect(scrollTo).toHaveBeenCalledWith({ y: 464, animated: false });
  });

  it("leaves a field that is still in view", () => {
    const { sv, scrollTo } = setup({ y: 500, h: 60 });
    keepFocusedInView(sv, 600, 100);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("keeps the top of a field taller than the view", () => {
    const { sv, scrollTo } = setup({ y: 900, h: 700 });
    keepFocusedInView(sv, 400, 0);
    expect(scrollTo).toHaveBeenCalledWith({ y: 884, animated: false });
  });

  it("does nothing without a focused field", () => {
    const { sv, scrollTo } = setup(null);
    keepFocusedInView(sv, 600, 0);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
