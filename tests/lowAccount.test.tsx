// HIG review Low findings, settings and profile (0856): Kontoinformasjon
// saves only after a change and links to Slett konto, Endre passord names
// the missing current password, Offentlig profil's hint follows the switch,
// Eksporter data picks items with check rows, the chart names its dark bar,
// Analyse's period is a radio group, a notice's long press opens Flere
// valg, the empty Varsler list says what comes there, and Profil's rows
// open their pages.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ProfileScreen from "@/features/profile/ProfileScreen";
import { Chart } from "@/components/ui";
import NotificationsScreen from "@/features/notifications/NotificationsScreen";
import { notificationPerson } from "@/features/notifications/notificationFilters";
import { ExportSheet } from "@/features/settings/ExportSheet";
import {
  AccountScreen,
  ChangePasswordScreen,
} from "@/features/settings/SettingsPages";
import { SeeYouRows } from "@/features/settings/privacyRows";
import { WorkspaceAnalytics } from "@/features/workspace/WorkspaceScreens";
import { experienceById, MOCK_NOTIFICATIONS, placeById } from "@/fixtures";
import { resetNotificationReads } from "@/hooks/useNotificationReads";
import { viewer } from "@/lib/newAccount";
import { resetPrivacyPrefs } from "@/lib/privacyPrefs";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: jest.fn(),
    replace: jest.fn(),
    navigate: jest.fn(),
    dismissTo: jest.fn(),
    canGoBack: () => true,
    canDismiss: () => false,
    dismissAll: jest.fn(),
  },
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
  act(() => {
    resetPrivacyPrefs();
    resetNotificationReads();
  });
});

const disabled = (label: string) =>
  screen.getByRole("button", { name: label }).props.accessibilityState
    ?.disabled;

describe("Kontoinformasjon (ACCOUNT-02, ACCOUNT-03)", () => {
  it("saves only after a change", () => {
    render(<AccountScreen />, { wrapper });
    expect(disabled("Lagre endringer")).toBe(true);
    fireEvent.changeText(screen.getByDisplayValue("+47 912 34 567"), "+47 1");
    expect(disabled("Lagre endringer")).toBe(false);
  });

  it("links to Slett konto at the foot", () => {
    render(<AccountScreen />, { wrapper });
    fireEvent.press(screen.getByRole("button", { name: "Slett konto" }));
    expect(mockPush).toHaveBeenCalledWith("/settings/delete");
  });
});

describe("Endre passord (ACCOUNT-32)", () => {
  // Controls review 2026-12-24, item 101: the button always takes the tap
  // and names what is missing under its field, as Lag nytt passord does.
  it("names the missing current password when the button is pressed", () => {
    render(<ChangePasswordScreen />, { wrapper });
    const line = "Skriv inn passordet du har nå.";
    expect(screen.queryByText(line)).toBeNull();
    fireEvent.changeText(screen.getByLabelText("Nytt passord"), "abc");
    expect(screen.queryByText(line)).toBeNull();
    fireEvent.press(screen.getByText("Lagre nytt passord"));
    expect(screen.getByText(line)).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText("Nåværende passord"), "x");
    expect(screen.queryByText(line)).toBeNull();
  });
});

describe("Offentlig profil (ACCOUNT-31)", () => {
  it("the hint follows the switch", () => {
    render(<SeeYouRows />, { wrapper });
    expect(screen.getByText("Alle kan se profilen din")).toBeTruthy();
    fireEvent(
      screen.getByRole("switch", { name: /Offentlig profil/ }),
      "valueChange",
      false,
    );
    expect(screen.getByText("Profilen din er ikke offentlig")).toBeTruthy();
    expect(screen.queryByText("Alle kan se profilen din")).toBeNull();
  });
});

describe("Eksporter data (ACCOUNT-25)", () => {
  it("picks items with check rows and needs at least one", () => {
    render(<ExportSheet visible onClose={jest.fn()} />, { wrapper });
    expect(screen.queryAllByRole("switch")).toHaveLength(0);
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes).toHaveLength(5);
    const on = boxes.filter((b) => b.props.accessibilityState?.checked);
    expect(on).toHaveLength(4);
    for (const b of on) fireEvent.press(b);
    expect(screen.getByText("Velg minst én ting å eksportere.")).toBeTruthy();
    expect(disabled("Be om eksport")).toBe(true);
  });
});

describe("Chart (ACCOUNT-16)", () => {
  it("names the dark bar in a legend", () => {
    render(<Chart values={[10, 40, 90]} accessibilityLabel="Visninger" />);
    // Hidden from screen readers: the chart's value already says it.
    expect(
      screen.getByText("Nåværende periode", { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  it("has no legend without a highlighted bar", () => {
    render(
      <Chart
        values={[10, 40, 90]}
        accessibilityLabel="Visninger"
        highlightLast={false}
      />,
    );
    expect(
      screen.queryByText("Nåværende periode", { includeHiddenElements: true }),
    ).toBeNull();
  });
});

describe("Analyse (ACCOUNT-17)", () => {
  it("the period is a radio group", () => {
    render(<WorkspaceAnalytics />, { wrapper });
    const radios = screen.getAllByRole("radio");
    expect(radios.map((r) => r.props.accessibilityLabel ?? "")).toEqual(
      expect.arrayContaining([
        expect.stringContaining("Uke"),
        expect.stringContaining("Måned"),
        expect.stringContaining("Total"),
      ]),
    );
  });
});

describe("Varsler (ACCOUNT-12)", () => {
  it("a long press on a notice opens Flere valg", () => {
    render(<NotificationsScreen />, { wrapper });
    // A row about one person peeks at their profile instead (2026-12-19,
    // profilePeek.test.tsx); any other notice keeps the menu.
    const n = MOCK_NOTIFICATIONS.find(
      (x) => x.type !== "follow" && !notificationPerson(x),
    )!;
    const row = screen
      .getAllByHintText("Åpner det varselet gjelder")
      .find((r) => String(r.props.accessibilityLabel).startsWith(n.actorName))!;
    fireEvent(row, "longPress");
    expect(
      screen.getByRole("button", { name: "Ikke interessert" }),
    ).toBeTruthy();
  });
});

describe("Profil (ACCOUNT-30)", () => {
  it("an experience row opens its page", () => {
    const a = viewer().activity[0];
    const exp = a ? experienceById(a.experienceId) : undefined;
    if (!exp) throw new Error("no activity");
    render(<ProfileScreen />, { wrapper });
    fireEvent.press(screen.getAllByText(exp.title).at(-1)!);
    expect(mockPush).toHaveBeenCalledWith(`/experience/${exp.id}`);
  });

  it("a place row opens its page", () => {
    const v = viewer().visited[0];
    const place = v ? placeById(v.placeId) : undefined;
    if (!place) throw new Error("no places");
    render(<ProfileScreen />, { wrapper });
    // The tabs are icons now (user 2026-12-18); their names are spoken.
    fireEvent.press(screen.getByRole("tab", { name: "Steder" }));
    fireEvent.press(screen.getAllByText(place.name).at(-1)!);
    expect(mockPush).toHaveBeenCalledWith(`/place/${place.id}`);
  });
});
