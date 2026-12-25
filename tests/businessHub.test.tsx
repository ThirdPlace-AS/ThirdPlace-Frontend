// Business review 2026-12-25: the hub leads with today, three figures and
// one primary action, then the pages as one grouped list (B-01–B-07);
// Analyse has one hero figure, a segmented period and named bars (B-10–
// B-13); Kalender is a week strip over an agenda by day, with the pen and
// the header's «+» (B-14–B-17); Lokasjoner adds from its header (B-20).
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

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

// Steps the day on with › until a day has times (fixture times fall within
// the coming week, which can start in the strip's next week).
function openFirstDayWithTimes() {
  for (let i = 0; i < 14; i++) {
    if (screen.queryAllByRole("button", { name: /^Rediger / }).length) return;
    fireEvent.press(screen.getByRole("button", { name: "Neste dag" }));
  }
}

describe("Kalender", () => {
  it("shows a week strip and one day at a time, from the first day with times", () => {
    render(<WorkspaceCalendar />, { wrapper });
    const days = screen.getAllByRole("tab");
    expect(days).toHaveLength(7);
    // It opens on today, or on the next day with a time when today has
    // none (walk 4 2026-12-25 #36): the open day lists times.
    expect(
      screen.queryAllByRole("button", { name: /^Rediger / }).length,
    ).toBeGreaterThan(0);
    // Back to today; the days before it cannot be picked.
    for (let i = 0; i < 14; i++) {
      if (screen.queryByRole("header", { name: /^I dag, / })) break;
      fireEvent.press(screen.getByRole("button", { name: "Forrige dag" }));
    }
    const strip = screen.getAllByRole("tab");
    const picked = strip.findIndex(
      (d) => d.props.accessibilityState?.selected === true,
    );
    expect(strip[picked]!.props.accessibilityLabel).toMatch(/^I dag, /);
    for (const d of strip.slice(0, picked))
      expect(d.props.accessibilityState).toMatchObject({ disabled: true });
    // ‹ cannot go before today; › steps a day on.
    expect(
      screen.getByRole("button", { name: "Forrige dag" }).props
        .accessibilityState,
    ).toMatchObject({ disabled: true });
    expect(screen.getByRole("header", { name: /^I dag, / })).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "Neste dag" }));
    expect(screen.getByRole("header", { name: /^I morgen, / })).toBeTruthy();
  });

  it("edits from the pen and adds from the header", () => {
    render(<WorkspaceCalendar />, { wrapper });
    expect(screen.queryByText("Rediger")).toBeNull();
    openFirstDayWithTimes();
    const pen = screen.getAllByRole("button", { name: /^Rediger / })[0]!;
    const title = String(pen.props.accessibilityLabel).replace(/^Rediger /, "");
    const exp = ownExperiences().find((e) => e.title === title)!;
    expect(exp).toBeDefined();
    fireEvent.press(pen);
    expect(mockNavigate).toHaveBeenLastCalledWith({
      pathname: "/add",
      params: { edit: exp.id, at: expect.any(String) },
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
