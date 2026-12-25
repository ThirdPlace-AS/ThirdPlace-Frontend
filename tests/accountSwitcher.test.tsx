// Review 2026-11-18 PR-08 (0526): the Profil tab's long press opens one
// sheet with the linked accounts, a ✓ on the active one and «Administrer
// kontoer» (its chip at Profil's top is gone, user 2026-11-26). The old
// mid-page card and the long-press tip are gone too.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ProfileScreen from "@/features/profile/ProfileScreen";
import {
  closeAccountSheet,
  openAccountSheet,
} from "@/components/AccountSwitcher";
import { Image } from "expo-image";

import { businesses, placeById } from "@/fixtures";
import { coverForPlace, libThumb, smallImage } from "@/fixtures/images";
import { getActiveBusinessId, resetActiveAccount } from "@/lib/activeAccount";
import { getMyProfile } from "@/lib/myProfile";

const mockPush = jest.fn();
const mockDismissTo = jest.fn();
const mockCanDismiss = jest.fn(() => false);
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: jest.fn(),
    replace: jest.fn(),
    navigate: jest.fn(),
    canGoBack: () => true,
    canDismiss: () => mockCanDismiss(),
    dismissTo: (h: unknown) => mockDismissTo(h),
  },
  // Profil's status bar style follows focus (0873).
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
  act(() => {
    closeAccountSheet();
    resetActiveAccount();
  });
  mockPush.mockClear();
  mockDismissTo.mockClear();
  mockCanDismiss.mockReturnValue(false);
  jest.useRealTimers();
});

const me = () => getMyProfile().name;
const biz = businesses[0]!;

describe("Bytt konto", () => {
  it("has no chip on Profil: the Profil tab's long hold opens the sheet", () => {
    // User 2026-11-26: the switch is the tab's long hold only.
    render(<ProfileScreen />, { wrapper });
    expect(screen.queryByLabelText(`Aktiv konto: ${me()}`)).toBeNull();
    expect(screen.queryByText("Bytt konto")).toBeNull();
    act(() => openAccountSheet());
    expect(screen.getByText("Bytt konto")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: `${me()}, Utforsker` }).props
        .accessibilityState,
    ).toMatchObject({ selected: true });
    expect(
      screen.getByRole("button", { name: `${biz.name}, Bedrift` }).props
        .accessibilityState,
    ).toMatchObject({ selected: false });
    // The old card and tip are gone.
    expect(screen.queryByText("Bytt til personlig")).toBeNull();
    expect(
      screen.queryByText("Hold inne Profil nederst for å bytte konto."),
    ).toBeNull();
  });

  it("the business row shows its own picture, not a glyph (B-09)", () => {
    render(<ProfileScreen />, { wrapper });
    act(() => openAccountSheet());
    const row = screen.getByRole("button", { name: `${biz.name}, Bedrift` });
    const photo = smallImage(libThumb(coverForPlace(placeById(biz.placeId)!)));
    expect(
      row.findAll((n) => n.type === Image && n.props.source === photo).length,
    ).toBeGreaterThan(0);
  });

  // Business review 2026-12-25 (B-08): the Profil tab itself turns into the
  // business's Arbeidsflate, so the pick no longer pushes /workspace; the
  // switch waits for the sheet to leave (tests/activeAccountTab.test.tsx
  // covers the tab).
  it("picking the business switches once the sheet has left, no page pushed", () => {
    jest.useFakeTimers();
    render(<ProfileScreen />, { wrapper });
    act(() => openAccountSheet());
    fireEvent.press(
      screen.getByRole("button", { name: `${biz.name}, Bedrift` }),
    );
    act(() => jest.advanceTimersByTime(300));
    expect(getActiveBusinessId()).toBe(biz.id);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("picking personal switches back and stays", () => {
    jest.useFakeTimers();
    render(<ProfileScreen />, { wrapper });
    act(() => openAccountSheet());
    fireEvent.press(
      screen.getByRole("button", { name: `${biz.name}, Bedrift` }),
    );
    act(() => jest.advanceTimersByTime(300));
    act(() => openAccountSheet());
    fireEvent.press(screen.getByRole("button", { name: `${me()}, Utforsker` }));
    act(() => jest.advanceTimersByTime(300));
    expect(getActiveBusinessId()).toBeNull();
    expect(mockDismissTo).not.toHaveBeenCalled();
  });

  it("picking personal from a pushed Arbeidsflate goes back to the Profil tab", () => {
    jest.useFakeTimers();
    mockCanDismiss.mockReturnValue(true);
    render(<ProfileScreen />, { wrapper });
    act(() => openAccountSheet());
    fireEvent.press(screen.getByRole("button", { name: `${me()}, Utforsker` }));
    act(() => jest.advanceTimersByTime(300));
    expect(mockDismissTo).toHaveBeenLastCalledWith("/profile");
  });

  it("manages accounts", () => {
    jest.useFakeTimers();
    render(<ProfileScreen />, { wrapper });
    expect(screen.queryByText("Administrer kontoer")).toBeNull();
    act(() => openAccountSheet());
    fireEvent.press(screen.getByText("Administrer kontoer"));
    act(() => jest.advanceTimersByTime(300));
    expect(mockPush).toHaveBeenLastCalledWith("/settings/linked");
  });
});
