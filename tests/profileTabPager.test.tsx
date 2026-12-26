// Profil's tab pager (src/features/profile/ProfileTabPager.tsx), user
// 2026-12-19: «Add test to the user profile tabs». The switching rules as
// Instagram's: a tap lights its tab at once and glides there, then settles
// (once); tapping the open tab does nothing; a swipe lights the tab it is
// past halfway to and settles where it lands; a tap's glide does not light
// the tabs it passes, but a finger takes over from it; «Reduser bevegelse»
// jumps instead of gliding. Then Profil's four tabs, each opening its own
// list.
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react-native";
import { Dimensions, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ProfileScreen from "@/features/profile/ProfileScreen";
import {
  PagerPages,
  PagerTabBar,
  type PagerTab,
  useTabPager,
} from "@/features/profile/ProfileTabPager";

let mockReduced = false;
jest.mock("@/hooks/useReducedMotion", () => ({
  useReducedMotion: () => mockReduced,
}));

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

const GLIDE_MS = 360;

/** The hook with a stand-in for the pages' ScrollView. */
function setup(onSettle = jest.fn<(i: number) => void>()) {
  const scrollTo = jest.fn();
  const hook = renderHook(() => useTabPager(4, { onSettle }));
  (hook.result.current.ref as { current: unknown }).current = { scrollTo };
  return { hook, scrollTo, onSettle };
}

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  act(() => jest.runOnlyPendingTimers());
  jest.useRealTimers();
  mockReduced = false;
});

describe("useTabPager: a tap", () => {
  it("lights its tab at once, glides there and settles once", () => {
    const { hook, scrollTo, onSettle } = setup();
    const width = hook.result.current.width;
    act(() => hook.result.current.select(2));
    expect(hook.result.current.index).toBe(2);
    expect(scrollTo).toHaveBeenCalledWith({ x: 2 * width, animated: true });
    expect(onSettle).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(GLIDE_MS));
    expect(onSettle).toHaveBeenCalledTimes(1);
    expect(onSettle).toHaveBeenCalledWith(2);
    act(() => jest.runOnlyPendingTimers());
    expect(hook.result.current.settled).toBe(2);
  });

  it("on the open tab does nothing", () => {
    const { hook, scrollTo, onSettle } = setup();
    act(() => hook.result.current.select(0));
    act(() => jest.advanceTimersByTime(GLIDE_MS));
    expect(scrollTo).not.toHaveBeenCalled();
    expect(onSettle).not.toHaveBeenCalled();
  });

  it("does not light the tabs its glide passes", () => {
    const { hook } = setup();
    act(() => hook.result.current.select(3));
    act(() => hook.result.current.scrolled(1.4));
    expect(hook.result.current.index).toBe(3);
  });

  it("gives way to a finger that grabs the glide", () => {
    const { hook, onSettle } = setup();
    act(() => hook.result.current.select(3));
    act(() => hook.result.current.dragStarted());
    act(() => hook.result.current.scrolled(1.4));
    expect(hook.result.current.index).toBe(1);
    act(() => hook.result.current.landed(1));
    expect(onSettle).toHaveBeenCalledWith(1);
    expect(hook.result.current.index).toBe(1);
  });

  it("with «Reduser bevegelse» jumps and settles at once", () => {
    mockReduced = true;
    const { hook, scrollTo, onSettle } = setup();
    act(() => hook.result.current.select(1));
    expect(scrollTo).toHaveBeenCalledWith({
      x: hook.result.current.width,
      animated: false,
    });
    act(() => jest.advanceTimersByTime(0));
    expect(onSettle).toHaveBeenCalledWith(1);
  });
});

describe("useTabPager: a swipe", () => {
  it("lights the tab past halfway, and settles where it lands", () => {
    const { hook, onSettle } = setup();
    act(() => hook.result.current.scrolled(0.4));
    expect(hook.result.current.index).toBe(0);
    act(() => hook.result.current.scrolled(0.6));
    expect(hook.result.current.index).toBe(1);
    expect(onSettle).not.toHaveBeenCalled();
    act(() => hook.result.current.landed(1));
    expect(onSettle).toHaveBeenCalledWith(1);
  });

  it("back to where it started does not settle again", () => {
    const { hook, onSettle } = setup();
    act(() => hook.result.current.scrolled(0.3));
    act(() => hook.result.current.landed(0));
    expect(hook.result.current.index).toBe(0);
    expect(onSettle).not.toHaveBeenCalled();
  });

  it("landing while a tap glides leaves the tap in charge", () => {
    const { hook, onSettle } = setup();
    act(() => hook.result.current.select(2));
    act(() => hook.result.current.landed(1));
    expect(onSettle).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(GLIDE_MS));
    expect(onSettle).toHaveBeenCalledWith(2);
  });
});

const TABS: PagerTab[] = [
  { key: "a", label: "Først", icon: "ticket-outline", iconOn: "ticket" },
  { key: "b", label: "Andre", icon: "map-outline", iconOn: "map" },
  { key: "c", label: "Tredje", icon: "star-outline", iconOn: "star" },
];

function Harness() {
  const pager = useTabPager(TABS.length);
  return (
    <>
      <PagerTabBar tabs={TABS} pager={pager} />
      <PagerPages pager={pager}>
        {TABS.map((t) => (
          <Text key={t.key}>{`Liste ${t.label}`}</Text>
        ))}
      </PagerPages>
    </>
  );
}

function selectedTabs() {
  return screen
    .getAllByRole("tab")
    .filter((t) => t.props.accessibilityState?.selected)
    .map((t) => t.props.accessibilityLabel);
}

describe("the tab row and the pages", () => {
  it("one tab is open at a time, and only its page is read out", () => {
    render(<Harness />, { wrapper });
    expect(selectedTabs()).toEqual(["Først"]);
    expect(screen.getByText("Liste Først")).toBeTruthy();
    expect(screen.queryByText("Liste Andre")).toBeNull();
    fireEvent.press(screen.getByRole("tab", { name: "Tredje" }));
    expect(selectedTabs()).toEqual(["Tredje"]);
    expect(screen.getByText("Liste Tredje")).toBeTruthy();
    expect(screen.queryByText("Liste Først")).toBeNull();
  });

  it("a swipe on the pages lights the tab it lands on", () => {
    render(<Harness />, { wrapper });
    // The horizontal ScrollView the pages sit in.
    let pages = screen.getByTestId("tab-page-0", {
      includeHiddenElements: true,
    }).parent;
    while (pages && !pages.props.onMomentumScrollEnd) pages = pages.parent;
    if (!pages) throw new Error("no pager");
    act(() =>
      fireEvent(pages, "momentumScrollEnd", {
        nativeEvent: {
          contentOffset: { x: Dimensions.get("window").width, y: 0 },
        },
      }),
    );
    expect(selectedTabs()).toEqual(["Andre"]);
    expect(screen.getByText("Liste Andre")).toBeTruthy();
  });

  it("every tab says its name to a screen reader", () => {
    render(<Harness />, { wrapper });
    expect(
      screen.getAllByRole("tab").map((t) => t.props.accessibilityLabel),
    ).toEqual(["Først", "Andre", "Tredje"]);
  });
});

describe("Profil's four tabs", () => {
  it("come in order, and each opens its own list", () => {
    render(<ProfileScreen />, { wrapper });
    const names = ["Opplevelser", "Arrangerer", "Steder", "Anmeldelser"];
    expect(
      screen.getAllByRole("tab").map((t) => t.props.accessibilityLabel),
    ).toEqual(names);
    names.forEach((name, i) => {
      fireEvent.press(screen.getByRole("tab", { name }));
      expect(selectedTabs()).toEqual([name]);
      names.forEach((_, j) => {
        const page = screen.getByTestId(`tab-page-${j}`, {
          includeHiddenElements: true,
        });
        expect(page.props.accessibilityElementsHidden).toBe(j !== i);
      });
    });
  });
});
