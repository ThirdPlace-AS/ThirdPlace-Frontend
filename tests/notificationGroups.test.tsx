// Phase 16 (section benchmark): Varsler sits under time groups (Instagram's
// I dag / I går / Siste 7 dager / Siste 30 dager / Tidligere since 0883),
// and a new follower can be followed back on the card itself.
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

import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import NotificationsScreen from "@/features/notifications/NotificationsScreen";
import {
  notificationActorPhoto,
  notificationThumb,
} from "@/features/notifications/notificationFilters";
import {
  MOCK_NOTIFICATIONS,
  NOTIFICATION_GROUPS,
  notificationGroup,
} from "@/fixtures";
import {
  resetNotificationReads,
  useNotificationReads,
} from "@/hooks/useNotificationReads";
import { resetFollowing } from "@/lib/following";

const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: jest.fn(),
    replace: (h: unknown) => mockReplace(h),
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

beforeEach(() => {
  mockPush.mockClear();
});
afterEach(() => {
  act(() => {
    resetNotificationReads();
    resetFollowing();
  });
});

describe("Varsler groups", () => {
  it("shows the time groups in order, each with its own cards", () => {
    render(<NotificationsScreen />, { wrapper });
    const headers = screen.getAllByRole("header").map((h) => {
      const c = h.props.children;
      return Array.isArray(c) ? c.join("") : String(c);
    });
    const groups: string[] = NOTIFICATION_GROUPS.filter((g) =>
      MOCK_NOTIFICATIONS.some((n) => notificationGroup(n.minutesAgo) === g),
    );
    expect(headers.filter((h) => groups.includes(h))).toEqual(groups);
  });
});

describe("Varsler laid out as Instagram's activity list (0874)", () => {
  it("puts each group's flat rows under a bold heading, «Nye» first", () => {
    render(<NotificationsScreen />, { wrapper });
    const groups = screen.getAllByTestId("notification-group");
    // New followers sit in «Nye følgere»; the rest go to «Nye» while
    // unread, else to their time group (2026-12-19).
    const rest = MOCK_NOTIFICATIONS.filter((n) => n.type !== "follow");
    const present = [
      ...(rest.some((n) => !n.read) ? ["Nye"] : []),
      ...NOTIFICATION_GROUPS.filter((t) =>
        rest.some((n) => n.read && notificationGroup(n.minutesAgo) === t),
      ),
    ];
    expect(groups).toHaveLength(present.length);
    const headers = screen
      .getAllByRole("header")
      .map((h) => String(h.props.children))
      .filter((h) => present.includes(h));
    expect(headers).toEqual(present);
    expect(groups).toHaveLength(present.length);
    for (const title of present) {
      const heading = screen.getByRole("header", { name: title });
      const cls = String(heading.props.className);
      expect(cls).toContain("text-title");
      expect(cls).not.toContain("text-muted");
    }
    // No rounded cards around the rows any more.
    for (const g of groups) {
      expect(JSON.stringify(g.props.className ?? "")).not.toContain(
        "rounded-md",
      );
    }
  });

  it("stacks two photos on a row of several people", () => {
    render(<NotificationsScreen />, { wrapper });
    const stacks = screen.getAllByTestId("notification-avatar-stack");
    expect(stacks.length).toBeGreaterThan(0);
    // Two 40 px faces corner to corner in the 56 px face square (user
    // 2026-12-25, the Instagram reference).
    expect(stacks[0]!.props.style).toMatchObject({ width: 56, height: 56 });
  });
});

describe("Følg tilbake", () => {
  const follower = MOCK_NOTIFICATIONS.find((n) => n.type === "follow")!;
  // One follower notice left: it keeps a row of its own with the button.
  const leaveOne = () => {
    const reads = renderHook(() => useNotificationReads());
    act(() =>
      reads.result.current.dismiss(
        MOCK_NOTIFICATIONS.filter(
          (n) => n.type === "follow" && n.id !== follower.id,
        ).map((n) => n.id),
      ),
    );
  };

  it("follows back on the card without opening the profile", () => {
    leaveOne();
    render(<NotificationsScreen />, { wrapper });
    fireEvent.press(
      screen.getByLabelText(`Følg tilbake ${follower.actorName}`),
    );
    expect(
      screen.getByLabelText(`Slutt å følge ${follower.actorName}`),
    ).toBeTruthy();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("several new followers share «Nye følgere», with no button", () => {
    render(<NotificationsScreen />, { wrapper });
    expect(screen.getByTestId("notification-followers")).toBeTruthy();
    expect(screen.queryByText("Følg tilbake")).toBeNull();
  });

  // Review 2026-11-18 IJ2: a guest has no notices of their own; the page is
  // locked with a sign-in button instead of the demo account's list.
  it("a guest sees the lock, not the account's notices", () => {
    const guest = renderHook(() => useGuestMode());
    act(() => guest.result.current.setGuest(true));
    render(<NotificationsScreen />, { wrapper });
    expect(screen.getByText("Logg inn for å se varslene dine.")).toBeTruthy();
    expect(
      screen.queryByLabelText(`Følg tilbake ${follower.actorName}`),
    ).toBeNull();
    // The guest page carries both buttons itself (walk 4, 2026-12-25): Logg
    // inn goes straight to its page, as the sign-in sheet's button did.
    expect(screen.getByRole("button", { name: "Opprett konto" })).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "Logg inn" }));
    expect(mockReplace).toHaveBeenCalledWith("/login");
    act(() => guest.result.current.setGuest(false));
  });
});

describe("Varsler as Instagram's activity (0883)", () => {
  it("draws no unread dots: «Nye» holds what is new", () => {
    render(<NotificationsScreen />, { wrapper });
    expect(
      screen.UNSAFE_queryAllByProps({
        className: "h-2 w-2 rounded-full bg-ember",
      }),
    ).toHaveLength(0);
    // A screen reader still hears it.
    expect(screen.getAllByLabelText(/, ulest$/).length).toBeGreaterThan(0);
  });

  it("shows a place that acts by its own photo, with no second copy", () => {
    const n = MOCK_NOTIFICATIONS.find(
      (x) => x.target.kind === "reviews" && x.actorName === "Oslo Kaffebar",
    );
    if (!n) throw new Error("no place notice");
    expect(notificationActorPhoto(n)).toBeTruthy();
    expect(notificationThumb(n)).toBeUndefined();
    // A group chat has no photo and keeps its initials.
    const chat = MOCK_NOTIFICATIONS.find((x) => x.target.kind === "chat");
    if (chat) expect(notificationActorPhoto(chat)).toBeUndefined();
  });
});
