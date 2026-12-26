// Varsler's swipe actions and Filtrer (user 2026-11-27, 0561, Instagram's
// notifications): a row swipes left to «…» (Ikke interessert, Blokker) and
// Slett (at once, Angre in the toast: founder 2026-12-25); Filtrer keeps chosen kinds of notice or only people you
// follow, with Fjern alt and Bruk. User 2026-11-27: «…» Fjern følger, Filtrer's
// Verifisert, and Merk alle lest inside Filtrer's sheet.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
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
  NO_NOTIFICATION_FILTER,
  NOTIFICATION_CATEGORIES,
  applyNotificationFilter,
  notificationPerson,
  notificationVerified,
} from "@/features/notifications/notificationFilters";
import { MOCK_NOTIFICATIONS, visibleNotifications } from "@/fixtures";
import {
  resetNotificationReads,
  useNotificationReads,
} from "@/hooks/useNotificationReads";
import { followerPeople, resetFollowing } from "@/lib/following";

// The first row's «…» or Slett. Gesture Handler 3 keeps a closed row's swipe
// buttons untouchable (pointerEvents "none" until it is swiped open), which
// Jest cannot do; the row's accessibility actions call the same handlers.
function rowAction(actionName: "more" | "delete") {
  const row = screen.UNSAFE_root.findAll(
    (n) =>
      typeof n.type === "string" && Array.isArray(n.props.accessibilityActions),
  )[0]!;
  fireEvent(row, "accessibilityAction", { nativeEvent: { actionName } });
}

// The toast's Angre, read from the call (the toast host is not mounted here).
type ToastArg = {
  title: string;
  action?: { label: string; onPress: () => void };
};
const mockToasts: ToastArg[] = [];
jest.mock("@/components/Toast", () => {
  const actual =
    jest.requireActual<typeof import("@/components/Toast")>(
      "@/components/Toast",
    );
  return {
    ...actual,
    showToast: (t: ToastArg) => mockToasts.push(t),
  };
});

jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    dismissTo: jest.fn(),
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

afterEach(() => {
  jest.useRealTimers();
  act(() => {
    resetNotificationReads();
    resetFollowing();
  });
});

const all = visibleNotifications(MOCK_NOTIFICATIONS);

describe("applyNotificationFilter", () => {
  it("no filter keeps every notice", () => {
    expect(
      applyNotificationFilter(all, NO_NOTIFICATION_FILTER, new Set()),
    ).toEqual(all);
  });

  it("keeps only the picked kinds", () => {
    const kept = applyNotificationFilter(
      all,
      { types: new Set(["follow"]), onlyFollowing: false, onlyVerified: false },
      new Set(),
    );
    expect(kept.length).toBeGreaterThan(0);
    expect(kept.every((n) => n.type === "follow")).toBe(true);
  });

  it("Personer du følger keeps notices from people you follow", () => {
    const someone = all.map(notificationPerson).find(Boolean)!;
    const kept = applyNotificationFilter(
      all,
      { types: new Set(), onlyFollowing: true, onlyVerified: false },
      new Set([someone.id]),
    );
    expect(kept.length).toBeGreaterThan(0);
    expect(kept.every((n) => notificationPerson(n)?.id === someone.id)).toBe(
      true,
    );
  });

  it("Verifisert keeps verified people and verified businesses", () => {
    const kept = applyNotificationFilter(
      all,
      { types: new Set(), onlyFollowing: false, onlyVerified: true },
      new Set(),
    );
    expect(kept.length).toBeGreaterThan(0);
    expect(kept.length).toBeLessThan(all.length);
    expect(kept.every(notificationVerified)).toBe(true);
    // A place actor counts through its verified business.
    expect(kept.some((n) => !notificationPerson(n))).toBe(true);
  });
});

describe("Varsler swipe actions", () => {
  // A hub reached from the bell, like Innstillinger: the back button on its
  // own row and the large h1 title under it (apple-design pass, #1).
  it("opens with the hub's large title", () => {
    render(<NotificationsScreen />, { wrapper });
    // The bar title of a deeper page carries no header role.
    expect(screen.getByRole("header", { name: "Varsler" })).toBeTruthy();
    expect(screen.getByLabelText("Tilbake")).toBeTruthy();
  });

  // Controls review 2026-12-24, item 11: the row TalkBack lands on carries
  // «Flere valg» and «Slett» itself, not a wrapper around it.
  it("the focusable row carries Flere valg and Slett", () => {
    render(<NotificationsScreen />, { wrapper });
    const withActions = screen.UNSAFE_root.findAll(
      (n) =>
        typeof n.type === "string" &&
        Array.isArray(n.props.accessibilityActions),
    );
    const row = withActions[0]!;
    expect(row.props.accessible).toBe(true);
    const labels = (
      row.props.accessibilityActions as { name: string; label?: string }[]
    ).map((a) => a.label);
    expect(labels).toEqual(expect.arrayContaining(["Flere valg", "Slett"]));
  });

  // Founder 2026-12-25 (controls review #126): no question first.
  it("Slett removes the notice at once and Angre brings it back", () => {
    mockToasts.length = 0;
    const reads = renderHook(() => useNotificationReads());
    const before = reads.result.current.items.length;
    render(<NotificationsScreen />, { wrapper });
    rowAction("delete");
    expect(screen.queryByText("Vil du slette dette varselet?")).toBeNull();
    reads.rerender({});
    expect(reads.result.current.items.length).toBeLessThan(before);
    const angre = mockToasts.at(-1)?.action;
    expect(angre?.label).toBe("Angre");
    act(() => angre!.onPress());
    reads.rerender({});
    expect(reads.result.current.items.length).toBe(before);
  });

  it("«…» hides a notice with Ikke interessert", () => {
    const reads = renderHook(() => useNotificationReads());
    const before = reads.result.current.items.length;
    render(<NotificationsScreen />, { wrapper });
    rowAction("more");
    fireEvent.press(screen.getByRole("button", { name: "Ikke interessert" }));
    reads.rerender({});
    expect(reads.result.current.items.length).toBeLessThan(before);
  });

  it("«…» Fjern følger removes a follower; others get no such action", () => {
    const before = followerPeople().length;
    render(<NotificationsScreen />, { wrapper });
    // The first row is Maria Movik's join under «Nye»; she follows you.
    rowAction("more");
    fireEvent.press(screen.getByRole("button", { name: "Fjern følger" }));
    expect(followerPeople().length).toBe(before - 1);
    // No Følg tilbake once they no longer follow you.
    expect(screen.queryByLabelText("Følg tilbake Jonas Berg")).toBeNull();
    rowAction("more");
    expect(screen.queryByRole("button", { name: "Fjern følger" })).toBeNull();
  });
});

describe("Filtrer", () => {
  it("Bruk keeps the picked kind, Fjern alt clears the picks", () => {
    render(<NotificationsScreen />, { wrapper });
    fireEvent.press(screen.getByLabelText("Filtrer"));
    fireEvent.press(screen.getByRole("checkbox", { name: "Følgere" }));
    fireEvent.press(screen.getByRole("button", { name: "Bruk" }));
    expect(screen.getByLabelText("Filtrer, filter på")).toBeTruthy();
    // Only follow notices remain: no message or join text from the others.
    const others = all.filter((n) => n.type !== "follow");
    for (const n of others) {
      expect(screen.queryByText(n.text, { exact: false })).toBeNull();
    }
    fireEvent.press(screen.getByLabelText("Filtrer, filter på"));
    fireEvent.press(screen.getByRole("button", { name: "Fjern alt" }));
    fireEvent.press(screen.getByRole("button", { name: "Bruk" }));
    expect(screen.getByLabelText("Filtrer")).toBeTruthy();
  });

  // Phone walk 2026-12-20 could not reach this (the new account had no
  // notices): a filter that leaves nothing says so and offers to clear it,
  // without «Du er helt oppdatert» above it (0913).
  it("a filter that leaves nothing says so and clears in one tap", () => {
    const kind = NOTIFICATION_CATEGORIES.find(
      (c) =>
        c.type !== "follow" &&
        all.some((n) => n.type === c.type) &&
        applyNotificationFilter(
          all,
          {
            types: new Set([c.type]),
            onlyFollowing: false,
            onlyVerified: true,
          },
          new Set(),
        ).length === 0,
    );
    expect(kind).toBeDefined();
    render(<NotificationsScreen />, { wrapper });
    fireEvent.press(screen.getByLabelText("Filtrer"));
    fireEvent.press(screen.getByRole("checkbox", { name: kind!.label }));
    fireEvent.press(screen.getByRole("checkbox", { name: "Verifisert" }));
    fireEvent.press(screen.getByRole("button", { name: "Bruk" }));
    expect(screen.getByText("Ingen varsler passer filteret")).toBeTruthy();
    expect(screen.queryByText("Ingen varsler ennå")).toBeNull();
    expect(screen.queryByText("Du er helt oppdatert")).toBeNull();
    fireEvent.press(screen.getByRole("button", { name: "Fjern filteret" }));
    expect(screen.getByLabelText("Filtrer")).toBeTruthy();
    expect(screen.queryByText("Ingen varsler passer filteret")).toBeNull();
  });

  it("Merk alle lest sits in the sheet, not the header", () => {
    render(<NotificationsScreen />, { wrapper });
    expect(screen.queryByText("Merk alle lest")).toBeNull();
    expect(screen.getAllByLabelText(/, ulest$/).length).toBeGreaterThan(0);
    fireEvent.press(screen.getByLabelText("Filtrer"));
    fireEvent.press(screen.getByRole("button", { name: "Merk alle lest" }));
    expect(screen.queryAllByLabelText(/, ulest$/)).toHaveLength(0);
    fireEvent.press(screen.getByLabelText("Filtrer"));
    expect(
      screen.getByRole("button", { name: "Merk alle lest" }).props
        .accessibilityState?.disabled,
    ).toBe(true);
  });
});
