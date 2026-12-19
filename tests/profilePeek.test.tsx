// Hold on a person to peek at their profile, as Instagram (user 2026-12-19,
// «Add the effect that happens when u hold on a profile in Instagram»,
// picked «Every person photo/row»): the card, its three actions, the rows
// that open it and the ones that must not.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ListRow } from "@/components/ui";
import { MOCK_NOTIFICATIONS, people } from "@/fixtures";
import { directChatFor } from "@/fixtures/created";
import NotificationsScreen from "@/features/notifications/NotificationsScreen";
import { notificationPerson } from "@/features/notifications/notificationFilters";
import { PersonPeekHost } from "@/features/people/PersonPeek";
import PersonFollowsScreen from "@/features/people/PersonFollowsScreen";
import {
  closePersonPeek,
  openPersonPeek,
  PEEK_ACTION_LABEL,
  peekProps,
  personPeekId,
} from "@/features/people/profilePeek";
import { resetNotificationReads } from "@/hooks/useNotificationReads";
import { graphFollowers } from "@/lib/followGraph";
import { resetFollowing, useFollowing } from "@/lib/following";

const mockPush = jest.fn();
let mockParams: Record<string, string> = {};
let mockPath = "/";
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: jest.fn(),
    replace: jest.fn(),
    navigate: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => mockParams,
  usePathname: () => mockPath,
  useFocusEffect: () => {},
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>
      {children}
      <PersonPeekHost />
    </SafeAreaProvider>
  );
}

afterEach(() => {
  act(() => {
    closePersonPeek();
    resetFollowing();
    resetNotificationReads();
  });
  mockPush.mockClear();
});

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

describe("the peek's store", () => {
  it("opens only for someone with a page", () => {
    expect(peekProps(undefined)).toEqual({});
    expect(peekProps("nobody")).toEqual({});
    expect(openPersonPeek("nobody")).toBe(false);
    expect(personPeekId()).toBeNull();
    act(() => {
      openPersonPeek("u1");
    });
    expect(personPeekId()).toBe("u1");
  });

  it("gives a screen reader the same choice as the long press", () => {
    const props = peekProps("u1");
    expect(props.accessibilityActions).toEqual([
      { name: "longpress", label: PEEK_ACTION_LABEL },
    ]);
    act(() =>
      props.onAccessibilityAction?.({
        nativeEvent: { actionName: "longpress" },
      } as never),
    );
    expect(personPeekId()).toBe("u1");
  });
});

describe("the card", () => {
  const maria = people.find((p) => p.id === "u1")!;

  it("shows the person and opens their page", () => {
    render(<></>, { wrapper });
    act(() => {
      openPersonPeek(maria.id);
    });
    const card = screen.getByTestId("person-peek");
    expect(within(card).getByRole("header", { name: maria.name })).toBeTruthy();
    expect(
      within(card).getByText(`${maria.handle} · ${maria.area}`),
    ).toBeTruthy();
    fireEvent.press(within(card).getByRole("button", { name: "Se profil" }));
    expect(mockPush).toHaveBeenLastCalledWith(`/people/${maria.id}`);
    expect(personPeekId()).toBeNull();
  });

  it("messages and follows from the card", () => {
    const following = { current: new Set<string>() as ReadonlySet<string> };
    function Spy() {
      following.current = useFollowing();
      return null;
    }
    render(<Spy />, { wrapper });
    act(() => {
      openPersonPeek(maria.id);
    });
    const card = screen.getByTestId("person-peek");
    const was = following.current.has(maria.id);
    fireEvent.press(
      within(card).getByRole("button", {
        name: was ? `Slutt å følge ${maria.name}` : new RegExp(`^Følg`),
      }),
    );
    expect(following.current.has(maria.id)).toBe(!was);
    fireEvent.press(within(card).getByRole("button", { name: "Melding" }));
    expect(mockPush).toHaveBeenLastCalledWith(`/chat/${directChatFor(maria)}`);
  });

  it("closes when a page opens under it", () => {
    const view = render(<></>, { wrapper });
    act(() => {
      openPersonPeek(maria.id);
    });
    mockPath = "/notifications";
    view.rerender(<></>);
    expect(personPeekId()).toBeNull();
    mockPath = "/";
  });

  it("closes from a tap beside it", () => {
    render(<></>, { wrapper });
    act(() => {
      openPersonPeek(maria.id);
    });
    fireEvent.press(screen.getByRole("button", { name: "Lukk" }));
    expect(personPeekId()).toBeNull();
  });
});

describe("rows that peek", () => {
  it("a person in a follow list", () => {
    mockParams = { id: "u8", tab: "followers" };
    render(<PersonFollowsScreen />, { wrapper });
    const p = graphFollowers("u8")[0]!;
    fireEvent(
      screen.getByRole("button", { name: new RegExp(`^${escape(p.name)}, `) }),
      "longPress",
    );
    expect(personPeekId()).toBe(p.id);
    expect(screen.getByTestId("person-peek")).toBeTruthy();
  });

  it("a Varsler row about one person, not the row of new followers", () => {
    render(<NotificationsScreen />, { wrapper });
    const n = MOCK_NOTIFICATIONS.find(
      (x) => x.type !== "follow" && notificationPerson(x),
    )!;
    const row = screen.getAllByRole("button", {
      name: new RegExp(`^${escape(n.actorName)} ${escape(n.text)}`),
    })[0]!;
    fireEvent(row, "longPress");
    expect(personPeekId()).toBe(notificationPerson(n)!.id);
    act(() => closePersonPeek());
    fireEvent(screen.getByTestId("notification-followers"), "longPress");
    expect(personPeekId()).toBeNull();
  });

  it("names the long press for a screen reader on a ListRow", () => {
    render(
      <ListRow
        title="Maria Movik"
        onPress={() => {}}
        onLongPress={() => {}}
        longPressLabel={PEEK_ACTION_LABEL}
      />,
      { wrapper },
    );
    expect(
      screen.getByRole("button", { name: "Maria Movik" }).props
        .accessibilityActions,
    ).toEqual([{ name: "longpress", label: PEEK_ACTION_LABEL }]);
  });
});
