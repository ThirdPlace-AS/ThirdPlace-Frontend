// HIG review Low L2 (0853): the map's Posisjon button shows a spinner while
// it waits for the phone (MAP-07), and the map's search bar grows with the
// text (MAP-12): a set height from the text size, never only a minimum
// (0858).
import { describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { readFileSync } from "fs";
import { join } from "path";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { MapLocationSheet } from "@/components/map/MapLocationSheet";
import { searchBarHeight } from "@/components/map/searchBarHeight";

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>
  );
}

const sheet = (status: "idle" | "requesting" | "denied") => (
  <MapLocationSheet
    visible
    onClose={jest.fn()}
    status={status}
    areaLabel={null}
    selectedAreaName={null}
    onRequest={jest.fn()}
    onSelectArea={jest.fn()}
  />
);

describe("Posisjon", () => {
  it("is busy with a spinner while the position is on its way", () => {
    render(sheet("requesting"), { wrapper });
    const button = screen.getByRole("button", { name: "Henter posisjon…" });
    expect(button.props.accessibilityState).toMatchObject({ busy: true });
  });

  it("asks plainly before that", () => {
    render(sheet("idle"), { wrapper });
    const button = screen.getByRole("button", { name: "Bruk posisjonen min" });
    expect(button.props.accessibilityState).toMatchObject({ busy: false });
  });

  it("turned off for good, only the settings button shows (review 2026-12-19)", () => {
    render(sheet("denied"), { wrapper });
    expect(
      screen.queryByRole("button", { name: "Bruk posisjonen min" }),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "Åpne innstillinger" }),
    ).toBeTruthy();
  });
});

describe("map search bar", () => {
  it("is 48 at normal text and grows with the text", () => {
    expect(searchBarHeight(0.85)).toBe(48);
    expect(searchBarHeight(1)).toBe(48);
    expect(searchBarHeight(1.3)).toBe(48);
    expect(searchBarHeight(1.5)).toBe(52);
    expect(searchBarHeight(2)).toBe(64);
  });

  // A bar with only minHeight and children at h-full came out about twice
  // as tall on the phone and covered the mode pills (2026-12-18, 0858).
  it("has a set height, never only a minimum", () => {
    const src = readFileSync(
      join(__dirname, "..", "app", "(tabs)", "map.tsx"),
      "utf8",
    );
    expect(src).toContain("style={barStyle}");
    expect(src).toContain("height: searchBarHeight(textSize)");
    expect(src).not.toMatch(/minHeight: 48/);
  });
});
