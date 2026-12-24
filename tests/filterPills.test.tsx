// HIG review PHONE-05 (0846): when the pills run past the right edge, the
// row fades there until it is scrolled to its end.
import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { LinearGradient } from "expo-linear-gradient";
import { ScrollView } from "react-native";

import { FilterPills } from "@/components/ui";

const PILLS = [
  { key: "all", label: "Alle" },
  { key: "unread", label: "Ulest" },
  { key: "people", label: "Personer" },
  { key: "groups", label: "Grupper" },
] as const;

function setup() {
  render(<FilterPills pills={PILLS} value="all" onChange={jest.fn()} />);
  return screen.UNSAFE_getByType(ScrollView);
}

const scrollTo = (x: number, content: number, view: number) => ({
  nativeEvent: {
    contentOffset: { x, y: 0 },
    contentSize: { width: content, height: 40 },
    layoutMeasurement: { width: view, height: 40 },
  },
});

describe("FilterPills fade", () => {
  it("shows no fade while every pill fits", () => {
    const row = setup();
    act(() => {
      fireEvent(row, "layout", {
        nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 40 } },
      });
      fireEvent(row, "contentSizeChange", 300, 40);
    });
    expect(screen.UNSAFE_queryByType(LinearGradient)).toBeNull();
  });

  it("fades the right edge until the row is scrolled to its end", () => {
    const row = setup();
    act(() => {
      fireEvent(row, "layout", {
        nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 40 } },
      });
      fireEvent(row, "contentSizeChange", 520, 40);
    });
    expect(screen.UNSAFE_getByType(LinearGradient)).toBeTruthy();
    act(() => fireEvent.scroll(row, scrollTo(160, 520, 360)));
    expect(screen.UNSAFE_queryByType(LinearGradient)).toBeNull();
    act(() => fireEvent.scroll(row, scrollTo(40, 520, 360)));
    expect(screen.UNSAFE_getByType(LinearGradient)).toBeTruthy();
  });
});

// Controls review 2026-12-24 #119: one choice of several reads as radios in
// a group, and the picked pill is scrolled into view.
describe("FilterPills as a single choice", () => {
  it("is a radio group whose picked pill is checked", () => {
    render(<FilterPills pills={PILLS} value="unread" onChange={jest.fn()} />);
    const picked = screen.getByLabelText("Filter: Ulest");
    expect(picked.props.accessibilityRole).toBe("radio");
    expect(picked.props.accessibilityState).toEqual(
      expect.objectContaining({ checked: true }),
    );
    expect(
      screen.getByLabelText("Filter: Alle").props.accessibilityState,
    ).toEqual(expect.objectContaining({ checked: false }));
  });
});
