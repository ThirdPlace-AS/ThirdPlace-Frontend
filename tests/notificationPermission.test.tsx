// HIG review Medium M3 (0848): Varsler shows what the phone allows, and the
// reminder toast for blocked notifications opens the phone's settings.
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import { Linking } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { joinedActions } from "@/components/experience/joinedActions";
import { experiences } from "@/fixtures";
import { NotificationSettingsScreen } from "@/features/settings/SettingsPages";

type Permission = "granted" | "ask" | "blocked" | "unavailable";
let mockPermission: Permission = "granted";
const mockAsk = jest.fn(async () => {
  mockPermission = "granted";
  return "granted" as const;
});
let mockReminderResult = "denied";
jest.mock("@/lib/reminders", () => ({
  readNotificationPermission: jest.fn(async () => mockPermission),
  askNotificationPermission: () => mockAsk(),
  reminderTimes: () => [{ at: new Date(), label: "om en time" }],
  setReminders: jest.fn(async () => mockReminderResult),
  cancelReminders: jest.fn(async () => {}),
}));

const mockShowToast = jest.fn();
jest.mock("@/components/Toast", () => ({
  ...(jest.requireActual("@/components/Toast") as object),
  showToast: (t: unknown) => mockShowToast(t),
}));

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: () => {},
  useLocalSearchParams: () => ({}),
  useNavigation: () => ({ reset: jest.fn() }),
}));

const wrap = (ui: React.ReactElement) =>
  render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      {ui}
    </SafeAreaProvider>,
  );

beforeEach(() => {
  mockPermission = "granted";
  mockAsk.mockClear();
  mockShowToast.mockClear();
});

describe("Varsler (ACCOUNT-08)", () => {
  it("says nothing extra while the phone allows notifications", async () => {
    wrap(<NotificationSettingsScreen />);
    await act(async () => {});
    expect(screen.queryByText("Åpne innstillinger")).toBeNull();
    expect(screen.queryByText("Slå på varsler")).toBeNull();
    expect(screen.getByText("Opplevelser")).toBeTruthy();
  });

  it("sends a blocked person to the phone's settings", async () => {
    mockPermission = "blocked";
    const open = jest
      .spyOn(Linking, "openSettings")
      .mockResolvedValue(undefined);
    try {
      wrap(<NotificationSettingsScreen />);
      await screen.findByText("Varsler er slått av for ThirdPlace");
      fireEvent.press(screen.getByText("Åpne innstillinger"));
      expect(open).toHaveBeenCalledTimes(1);
    } finally {
      open.mockRestore();
    }
  });

  it("asks the phone when it has not been asked, then reads it again", async () => {
    mockPermission = "ask";
    wrap(<NotificationSettingsScreen />);
    await screen.findByText("Varsler er ikke slått på ennå");
    await act(async () => {
      fireEvent.press(screen.getByText("Slå på varsler"));
    });
    expect(mockAsk).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(screen.queryByText("Slå på varsler")).toBeNull(),
    );
  });
});

describe("Minn meg på det, notifications blocked (ACCOUNT-09)", () => {
  it("the toast offers the phone's settings", async () => {
    mockReminderResult = "denied";
    const experience = experiences[0]!;
    const start = new Date(Date.now() + 3 * 60 * 60 * 1000);
    const remind = joinedActions(experience, {
      id: "s1",
      start,
      end: new Date(start.getTime() + 60 * 60 * 1000),
    }).find((a) => a.label === "Minn meg på det")!;
    await act(async () => remind.onPress());
    await waitFor(() => expect(mockShowToast).toHaveBeenCalledTimes(1));
    const toast = mockShowToast.mock.calls[0]?.[0] as {
      title: string;
      action?: { label: string; onPress: () => void };
    };
    expect(toast.title).toBe("Varsler er slått av for ThirdPlace");
    expect(toast.action?.label).toBe("Åpne innstillinger");
    const open = jest
      .spyOn(Linking, "openSettings")
      .mockResolvedValue(undefined);
    try {
      toast.action?.onPress();
      expect(open).toHaveBeenCalledTimes(1);
    } finally {
      open.mockRestore();
    }
  });
});
