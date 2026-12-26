// Controls review 2026-12-24: the pure parts of the swipe, experience,
// photo and review fixes (items 5, 15, 51, 54, 55, 56).
import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { seatsAt } from "@/components/experience/joinedActions";
import { DEFAULT_FILTERS } from "@/components/map/services/mapFilters";
import { dotWindow, MAX_DOTS } from "@/components/map/PhotoPager";
import { ReviewCard } from "@/components/reviews/ReviewCard";
import { ReviewsSection } from "@/components/reviews/ReviewsSection";
import { clampZoom, ZOOM_MAX } from "@/components/ui/PhotoViewer";
import {
  groupDeckExperiences,
  groupMapFilters,
} from "@/features/groupswipe/groupFilters";
import { experiences } from "@/fixtures";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({}),
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <SafeAreaProvider
    initialMetrics={{
      frame: { x: 0, y: 0, width: 390, height: 844 },
      insets: { top: 0, left: 0, right: 0, bottom: 0 },
    }}
  >
    {children}
  </SafeAreaProvider>
);

describe("group swipe filters (item 5)", () => {
  it("no choice is the map's defaults", () => {
    expect(groupMapFilters([], null)).toEqual(DEFAULT_FILTERS);
  });

  it("chips map to vibe and categories, times to length and evening", () => {
    const f = groupMapFilters(["Rolig", "Utendørs", "Mat"], "1–2 timer");
    expect(f.vibes).toEqual(["Rolig"]);
    expect(f.categories).toEqual(["natur", "mat"]);
    expect(f.durationMaxMin).toBe(120);
    expect(groupMapFilters([], "Hele kvelden").timeOfDay).toEqual(["kveld"]);
    expect(groupMapFilters([], "Hele dagen")).toEqual(DEFAULT_FILTERS);
  });

  it("a choice narrows the deck and never adds to it", () => {
    const all = groupDeckExperiences(experiences, [], null);
    const calm = groupDeckExperiences(experiences, ["Rolig"], null);
    expect(calm.length).toBeLessThan(all.length);
    const ids = new Set(all.map((e) => e.id));
    expect(calm.every((e) => ids.has(e.id))).toBe(true);
  });

  it("keeps only what has room for the whole party (walk 2026-12-26)", () => {
    const three = groupDeckExperiences(experiences, [], null, undefined, 3);
    expect(three.length).toBeGreaterThan(0);
    for (const e of three)
      expect(e.capacity - e.going).toBeGreaterThanOrEqual(3);
    expect(three.some((e) => e.id === "e3")).toBe(false);
  });
});

describe("seats (item 15)", () => {
  it("taken counts your own place once you are in", () => {
    const exp = { capacity: 10, going: 4 };
    expect(seatsAt(exp, undefined, false)).toEqual({ left: 6, taken: 4 });
    expect(seatsAt(exp, undefined, true)).toEqual({ left: 5, taken: 5 });
    expect(seatsAt(exp, { spotsLeft: 0 }, true)).toEqual({
      left: 0,
      taken: 10,
    });
  });
});

describe("photo pager dots (item 56)", () => {
  it("five photos or fewer show every dot", () => {
    expect(dotWindow(2, 4)).toEqual({
      start: 0,
      end: 4,
      fadeStart: false,
      fadeEnd: false,
    });
  });

  it("past five the dots slide with the photo on show", () => {
    expect(dotWindow(0, 9)).toMatchObject({
      start: 0,
      end: MAX_DOTS,
      fadeEnd: true,
    });
    const mid = dotWindow(6, 9);
    expect(mid.start).toBeLessThanOrEqual(6);
    expect(mid.end).toBeGreaterThan(6);
    expect(mid.end - mid.start).toBe(MAX_DOTS);
    expect(dotWindow(8, 9)).toMatchObject({
      start: 4,
      end: 9,
      fadeStart: true,
      fadeEnd: false,
    });
  });
});

describe("photo viewer zoom (item 54)", () => {
  it("keeps the zoom between full view and the limit", () => {
    expect(clampZoom(0.5)).toBe(1);
    expect(clampZoom(1.02)).toBe(1);
    expect(clampZoom(2)).toBe(2);
    expect(clampZoom(10)).toBe(ZOOM_MAX);
  });
});

const review = {
  id: "r1",
  author: "Kari",
  rating: 5,
  when: "1 uke siden",
  text: "Lang tekst ".repeat(40).trim(),
};

describe("reviews (items 51 and 55)", () => {
  it("«Skriv en anmeldelse» sits in the section, also with no reviews", () => {
    const onWrite = jest.fn();
    render(
      <ReviewsSection reviews={[]} onShowAll={() => {}} onWrite={onWrite} />,
      { wrapper },
    );
    fireEvent.press(screen.getByText("Skriv en anmeldelse"));
    expect(onWrite).toHaveBeenCalled();
  });

  it("a cut rail card offers «Vis mer», which opens all reviews", () => {
    const onMore = jest.fn();
    render(<ReviewCard review={review} onMore={onMore} />, { wrapper });
    expect(screen.queryByText("Vis mer")).toBeNull();
    // The hidden copy reports more lines than the rail shows.
    const copies = screen.getAllByText(review.text, {
      includeHiddenElements: true,
    });
    fireEvent(copies[copies.length - 1]!, "textLayout", {
      nativeEvent: { lines: Array.from({ length: 7 }, () => ({})) },
    });
    fireEvent.press(screen.getByText("Vis mer"));
    expect(onMore).toHaveBeenCalled();
  });

  it("a short rail card has no «Vis mer»", () => {
    render(
      <ReviewCard review={{ ...review, text: "Kort." }} onMore={() => {}} />,
      { wrapper },
    );
    const copies = screen.getAllByText("Kort.", {
      includeHiddenElements: true,
    });
    fireEvent(copies[copies.length - 1]!, "textLayout", {
      nativeEvent: { lines: [{}] },
    });
    expect(screen.queryByText("Vis mer")).toBeNull();
  });
});
