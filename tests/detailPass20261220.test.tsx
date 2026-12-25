// Apple-design pass, detail pages (whole-app review 2026-12-19, Detail #5,
// #6, #10, #16, #18, #21): counts in the singular, joining a group
// confirms, community and enterprise bars name the kind and offer Del, and
// unknown ids or missing menus get a real empty state.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { GroupContent } from "@/components/map/content/GroupContent";
import CommunityScreen from "@/features/community/CommunityScreen";
import EnterpriseScreen from "@/features/enterprise/EnterpriseScreen";
import MenuScreen from "@/features/place/MenuScreen";
import { AllReviewsScreen } from "@/features/reviews/AllReviewsScreen";
import {
  communities,
  enterprises,
  groups,
  places,
  reviewsForPlace,
} from "@/fixtures";
import { menuForPlace } from "@/fixtures/menus";
import { placeCountLabel, reviewCountLabel } from "@/lib/format";
import { resetGroupMembership } from "@/lib/groupMembership";

const mockToast = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    navigate: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => mockParams,
  useFocusEffect: () => {},
}));
jest.mock("@/components/Toast", () => ({
  ...(jest.requireActual("@/components/Toast") as object),
  showToast: (t: unknown) => mockToast(t),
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
  mockToast.mockClear();
  mockParams = {};
  act(() => resetGroupMembership());
});

describe("count labels", () => {
  it("say one in the singular", () => {
    expect(reviewCountLabel(1)).toBe("1 vurdering");
    expect(reviewCountLabel(3)).toBe("3 vurderinger");
    expect(placeCountLabel(1)).toBe("1 sted");
    expect(placeCountLabel(0)).toBe("0 steder");
  });
});

describe("group page", () => {
  it("confirms joining", () => {
    const g = groups[0]!;
    render(<GroupContent id={g.id} />, { wrapper });
    fireEvent.press(screen.getByText("Bli medlem"));
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Du er med i gruppen" }),
    );
  });
});

describe("community and enterprise pages", () => {
  it("an empty bar, one name heading, and offer Del", () => {
    const c = communities[0]!;
    mockParams = { id: c.id };
    render(<CommunityScreen />, { wrapper });
    // Design audit 2026-12-25: an empty bar as on the enterprise page; the
    // kind is in the account line.
    expect(screen.queryByText("Fellesskap")).toBeNull();
    // The story bubble in Historier keeps its caption; one heading names it.
    expect(screen.getAllByRole("header", { name: c.name })).toHaveLength(1);
    expect(screen.getByLabelText("Del")).toBeTruthy();
    screen.unmount();

    const e = enterprises[0]!;
    mockParams = { id: e.id };
    render(<EnterpriseScreen />, { wrapper });
    // Business review 2026-12-25 (B-44): an empty bar on the photo-led
    // enterprise page; its kind is in the account line.
    expect(screen.queryByText("Enterprise")).toBeNull();
    expect(screen.getByText(/^Enterprise · /)).toBeTruthy();
    expect(screen.getAllByRole("header", { name: e.name })).toHaveLength(1);
    expect(screen.getByLabelText("Del")).toBeTruthy();
  });
});

describe("all reviews page", () => {
  it("an unknown id says so", () => {
    mockParams = { id: "nope" };
    render(<AllReviewsScreen kind="place" />, { wrapper });
    expect(screen.getByText("Fant ikke stedet")).toBeTruthy();
  });

  it("no reviews says it once", () => {
    const p = places.find((x) => reviewsForPlace(x.id).length === 0);
    if (!p) return;
    mockParams = { id: p.id };
    render(<AllReviewsScreen kind="place" />, { wrapper });
    expect(screen.getAllByText("Ingen vurderinger ennå")).toHaveLength(1);
    expect(screen.queryByText("0 vurderinger")).toBeNull();
  });
});

describe("menu page", () => {
  it("a place without a menu gets an empty state", () => {
    const p = places.find((x) => !menuForPlace(x.id))!;
    mockParams = { id: p.id };
    render(<MenuScreen />, { wrapper });
    expect(screen.getByText("Menyen er ikke lagt ut ennå.")).toBeTruthy();
  });
});
