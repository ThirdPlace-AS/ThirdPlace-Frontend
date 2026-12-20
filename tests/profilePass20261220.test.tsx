// Apple-design pass, Profil / people / Varsler (0912; review 2026-12-19,
// Profil #4, #5, #8, #9, #11, #12, #15, #23): Nærheten counts from the origin,
// hidden interest pins take no taps, a swipe between Profil's tabs is
// announced and a new width keeps the page, pages mount when first in reach,
// «Du er helt oppdatert» stays out of an empty filter, the block sheet
// promises nothing, and Planer drops a picked day on a tab or month change.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  within,
} from "@testing-library/react-native";
import { AccessibilityInfo, Dimensions } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ProfileScreen from "@/features/profile/ProfileScreen";
import { BlockSheet } from "@/components/actions/ActionSheets";
import PeopleScreen from "@/features/people/PeopleScreen";
import PersonScreen from "@/features/people/PersonScreen";
import { useTabPager } from "@/features/profile/ProfileTabPager";
import { people } from "@/fixtures";
import { AREAS } from "@/fixtures/catalog/areas";
import { distanceFromOrigin, resetOrigin } from "@/lib/origin";

let mockParams: Record<string, string> = {};
// The window as the pager reads it; null = React Native's own mock.
type Win = { width: number; height: number; scale: number; fontScale: number };
let mockWindow: Win | null = null;
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => {
  const actual = jest.requireActual<{ default: () => Win }>(
    "react-native/Libraries/Utilities/useWindowDimensions",
  );
  return { __esModule: true, default: () => mockWindow ?? actual.default() };
});
jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    navigate: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => mockParams,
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
  mockParams = {};
  mockWindow = null;
  act(() => resetOrigin());
  jest.restoreAllMocks();
});

describe("Oppdag folk, Nærheten (#8)", () => {
  it("lists people whose area is near the origin, nearest first", () => {
    render(<PeopleScreen />, { wrapper });
    fireEvent.press(screen.getByRole("radio", { name: "Nærheten" }));
    const away = (area: string) => {
      const a = AREAS.find((x) => x.name === area);
      return a ? distanceFromOrigin(a.coord) : Infinity;
    };
    const near = people.filter((p) => away(p.area) <= 5000);
    const far = people.find((p) => away(p.area) > 20000);
    expect(near.length).toBeGreaterThan(0);
    if (!far) throw new Error("no far person in the fixtures");
    expect(screen.getAllByText(near[0]!.name).length).toBeGreaterThan(0);
    expect(screen.queryByText(far.name)).toBeNull();
  });
});

describe("Profil's pager", () => {
  it("announces the tab a swipe lands on, not a tap (#12)", () => {
    jest.useFakeTimers();
    const say = jest
      .spyOn(AccessibilityInfo, "announceForAccessibility")
      .mockImplementation(() => {});
    const hook = renderHook(() =>
      useTabPager(3, { labels: ["Først", "Andre", "Tredje"] }),
    );
    (hook.result.current.ref as { current: unknown }).current = {
      scrollTo: jest.fn(),
    };
    act(() => hook.result.current.landed(1));
    expect(say).toHaveBeenLastCalledWith("Andre");
    say.mockClear();
    act(() => hook.result.current.select(2));
    act(() => jest.runOnlyPendingTimers());
    expect(say).not.toHaveBeenCalled();
    jest.useRealTimers();
  });

  it("keeps the same page in view when the width changes (#11)", () => {
    const scrollTo = jest.fn();
    mockWindow = { width: 360, height: 640, scale: 2, fontScale: 1 };
    const hook = renderHook(() => useTabPager(4));
    (hook.result.current.ref as { current: unknown }).current = { scrollTo };
    act(() => hook.result.current.landed(2));
    scrollTo.mockClear();
    mockWindow = { ...mockWindow, width: 600 };
    hook.rerender({});
    expect(scrollTo).toHaveBeenCalledWith({ x: 1200, animated: false });
  });

  it("mounts a list once it is in reach, then keeps it (#9)", () => {
    render(<ProfileScreen />, { wrapper });
    const page = (i: number) =>
      screen.getByTestId(`tab-page-${i}`, { includeHiddenElements: true });
    expect(page(0).children.length).toBeGreaterThan(0);
    expect(page(1).children.length).toBeGreaterThan(0);
    expect(page(3).children.length).toBe(0);
    let pages = page(0).parent;
    while (pages && !pages.props.onMomentumScrollEnd) pages = pages.parent;
    if (!pages) throw new Error("no pager");
    act(() =>
      fireEvent(pages, "momentumScrollEnd", {
        nativeEvent: {
          contentOffset: { x: Dimensions.get("window").width * 2, y: 0 },
        },
      }),
    );
    expect(page(3).children.length).toBeGreaterThan(0);
  });
});

describe("interest pins past the line (#5)", () => {
  it("take no taps while hidden", () => {
    mockParams = { id: "u1" };
    render(<PersonScreen />, { wrapper });
    const list = people.find((p) => p.id === "u1")?.interests ?? [];
    const any = { includeHiddenElements: true };
    const layout = (id: string, width: number) =>
      fireEvent(screen.getByTestId(id, any), "layout", {
        nativeEvent: { layout: { width, height: 36 } },
      });
    list.forEach((_, k) => layout(`profile-interest-${k}`, 36));
    layout("profile-interests", 100);
    const pin = (k: number) => screen.getByTestId(`profile-interest-${k}`, any);
    expect(pin(0).props.pointerEvents).toBe("auto");
    expect(pin(1).props.pointerEvents).toBe("none");
    fireEvent.press(screen.getByTestId("profile-interest-more"));
    expect(pin(1).props.pointerEvents).toBe("auto");
    const row = screen.getByTestId("profile-interests");
    expect(within(row).getByLabelText(list[1]!)).toBeTruthy();
  });
});

describe("Blokkere (#4)", () => {
  it("says where to undo it and promises nothing about the other person", () => {
    render(<BlockSheet name="Erik Haug" onClose={() => {}} />, { wrapper });
    expect(
      screen.getByText(/legges til under Blokkerte brukere i Personvern/),
    ).toBeTruthy();
    expect(screen.queryByText(/kan ikke lenger se profilen din/)).toBeNull();
  });
});
