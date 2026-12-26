// The group page's top (2026-12-19, after Meetup, Facebook Groups and Strava
// clubs): under the photos, what the group is about and where it meets, how
// many are in it, then the one action (Bli medlem, or Medlem once you are
// in), before the next meeting and the rest. A long text from the group folds
// with «Les mer».
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import {
  ABOUT_FOLD,
  GroupContent,
} from "@/components/map/content/GroupContent";
import { areaLabel, groupById, placeById } from "@/fixtures";
import { interestById } from "@/fixtures/catalog/interests";
import { membersLabel } from "@/lib/format";

jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    navigate: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => ({}),
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>
  );
}

const g1 = groupById("g1")!;
const originalAbout = g1.about;
afterEach(() => {
  g1.about = originalAbout;
});

/** Where a text first shows in the rendered page. */
function at(text: string) {
  const i = JSON.stringify(screen.toJSON()).indexOf(text);
  if (i < 0) throw new Error(`not on the page: ${text}`);
  return i;
}

describe("the group page's top", () => {
  it("names what it is about, where it meets and how many are in it", () => {
    render(<GroupContent id="g1" />, { wrapper });
    const home = g1.homePlaceId ? placeById(g1.homePlaceId) : undefined;
    const first = g1.interests[0];
    const topic = first ? (interestById(first)?.label ?? first) : undefined;
    const meta = [topic, home ? areaLabel(home.coord) : undefined]
      .filter(Boolean)
      .join(" · ");
    expect(
      screen.getByLabelText(
        [meta, membersLabel(g1.memberCount)].filter(Boolean).join(", "),
      ),
    ).toBeTruthy();
  });

  it("puts the one action above the next meeting, rules and members", () => {
    render(<GroupContent id="g1" />, { wrapper });
    const join = at("Bli medlem");
    expect(join).toBeLessThan(at("Om gruppen"));
    expect(join).toBeLessThan(at("Medlemmer"));
    if (g1.rules?.length) expect(join).toBeLessThan(at("Regler"));
    // One action on the page, not one at the top and one at the bottom.
    expect(screen.getAllByRole("button", { name: "Bli medlem" })).toHaveLength(
      1,
    );
  });

  it("says Medlem once you are in, and the leave choice sits behind it", () => {
    render(<GroupContent id="g1" />, { wrapper });
    fireEvent.press(screen.getByRole("button", { name: "Bli medlem" }));
    expect(screen.queryByRole("button", { name: "Bli medlem" })).toBeNull();
    expect(screen.queryByText("Forlat gruppen")).toBeNull();
    fireEvent.press(screen.getByRole("button", { name: "Medlem" }));
    expect(screen.getByText(`Forlate ${g1.name}?`)).toBeTruthy();
  });
});

describe("Om gruppen", () => {
  it("shows a short text whole, with no «Les mer»", () => {
    expect(originalAbout.length).toBeLessThanOrEqual(ABOUT_FOLD);
    render(<GroupContent id="g1" />, { wrapper });
    expect(screen.getByText(originalAbout).props.numberOfLines).toBeUndefined();
    expect(screen.queryByText("Les mer")).toBeNull();
  });

  it("folds a long text to three lines until «Les mer» opens it", () => {
    g1.about = "Vi møtes ofte. ".repeat(20).trim();
    render(<GroupContent id="g1" />, { wrapper });
    expect(screen.getByText(g1.about).props.numberOfLines).toBe(3);
    fireEvent.press(screen.getByRole("button", { name: "Les mer om gruppen" }));
    expect(screen.getByText(g1.about).props.numberOfLines).toBeUndefined();
    expect(screen.queryByText("Les mer")).toBeNull();
  });
});
