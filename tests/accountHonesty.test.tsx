// HIG review Medium M2 (0847): account screens say only what is true.
// Totrinnsbekreftelse is off until its code is confirmed and asks before it
// is turned off; Inviter kontakter shares the link and claims no contacts;
// Aldersverifisering's methods are a choice that says it cannot start yet;
// Utbetalinger says why no bank account can be added.
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react-native";
import { Share } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import TwoFactor from "../app/two-factor";
import VerifyCode from "../app/verify-code";
import { InviteContactsScreen } from "@/features/people/ImportAndContacts";
import { setGuestMode } from "@/components/map/hooks/useGuestMode";
import { INVITE_LINK } from "@/features/people/inviteLink";
import AgeVerificationScreen from "@/features/settings/AgeVerificationScreen";
import { PayoutsScreen } from "@/features/workspace/PayoutsAndSubmissions";
import {
  enableTwoFactor,
  resetTwoFactor,
  twoFactorMethodOf,
  useTwoFactor,
} from "@/lib/twoFactor";

const mockPush = jest.fn();
const mockBack = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  Redirect: ({ href }: { href: string }) => {
    const { Text } =
      jest.requireActual<typeof import("react-native")>("react-native");
    return <Text>{`redirect:${href}`}</Text>;
  },
  router: {
    push: (h: unknown) => mockPush(h),
    back: () => mockBack(),
    replace: jest.fn(),
    dismissTo: jest.fn(),
    canGoBack: () => true,
    canDismiss: () => false,
    dismissAll: jest.fn(),
  },
  Link: ({ children }: { children: React.ReactNode }) => children,
  useFocusEffect: () => {},
  useLocalSearchParams: () => mockParams,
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
  mockPush.mockClear();
  mockBack.mockClear();
  mockParams = {};
  act(() => resetTwoFactor());
});

describe("Totrinnsbekreftelse (ACCOUNT-23)", () => {
  it("starts off, with no switch, and sets up through the code page", () => {
    wrap(<TwoFactor />);
    expect(screen.getByLabelText("Status: av")).toBeTruthy();
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.queryByText(/2FA/)).toBeNull();
    fireEvent.press(screen.getByText("Autentiseringsapp"));
    fireEvent.press(screen.getByText("Slå på totrinnsbekreftelse"));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: "/verify-code",
      params: { mode: "identity", method: "app" },
    });
  });

  it("the identity code turns it on with the method picked", () => {
    mockParams = { mode: "identity", method: "sms" };
    const view = wrap(<VerifyCode />);
    // Turning it on: no backup codes exist yet, so none are offered (0851).
    expect(screen.queryByText("Mistet tilgang?")).toBeNull();
    fireEvent.changeText(screen.getByLabelText("Kode, 6 siffer"), "123456");
    expect(mockBack).toHaveBeenCalledTimes(1);
    view.unmount();
    expect(renderHook(() => useTwoFactor()).result.current).toBe("sms");
  });

  it("a guest cannot turn it on from a deep link (review #7)", () => {
    mockParams = { mode: "identity", method: "sms" };
    act(() => setGuestMode(true));
    wrap(<VerifyCode />);
    expect(screen.getByText("redirect:/welcome")).toBeTruthy();
    act(() => setGuestMode(false));
    expect(renderHook(() => useTwoFactor()).result.current).toBeNull();
  });

  it("asks before it is turned off", () => {
    act(() => enableTwoFactor("sms"));
    wrap(<TwoFactor />);
    expect(screen.getByLabelText("Status: på, SMS")).toBeTruthy();
    fireEvent.press(screen.getByText("Slå av totrinnsbekreftelse"));
    expect(screen.getByText("Slå av totrinnsbekreftelse?")).toBeTruthy();
    fireEvent.press(screen.getByText("Behold"));
    expect(screen.getByLabelText("Status: på, SMS")).toBeTruthy();
    fireEvent.press(screen.getByText("Slå av totrinnsbekreftelse"));
    fireEvent.press(screen.getByText("Slå av"));
    expect(screen.getByLabelText("Status: av")).toBeTruthy();
  });

  it("reads only known methods from a route param", () => {
    expect(twoFactorMethodOf("sms")).toBe("sms");
    expect(twoFactorMethodOf("app")).toBe("app");
    expect(twoFactorMethodOf("email")).toBeNull();
    expect(twoFactorMethodOf(undefined)).toBeNull();
  });
});

describe("Inviter kontakter (ACCOUNT-24)", () => {
  it("shares the invitation link and claims no contacts", () => {
    const share = jest.spyOn(Share, "share").mockResolvedValue({
      action: Share.sharedAction,
      activityType: undefined,
    });
    try {
      wrap(<InviteContactsScreen />);
      expect(screen.queryByText("Gi tilgang til kontakter")).toBeNull();
      fireEvent.press(screen.getByText("Del invitasjonslenken"));
      expect(share).toHaveBeenCalledTimes(1);
      const arg = share.mock.calls[0]?.[0] as { message: string };
      expect(arg.message).toContain(INVITE_LINK);
      expect(screen.queryByText("Kontaktene er hentet")).toBeNull();
    } finally {
      share.mockRestore();
    }
  });
});

describe("Aldersverifisering (ACCOUNT-21)", () => {
  it("a method is a choice that says the check cannot start yet", () => {
    wrap(<AgeVerificationScreen />);
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(3);
    expect(screen.queryByText(/kan ikke startes ennå/)).toBeNull();
    fireEvent.press(screen.getByText("BankID"));
    expect(
      screen.getByText("Verifisering med BankID kan ikke startes ennå."),
    ).toBeTruthy();
    expect(
      screen
        .getAllByRole("radio")
        .filter((r) => r.props.accessibilityState?.checked),
    ).toHaveLength(1);
  });
});

describe("Utbetalinger (ACCOUNT-20)", () => {
  it("says why no bank account can be added, with no dead button", () => {
    wrap(<PayoutsScreen />);
    expect(screen.queryByText("+ Legg til bankkonto")).toBeNull();
    // Business review 2026-12-25 (B-24): the method's state as a badge.
    expect(screen.getByText("Bankkonto")).toBeTruthy();
    expect(screen.getByText("Ikke tilgjengelig ennå")).toBeTruthy();
    // Nothing to type and nothing to press but back.
    expect(
      screen.queryAllByRole("button").map((b) => b.props.accessibilityLabel),
    ).toEqual(["Tilbake"]);
  });
});
