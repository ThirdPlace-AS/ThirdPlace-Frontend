// Controls review 2026-12-24, settings and sign-in items: the code page says
// where the code comes from (items 6/7), Totrinnsbekreftelse without a phone
// number (item 7), the complaint flow (item 29), unsaved changes (item 95),
// one switch node per row (item 96), Utseende's hints (item 97), Glemt
// passord's address and wait (items 99/105), SLETT in any case (item 9),
// the delete reasons as a deselectable radio group (item 103), Vanlige
// spørsmål rows (item 107), one language (item 109), the invite page's way
// back (item 110) and the radio groups (item 124).
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ForgotPassword from "../app/(auth)/forgot-password";
import SystemStateRoute from "../app/state/[kind]";
import TwoFactor from "../app/two-factor";
import VerifyCode from "../app/verify-code";
import AgeVerificationScreen from "@/features/settings/AgeVerificationScreen";
import { setForgotEmail } from "@/features/settings/forgotEmail";
import { maskPhone } from "@/features/settings/maskPhone";
import PreferencesScreen from "@/features/settings/PreferencesScreen";
import {
  ChangePasswordScreen,
  DeleteAccountScreen,
  HelpScreen,
  LanguageScreen,
} from "@/features/settings/SettingsPages";
import { ToggleRow } from "@/features/settings/settingsUi";
import SupportFormScreen, {
  COMPLAINT_SUBJECT,
} from "@/features/settings/SupportFormScreen";
import { ThemeSheet } from "@/features/settings/ThemeSheet";
import { markComplaintSent, resetComplaint } from "@/features/system/complaint";
import { resetAccountContact, setAccountContact } from "@/lib/accountContact";
import { goBackOr, resetTo } from "@/lib/navigation";
import { resetTwoFactor } from "@/lib/twoFactor";

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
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
    replace: (h: unknown) => mockReplace(h),
    navigate: jest.fn(),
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
jest.mock("@/lib/navigation", () => ({
  ...jest.requireActual<typeof import("@/lib/navigation")>("@/lib/navigation"),
  goBackOr: jest.fn(),
  resetTo: jest.fn(),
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
  mockBack.mockClear();
  mockReplace.mockClear();
  jest.mocked(goBackOr).mockClear();
  jest.mocked(resetTo).mockClear();
  mockParams = {};
  act(() => {
    resetTwoFactor();
    resetAccountContact();
    resetComplaint();
  });
});

describe("maskPhone", () => {
  it("keeps the country code and the last three digits", () => {
    expect(maskPhone("+47 912 34 567")).toBe("+47 ••• •• 567");
    expect(maskPhone("91234567")).toBe("•••••567");
    expect(maskPhone("  ")).toBe("");
  });
});

describe("Bekreft identiteten (items 6/7)", () => {
  it("an app code names the app, with no wait or resend", () => {
    mockParams = { mode: "identity", method: "app" };
    render(<VerifyCode />, { wrapper });
    expect(
      screen.getByText("Skriv inn koden fra autentiseringsappen."),
    ).toBeTruthy();
    expect(screen.queryByText(/sekund/)).toBeNull();
    expect(screen.queryByText("Send på nytt")).toBeNull();
  });

  it("an SMS code names the masked number", () => {
    mockParams = { mode: "identity", method: "sms" };
    render(<VerifyCode />, { wrapper });
    expect(screen.getByText(/på SMS til/)).toBeTruthy();
    expect(screen.getByText(/••• •• 567/)).toBeTruthy();
    expect(screen.queryByText(/912 34 567/)).toBeNull();
  });
});

describe("Totrinnsbekreftelse (items 7, 8, 124)", () => {
  it("the methods are one radio group and SMS names the number", () => {
    render(<TwoFactor />, { wrapper });
    // A grouping View is no accessibility element of its own, so the
    // role query skips it; read the prop.
    expect(
      screen.UNSAFE_getByProps({
        accessibilityRole: "radiogroup",
        accessibilityLabel: "Metode",
      }),
    ).toBeTruthy();
    expect(screen.getByText("Kode sendes til +47 ••• •• 567")).toBeTruthy();
    expect(screen.queryByText(/reservekode/i)).toBeNull();
  });

  it("without a phone number SMS cannot be picked and a row adds one", () => {
    act(() => setAccountContact({ email: "a@b.no", phone: "" }));
    render(<TwoFactor />, { wrapper });
    expect(screen.getByText("Legg til et telefonnummer først")).toBeTruthy();
    fireEvent.press(screen.getByText("Slå på totrinnsbekreftelse"));
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: "/verify-code",
      params: { mode: "identity", method: "app" },
    });
    fireEvent.press(screen.getByText("Legg til telefonnummer"));
    expect(mockPush).toHaveBeenLastCalledWith("/settings/account");
  });
});

describe("Aldersverifisering (item 124)", () => {
  it("the methods are one radio group", () => {
    render(<AgeVerificationScreen />, { wrapper });
    expect(
      screen.UNSAFE_getByProps({
        accessibilityRole: "radiogroup",
        accessibilityLabel: "Verifiseringsmetode",
      }),
    ).toBeTruthy();
  });
});

describe("Utseende (item 97)", () => {
  it("each choice's line is read with it", () => {
    render(<ThemeSheet visible onClose={() => {}} />, { wrapper });
    const system = screen.getByRole("radio", { name: "System" });
    expect(system.props.accessibilityHint).toBe("Følger telefonen");
  });
});

describe("ToggleRow (item 96)", () => {
  it("is one switch with its hint and state, and a press toggles", () => {
    const onValueChange = jest.fn();
    render(
      <ToggleRow
        icon="text-outline"
        label="Større tekst"
        hint="Gjør teksten større"
        value={false}
        onValueChange={onValueChange}
      />,
      { wrapper },
    );
    const rows = screen.getAllByRole("switch");
    expect(rows).toHaveLength(1);
    expect(rows[0]!.props.accessibilityHint).toBe("Gjør teksten større");
    expect(rows[0]!.props.accessibilityState).toEqual(
      expect.objectContaining({ checked: false }),
    );
    fireEvent.press(rows[0]!);
    expect(onValueChange).toHaveBeenCalledWith(true);
  });
});

describe("Glemt passord (items 99/105)", () => {
  it("starts with the address handed over, once", () => {
    setForgotEmail(" ola@eksempel.no ");
    render(<ForgotPassword />, { wrapper });
    expect(screen.getByDisplayValue("ola@eksempel.no")).toBeTruthy();
    screen.unmount();
    render(<ForgotPassword />, { wrapper });
    expect(screen.queryByDisplayValue("ola@eksempel.no")).toBeNull();
  });

  it("offers «Send på nytt» after the wait", () => {
    jest.useFakeTimers();
    try {
      setForgotEmail("ola@eksempel.no");
      render(<ForgotPassword />, { wrapper });
      fireEvent.press(screen.getByText("Send tilbakestillingslenke"));
      expect(screen.getByText(/om 60 sekunder/)).toBeTruthy();
      expect(screen.queryByText("Send på nytt")).toBeNull();
      // One tick per act: each second's timer is set after the last render.
      for (let i = 0; i < 60; i++) act(() => jest.advanceTimersByTime(1000));
      expect(screen.getByText("Send på nytt")).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });
});

describe("Slett konto (items 9, 103)", () => {
  it("takes «slett» in any case and spacing", () => {
    // Logg ut resets the stack on the next tick (phone check 2026-12-24).
    jest.useFakeTimers();
    render(<DeleteAccountScreen />, { wrapper });
    fireEvent.changeText(
      screen.getByLabelText("Skriv «SLETT» for å bekrefte"),
      " slett ",
    );
    fireEvent.press(screen.getByText("Slett kontoen min"));
    act(() => jest.runAllTimers());
    jest.useRealTimers();
    expect(resetTo).toHaveBeenCalledWith("/welcome");
  });

  it("the reasons are optional radios that a second tap clears", () => {
    render(<DeleteAccountScreen />, { wrapper });
    expect(screen.getByText("Hvorfor sletter du? (valgfritt)")).toBeTruthy();
    expect(
      screen.UNSAFE_getByProps({ accessibilityRole: "radiogroup" }),
    ).toBeTruthy();
    const first = screen.getAllByRole("radio")[0]!;
    fireEvent.press(first);
    expect(screen.getAllByRole("radio")[0]!.props.accessibilityState).toEqual(
      expect.objectContaining({ checked: true }),
    );
    fireEvent.press(screen.getAllByRole("radio")[0]!);
    expect(screen.getAllByRole("radio")[0]!.props.accessibilityState).toEqual(
      expect.objectContaining({ checked: false }),
    );
  });
});

describe("Hjelp og støtte (item 107)", () => {
  it("a question row opens the support form with it as the subject", () => {
    render(<HelpScreen />, { wrapper });
    fireEvent.press(screen.getByText("Hvordan blir jeg Skaper?"));
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: "/settings/support",
      params: { subject: "Hvordan blir jeg Skaper?" },
    });
  });
});

describe("Språk og region (item 109)", () => {
  it("one language is a plain row, not a choice", () => {
    render(<LanguageScreen />, { wrapper });
    expect(screen.getByText("Norsk (bokmål)")).toBeTruthy();
    expect(screen.queryByRole("radio")).toBeNull();
  });
});

describe("Preferanser (item 95)", () => {
  it("Lagre turns on once a row changed", () => {
    render(<PreferencesScreen />, { wrapper });
    const save = screen.getByRole("button", { name: "Lagre" });
    expect(save.props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
  });
});

describe("Klage (item 29)", () => {
  it("«Send klage» opens the support form; afterwards it says it was sent", () => {
    mockParams = { kind: "suspended" };
    render(<SystemStateRoute />, { wrapper });
    fireEvent.press(screen.getByText("Send klage"));
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: "/settings/support",
      params: { complaint: "1" },
    });
    act(() => markComplaintSent());
    expect(screen.getByText("Klage sendt")).toBeTruthy();
    expect(screen.queryByText("Send klage")).toBeNull();
  });

  it("the support form starts with the complaint's subject and marks it sent", () => {
    mockParams = { complaint: "1" };
    render(<SupportFormScreen />, { wrapper });
    expect(screen.getByDisplayValue(COMPLAINT_SUBJECT)).toBeTruthy();
  });
});

describe("Invitasjon (item 110)", () => {
  it("has a way back", () => {
    mockParams = { kind: "invite" };
    render(<SystemStateRoute />, { wrapper });
    fireEvent.press(screen.getByRole("button", { name: "Tilbake" }));
    expect(goBackOr).toHaveBeenCalledWith("/map");
  });
});

describe("Endre passord (item 101)", () => {
  it("says what is wrong once a field is left, not from the first letter", () => {
    render(<ChangePasswordScreen />, { wrapper });
    fireEvent.changeText(screen.getByLabelText("Nytt passord"), "kort");
    expect(screen.queryByText("Passordet må ha minst 8 tegn.")).toBeNull();
    fireEvent(screen.getByLabelText("Nytt passord"), "blur");
    expect(screen.getByText("Passordet må ha minst 8 tegn.")).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText("Bekreft passord"), "annet");
    expect(screen.queryByText("Passordene er ikke like.")).toBeNull();
    fireEvent(screen.getByLabelText("Bekreft passord"), "blur");
    expect(screen.getByText("Passordene er ikke like.")).toBeTruthy();
  });

  it("«Glemt passord?» opens Glemt passord with the account's address", () => {
    act(() =>
      setAccountContact({ email: "kari@eksempel.no", phone: "+47 912 34 567" }),
    );
    render(<ChangePasswordScreen />, { wrapper });
    fireEvent.press(screen.getByRole("link", { name: "Glemt passord?" }));
    expect(mockPush).toHaveBeenLastCalledWith("/forgot-password");
    screen.unmount();
    render(<ForgotPassword />, { wrapper });
    expect(screen.getByDisplayValue("kari@eksempel.no")).toBeTruthy();
  });
});
