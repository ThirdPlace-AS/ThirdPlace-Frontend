// Apple-design pass 0905 (whole-app review 2026-12-19, onboarding/auth):
// Logg inn checks the address's shape like Lag kontoen din, Glemt passord
// says where the link went instead of opening the reset page itself, and
// Lag nytt passord names what is missing and confirms the change.
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import Login from "../app/(auth)/login";
import ForgotPassword from "../app/(auth)/forgot-password";
import ResetPassword from "../app/(auth)/reset-password";
import { emailError, isEmailShape } from "@/lib/emailShape";

const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockToast = jest.fn();
jest.mock("expo-router", () => {
  const { Fragment, createElement } =
    jest.requireActual<typeof import("react")>("react");
  return {
    router: {
      push: (h: unknown) => mockPush(h),
      back: jest.fn(),
      replace: (h: unknown) => mockReplace(h),
      navigate: jest.fn(),
      canGoBack: () => true,
      canDismiss: () => false,
      dismissAll: jest.fn(),
    },
    Link: ({ children }: { children: React.ReactNode }) =>
      createElement(Fragment, null, children),
    useFocusEffect: () => {},
  };
});
jest.mock("@/components/Toast", () => ({
  showToast: (t: unknown) => mockToast(t),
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

const BAD = "Skriv en gyldig e-postadresse, som navn@epost.no.";

beforeEach(() => {
  mockReplace.mockClear();
  mockPush.mockClear();
  mockToast.mockClear();
});

describe("one address check", () => {
  it("names an empty field only after the press", () => {
    expect(emailError("", false)).toBe("");
    expect(emailError(" ", true)).toBe("Skriv inn e-postadressen din.");
    expect(emailError("kari@", false)).toBe(BAD);
    expect(isEmailShape(" kari@example.no ")).toBe(true);
  });
});

describe("Logg inn", () => {
  it("a wrong address stays on the page and says why", () => {
    render(<Login />, { wrapper });
    fireEvent.changeText(screen.getByLabelText("E-postadresse"), "kari@");
    fireEvent.changeText(screen.getByLabelText("Passord"), "hemmelig1");
    fireEvent.press(screen.getAllByText("Logg inn")[0]!);
    expect(screen.getByText(BAD)).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalled();
  });
});

describe("Glemt passord", () => {
  it("checks the address, then says where the link went", () => {
    render(<ForgotPassword />, { wrapper });
    fireEvent.press(screen.getByText("Send tilbakestillingslenke"));
    expect(screen.getByText("Skriv inn e-postadressen din.")).toBeTruthy();
    fireEvent.changeText(
      screen.getByLabelText("E-postadresse"),
      "kari@example.no",
    );
    fireEvent.press(screen.getByText("Send tilbakestillingslenke"));
    expect(screen.getByText("Sjekk innboksen")).toBeTruthy();
    expect(screen.getByText("kari@example.no")).toBeTruthy();
    // No shortcut into the reset page (review #3).
    expect(screen.queryByText("Åpne lenken")).toBeNull();
    fireEvent.press(screen.getByText("Bruk en annen e-postadresse"));
    expect(screen.getByLabelText("E-postadresse")).toBeTruthy();
  });
});

describe("Lag nytt passord", () => {
  it("the button names what is missing", () => {
    render(<ResetPassword />, { wrapper });
    fireEvent.press(screen.getByText("Lagre nytt passord"));
    expect(screen.getByText("Passordet må ha minst 8 tegn.")).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("two equal passwords save and confirm", () => {
    render(<ResetPassword />, { wrapper });
    fireEvent.changeText(screen.getByLabelText("Nytt passord"), "hemmelig1");
    fireEvent.changeText(screen.getByLabelText("Bekreft passord"), "hemmelig2");
    expect(screen.getByText("Passordene er ikke like.")).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText("Bekreft passord"), "hemmelig1");
    fireEvent.press(screen.getByText("Lagre nytt passord"));
    expect(mockReplace).toHaveBeenCalledWith("/login");
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Passordet er endret" }),
    );
  });
});
