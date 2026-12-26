// User calls on the info walk (2026-12-26): B5 shared interests on Oppdag
// folk, D1 «Ny» below two reviews, E1 distance on Organisasjon cards.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { browseCardLine } from "@/components/map/services/itemType";
import {
  ratingTitle,
  ratingTitleSpoken,
} from "@/components/reviews/ReviewsSection";
import PeopleScreen from "@/features/people/PeopleScreen";
import { people } from "@/fixtures";
import { formatDistance } from "@/lib/distance";
import { hasScore, ratingShort, ratingSpoken, ratingTag } from "@/lib/format";
import { resetMyProfile, updateMyProfile } from "@/lib/myProfile";

jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    navigate: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => ({}),
  useFocusEffect: () => {},
  useIsFocused: () => true,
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

afterEach(() => {
  act(() => resetMyProfile());
});

describe("«Ny» below two reviews (D1)", () => {
  it("shows a score from two reviews, «Ny» with one, nothing with none", () => {
    expect(hasScore(2)).toBe(true);
    expect(hasScore(1)).toBe(false);
    expect(ratingShort(4.5, 2)).toBe("4,5");
    expect(ratingShort(5, 1)).toBe("Ny");
    expect(ratingShort(0, 0)).toBeNull();
    expect(ratingTag(4.5, 2)).toBe("★ 4,5");
    expect(ratingTag(5, 1)).toBe("Ny");
    expect(ratingSpoken(4.5, 3)).toBe("4,5 av 5");
    expect(ratingSpoken(5, 1)).toBe("Ny");
  });

  it("titles a single review «Ny · 1 vurdering», never «★ 5,0»", () => {
    const one = [
      { id: "x", author: "A", rating: 5, text: "Fint", when: "1 uke siden" },
    ];
    expect(ratingTitle(one)).toBe("Ny · 1 vurdering");
    expect(ratingTitleSpoken(one)).toBe("Ny, 1 vurdering");
    const two = [...one, { ...one[0]!, id: "y", rating: 4 }];
    expect(ratingTitle(two)).toBe("★ 4,5 · 2 vurderinger");
  });
});

describe("Organisasjon cards show their distance (E1)", () => {
  it("reads «Organisasjon · 1,2 km · Åpent»", () => {
    const item = {
      kind: "place" as const,
      type: "organisasjon" as const,
      typeLabel: "Organisasjon",
      openNow: true,
      distanceM: 1200,
    };
    expect(browseCardLine(item)).toBe(
      `Organisasjon · ${formatDistance(1200)} · Åpent`,
    );
    expect(browseCardLine({ ...item, distanceM: undefined })).toBe(
      "Organisasjon · Åpent",
    );
  });
});

describe("Oppdag folk names shared interests (B5)", () => {
  it("says «Felles: …» when you share interests, else the area", () => {
    const withShared = people.find((p) => p.interests.length > 0)!;
    const pick = withShared.interests[0]!;
    act(() => updateMyProfile({ interests: [pick] }));
    render(<PeopleScreen />, { wrapper });
    expect(screen.getAllByText(`Felles: ${pick}`).length).toBeGreaterThan(0);
    const stranger = people.find((p) => !p.interests.includes(pick));
    if (stranger) {
      expect(screen.getAllByText(stranger.area).length).toBeGreaterThan(0);
    }
  });
});
