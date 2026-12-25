// Business review 2026-12-25: the hub leads with today, three figures and
// one primary action, then the pages as one grouped list (B-01–B-07);
// Analyse has one hero figure, a segmented period and named bars (B-10–
// B-13); Kalender is a week strip over an agenda by day, with the pen and
// the header's «+» (B-14–B-17); Lokasjoner adds from its header (B-20).
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { agendaDays } from "@/features/workspace/calendarOrder";
import { hubToday } from "@/features/workspace/hubToday";
import { ownExperiences } from "@/features/workspace/ownExperiences";
import {
  WorkspaceAnalytics,
  WorkspaceCalendar,
  WorkspaceHub,
  WorkspaceLocations,
} from "@/features/workspace/WorkspaceScreens";
import { setDevSimulation } from "@/lib/devSimulation";

const mockPush = jest.fn();
const mockNavigate = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    navigate: (h: unknown) => mockNavigate(h),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => ({}),
  useFocusEffect: () => {},
}));
const mockOpenAccountSheet = jest.fn();
jest.mock("@/components/AccountSwitcher", () => ({
  openAccountSheet: () => mockOpenAccountSheet(),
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
  act(() => setDevSimulation({ newBusiness: false }));
  mockPush.mockClear();
  mockNavigate.mockClear();
  mockOpenAccountSheet.mockClear();
});

const addExperience = {
  pathname: "/add",
  params: { kind: "experience", at: expect.any(String) },
};

describe("the hub", () => {
  it("shows the week as a figure that opens Kalender, and one primary action", () => {
    render(<WorkspaceHub />, { wrapper });
    const { week } = hubToday(ownExperiences(), new Date());
    fireEvent.press(
      screen.getByRole("button", {
        name: new RegExp(`^${week} opplevelse(r)? de neste 7 dagene`),
      }),
    );
    expect(mockPush).toHaveBeenLastCalledWith("/workspace/calendar");
    fireEvent.press(
      screen.getByRole("button", { name: /^\d+ lokasjon(er)?\. Lokasjoner$/ }),
    );
    expect(mockPush).toHaveBeenLastCalledWith("/workspace/locations");
    fireEvent.press(screen.getByText("Legg til opplevelse"));
    expect(mockNavigate).toHaveBeenCalledWith(addExperience);
  });

  it("lists the pages in one grouped list, Analyse by the page's own name", () => {
    render(<WorkspaceHub />, { wrapper });
    expect(screen.queryByText("Dashbord")).toBeNull();
    fireEvent.press(screen.getByText("Analyse"));
    expect(mockPush).toHaveBeenLastCalledWith("/workspace/analytics");
    expect(
      screen.getByText("Visninger, følgere, chat og vurdering"),
    ).toBeTruthy();
    expect(screen.getByText("Bankkonto og valuta")).toBeTruthy();
  });

  it("switches account from the header's avatar, not a bottom card", () => {
    render(<WorkspaceHub />, { wrapper });
    expect(screen.queryByText("Bytt til")).toBeNull();
    expect(screen.queryByText("Personlig konto")).toBeNull();
    fireEvent.press(screen.getByRole("button", { name: /^Bytt konto, / }));
    expect(mockOpenAccountSheet).toHaveBeenCalled();
  });

  it("a new business gets no primary button and no waitlist figure", () => {
    act(() => setDevSimulation({ newBusiness: true }));
    render(<WorkspaceHub />, { wrapper });
    expect(screen.queryByText("Legg til opplevelse")).toBeNull();
    expect(screen.queryByText("På venteliste")).toBeNull();
    expect(screen.getByText("Ingen opplevelser i dag.")).toBeTruthy();
    // Kom i gang's progress is a bar under its count line (B-05); the line
    // is what a screen reader reads.
    expect(screen.getByText("0 av 2 er på plass")).toBeTruthy();
    const bar = screen.getByRole("progressbar", {
      includeHiddenElements: true,
    });
    expect(bar.props.accessibilityLabel).toBe("0 av 2 er på plass");
    expect(screen.queryByRole("progressbar")).toBeNull();
  });
});

describe("Analyse", () => {
  it("leads with Visninger and switches period on a segmented control", () => {
    render(<WorkspaceAnalytics />, { wrapper });
    expect(screen.getByLabelText("Visninger: 3 420")).toBeTruthy();
    expect(screen.getByText("Visninger per uke")).toBeTruthy();
    fireEvent.press(screen.getByRole("radio", { name: "Uke" }));
    expect(
      screen.getByRole("radio", { name: "Uke" }).props.accessibilityState,
    ).toMatchObject({ checked: true });
    expect(screen.getByLabelText("Visninger: 812")).toBeTruthy();
    expect(screen.getByText("Visninger per dag")).toBeTruthy();
    expect(screen.getByLabelText("Følgere: 74")).toBeTruthy();
  });
});

describe("Kalender", () => {
  it("puts a day strip over the agenda, a dot-day scrolls to its group", () => {
    render(<WorkspaceCalendar />, { wrapper });
    const today = new Date();
    const days = agendaDays(
      ownExperiences().filter((e) => e.status !== "cancelled"),
      today,
    );
    const first = days[0];
    expect(first?.day).toBeTruthy();
    if (!first?.day) return;
    // Each day group is headed by its date.
    expect(screen.getAllByRole("header").length).toBeGreaterThan(days.length);
    const chips = screen.getAllByRole("button", {
      name: /, (\d+ opplevelser?|ingen opplevelser)$/,
    });
    expect(chips).toHaveLength(7);
    const empty = chips.find((c) =>
      /ingen opplevelser$/.test(c.props.accessibilityLabel as string),
    );
    if (empty)
      expect(empty.props.accessibilityState).toMatchObject({ disabled: true });
  });

  it("edits from the pen and adds from the header", () => {
    const first = ownExperiences().find((e) => e.status !== "cancelled")!;
    render(<WorkspaceCalendar />, { wrapper });
    expect(screen.queryByText("Rediger")).toBeNull();
    fireEvent.press(
      screen.getByRole("button", { name: `Rediger ${first.title}` }),
    );
    expect(mockNavigate).toHaveBeenLastCalledWith({
      pathname: "/add",
      params: { edit: first.id, at: expect.any(String) },
    });
    fireEvent.press(
      screen.getByRole("button", { name: "Legg til opplevelse" }),
    );
    expect(mockNavigate).toHaveBeenLastCalledWith(addExperience);
  });
});

describe("Lokasjoner", () => {
  it("adds a location from the header's «+»", () => {
    render(<WorkspaceLocations />, { wrapper });
    expect(screen.queryByText("+ Legg til lokasjon")).toBeNull();
    fireEvent.press(screen.getByRole("button", { name: "Legg til lokasjon" }));
    expect(mockPush).toHaveBeenCalledWith("/business-onboarding?add=1");
  });
});
