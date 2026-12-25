// Walk 4 (user 2026-12-25, Instagram's requests): an invite in Varsler has
// «Godta» and «Avslå». Godta opens the experience page with who invited you
// and asks it for its own Bli med (nothing is joined from Varsler); Avslå
// takes the invite off the list with Angre in the toast; the row opens the
// page with who invited you.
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
  resetExperienceJoins,
  useExperienceJoin,
} from "@/components/map/hooks/useExperienceJoin";
import { MOCK_NOTIFICATIONS } from "@/fixtures";
import { resetNotificationReads } from "@/hooks/useNotificationReads";
import { INVITED_BY_PARAM } from "@/lib/inviteParam";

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

const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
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

const invite = MOCK_NOTIFICATIONS.find((n) => n.type === "invite")!;
const page = `/experience/${invite.target.id}`;

afterEach(() => {
  mockPush.mockClear();
  mockToasts.length = 0;
  act(() => {
    resetNotificationReads();
    resetExperienceJoins();
  });
});

describe("Varsler invites", () => {
  it("Godta opens the page with who invited you and asks for Bli med", () => {
    render(<NotificationsScreen />, { wrapper });
    fireEvent.press(
      screen.getByLabelText(`Godta invitasjonen fra ${invite.actorName}`),
    );
    expect(mockPush).toHaveBeenLastCalledWith(
      `${page}?${INVITED_BY_PARAM}=u3&join=1`,
    );
  });

  it("the row opens the page with who invited you", () => {
    render(<NotificationsScreen />, { wrapper });
    fireEvent.press(
      screen.getByLabelText(new RegExp(`^${invite.actorName} inviterte deg`)),
    );
    expect(mockPush).toHaveBeenLastCalledWith(`${page}?${INVITED_BY_PARAM}=u3`);
  });

  it("once you are in, the two buttons go", () => {
    const { result } = renderHook(() =>
      useExperienceJoin(invite.target.id, "none"),
    );
    act(() => result.current[1]("joined"));
    render(<NotificationsScreen />, { wrapper });
    expect(
      screen.queryByLabelText(`Godta invitasjonen fra ${invite.actorName}`),
    ).toBeNull();
  });

  // Emulator check 2026-12-25: on the waiting list the invite is answered too.
  it("on the waiting list, the two buttons go as well", () => {
    const { result } = renderHook(() =>
      useExperienceJoin(invite.target.id, "none"),
    );
    act(() => result.current[1]("waitlisted"));
    render(<NotificationsScreen />, { wrapper });
    expect(
      screen.queryByLabelText(`Godta invitasjonen fra ${invite.actorName}`),
    ).toBeNull();
  });

  it("Avslå takes the invite off the list; Angre brings it back", () => {
    render(<NotificationsScreen />, { wrapper });
    fireEvent.press(
      screen.getByLabelText(`Avslå invitasjonen fra ${invite.actorName}`),
    );
    expect(
      screen.queryByLabelText(new RegExp(`^${invite.actorName} inviterte`)),
    ).toBeNull();
    const toast = mockToasts[mockToasts.length - 1]!;
    expect(toast.title).toBe("Invitasjonen er avslått");
    expect(toast.action?.label).toBe("Angre");
    act(() => toast.action?.onPress());
    expect(
      screen.getByLabelText(`Godta invitasjonen fra ${invite.actorName}`),
    ).toBeTruthy();
  });
});
