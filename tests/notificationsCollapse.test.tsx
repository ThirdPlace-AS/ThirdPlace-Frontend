// Phase 18 (screen benchmark, "Chat, groups, alerts"): Varsler collapses
// same-kind notices in a time group (the type filter pills were removed
// 2026-11-26).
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
import { SafeAreaProvider } from "react-native-safe-area-context";

import NotificationsScreen from "@/features/notifications/NotificationsScreen";
import {
  MOCK_NOTIFICATIONS,
  notificationGroup,
  type MockNotification,
} from "@/fixtures";
import {
  resetNotificationReads,
  useNotificationReads,
} from "@/hooks/useNotificationReads";
import { collapseNotifications, entryActor } from "@/lib/collapseNotifications";
import { resetFollowing } from "@/lib/following";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: () => true,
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

const week = MOCK_NOTIFICATIONS.filter(
  (n) => notificationGroup(n.minutesAgo) === "Siste 7 dager",
);
const follows = week.filter((n) => n.type === "follow");

beforeEach(() => {
  mockPush.mockClear();
});
afterEach(() => {
  act(() => {
    resetNotificationReads();
    resetFollowing();
  });
});

describe("collapsing", () => {
  it("collapses new followers, keeps other kinds apart", () => {
    const entries = collapseNotifications(week);
    const followEntry = entries.find((e) => e.items[0]?.type === "follow");
    expect(followEntry?.items.map((n) => n.id)).toEqual(
      follows.map((n) => n.id),
    );
    expect(entries).toHaveLength(week.length - follows.length + 1);
    expect(entryActor(followEntry!)).toBe(
      `${follows[0]?.actorName} og ${follows.length - 1} andre`,
    );
  });

  it("joins collapse per experience; one other reads «annen»", () => {
    const base = MOCK_NOTIFICATIONS.find((n) => n.type === "join")!;
    const twin: MockNotification = { ...base, id: "x", actorName: "Ola" };
    const other: MockNotification = {
      ...base,
      id: "y",
      target: { kind: "experience", id: "zzz" },
    };
    const entries = collapseNotifications([base, twin, other]);
    expect(entries.map((e) => e.items.length)).toEqual([2, 1]);
    expect(entryActor(entries[0]!)).toBe(`${base.actorName} og 1 annen`);
  });
});

describe("Varsler", () => {
  it("folds every new follower into «Nye følgere»; a tap opens Følgere and reads them", () => {
    // User 2026-12-19: one row at the top for all of them, whatever the day.
    const all = MOCK_NOTIFICATIONS.filter((n) => n.type === "follow");
    const reads = renderHook(() => useNotificationReads());
    render(<NotificationsScreen />, { wrapper });
    const row = screen.getByTestId("notification-followers");
    const actor = `${all[0]?.actorName} og ${all.length - 1} andre`;
    expect(screen.getByText(actor)).toBeTruthy();
    expect(screen.getByText("Nye følgere")).toBeTruthy();
    fireEvent.press(row);
    expect(mockPush).toHaveBeenCalledWith("/profile/followers");
    const read = reads.result.current.readIds;
    expect(all.every((n) => read.has(n.id))).toBe(true);
  });
});
