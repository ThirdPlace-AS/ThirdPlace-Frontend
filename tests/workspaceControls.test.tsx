// Controls review 2026-12-24, items 24, 65, 72, 73 and 75: Kalender's rows
// open their experience and its empty list has a way on; a refused
// submission links to the place that already exists; «Send inn nytt sted»
// opens the place flow; Importer innhold checks the link when it is left,
// gives a bare address its https:// and says so plainly when it is not one.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ImportContentScreen } from "@/features/people/ImportAndContacts";
import { normalizeLink } from "@/features/people/pasteLink";
import { SubmissionsScreen } from "@/features/workspace/PayoutsAndSubmissions";
import { WorkspaceCalendar } from "@/features/workspace/WorkspaceScreens";
import { ownExperiences } from "@/features/workspace/ownExperiences";
import { markNewAccount, resetNewAccount } from "@/lib/newAccount";

const mockPush = jest.fn();
const mockNavigate = jest.fn();
const mockDismissTo = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    navigate: (h: unknown) => mockNavigate(h),
    dismissTo: (h: unknown) => mockDismissTo(h),
    back: jest.fn(),
    replace: jest.fn(),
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

afterEach(() => {
  mockPush.mockClear();
  mockNavigate.mockClear();
  mockDismissTo.mockClear();
  resetNewAccount();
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
  it("a row opens its experience", () => {
    render(<WorkspaceCalendar />, { wrapper });
    openFirstDayWithTimes();
    const own = ownExperiences();
    const row = screen
      .getAllByRole("link")
      .find((l) =>
        own.some((e) =>
          String(l.props.accessibilityLabel).startsWith(`${e.title}, `),
        ),
      );
    expect(row).toBeDefined();
    if (!row) return;
    const exp = own.find((e) =>
      String(row.props.accessibilityLabel).startsWith(`${e.title}, `),
    )!;
    fireEvent.press(row);
    expect(mockPush).toHaveBeenCalledWith(`/experience/${exp.id}`);
  });

  it("an empty list offers «Legg til en opplevelse»", () => {
    markNewAccount();
    render(<WorkspaceCalendar />, { wrapper });
    fireEvent.press(screen.getByText("Legg til en opplevelse"));
    expect(mockNavigate).toHaveBeenCalledWith({
      pathname: "/add",
      params: { kind: "experience", at: expect.any(String) },
    });
  });
});

describe("Innleveringer", () => {
  it("«Se stedet» opens the place that already exists", () => {
    render(<SubmissionsScreen />, { wrapper });
    // The whole row opens it (business review B-27), no inline button.
    expect(screen.queryByText("Se stedet")).toBeNull();
    fireEvent.press(
      screen.getByRole("button", { name: /^Galleri Kveldslys, Bjørvika/ }),
    );
    expect(mockPush).toHaveBeenCalledWith("/place/p11");
  });

  it("«Send inn nytt sted» opens the place flow", () => {
    render(<SubmissionsScreen />, { wrapper });
    // The header's + (business review B-26 / X-02).
    fireEvent.press(screen.getByRole("button", { name: "Send inn nytt sted" }));
    expect(mockNavigate).toHaveBeenCalledWith({
      pathname: "/add",
      params: { kind: "place", at: expect.any(String) },
    });
  });
});

describe("Importer innhold", () => {
  it("normalises a bare address and refuses what is not one", () => {
    expect(normalizeLink("eventbrite.no/e/123")).toBe(
      "https://eventbrite.no/e/123",
    );
    expect(normalizeLink(" https://www.instagram.com/p/x ")).toBe(
      "https://www.instagram.com/p/x",
    );
    expect(normalizeLink("http://a.no")).toBe("http://a.no");
    expect(normalizeLink("hei")).toBeNull();
    expect(normalizeLink("to ord.no")).toBeNull();
    expect(normalizeLink("")).toBeNull();
  });

  it("says nothing while typing, then checks when the field is left", () => {
    render(<ImportContentScreen />, { wrapper });
    const field = screen.getByLabelText("Lenke");
    fireEvent.changeText(field, "h");
    expect(screen.queryByText(/Skriv inn en hel lenke/)).toBeNull();
    fireEvent(field, "blur");
    expect(screen.getByText(/Skriv inn en hel lenke/)).toBeTruthy();
    fireEvent.press(screen.getByText("Importer"));
    expect(mockDismissTo).not.toHaveBeenCalled();
  });

  it("a bare address imports with https://, from the keyboard's Gå", () => {
    render(<ImportContentScreen />, { wrapper });
    const field = screen.getByLabelText("Lenke");
    fireEvent.changeText(field, "eventbrite.no/e/123");
    fireEvent(field, "submitEditing");
    expect(mockDismissTo).toHaveBeenCalledWith({
      pathname: "/add",
      params: { link: "https://eventbrite.no/e/123", at: expect.any(String) },
    });
  });
});
