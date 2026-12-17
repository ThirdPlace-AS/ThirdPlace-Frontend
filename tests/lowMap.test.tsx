// HIG review Low L2 (0853): the map's Posisjon button shows a spinner while
// it waits for the phone (MAP-07), and the map's search bar grows with the
// text instead of holding a fixed 48 (MAP-12).
import { describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { readFileSync } from "fs";
import { join } from "path";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { MapLocationSheet } from "@/components/map/MapLocationSheet";

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>
  );
}

const sheet = (status: "idle" | "requesting") => (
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
    const button = screen.getByRole("button", { name: "Del posisjonen min" });
    expect(button.props.accessibilityState).toMatchObject({ busy: false });
  });
});

describe("map search bar", () => {
  it("has a minimum height, not a fixed one", () => {
    const src = readFileSync(
      join(__dirname, "..", "app", "(tabs)", "map.tsx"),
      "utf8",
    );
    expect(src).toContain("const BAR_MIN = { minHeight: 48 }");
    expect(src).not.toMatch(/style=\{\{ height: 48 \}\}/);
  });
});
