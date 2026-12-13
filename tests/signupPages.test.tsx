// «Lag kontoen din» and «Sjekk innboksen» (onboarding spec §2.23–2.24, round
// 26): the buttons always take the tap and say what is missing, the address
// travels to the code page, and the password rule turns into a tick.
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import Register from "../app/register";
import VerifyCode from "../app/verify-code";
import {
  markOnboarded,
  resetSignupProgress,
  setSignupEmail,
} from "@/lib/signupProgress";

const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    replace: (h: unknown) => mockReplace(h),
    back: jest.fn(),
    canGoBack: () => true,
    canDismiss: () => false,
    dismissAll: jest.fn(),
  },
  Link: ({ children }: { children: React.ReactNode }) => children,
  useFocusEffect: () => {},
  useLocalSearchParams: () => ({ mode: "email" }),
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
  mockReplace.mockClear();
  act(() => {
    resetSignupProgress();
    markOnboarded();
    setSignupEmail("");
  });
});

describe("Lag kontoen din", () => {
  it("an empty press stays and names both fields", () => {
    wrap(<Register />);
    fireEvent.press(screen.getByText("Opprett konto"));
    expect(screen.getByText("Skriv inn e-postadressen din.")).toBeTruthy();
    expect(screen.getByText("Passordet må ha minst 8 tegn.")).toBeTruthy();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("a wrong shape is named; typing clears it", () => {
    wrap(<Register />);
    const field = screen.getByLabelText("E-postadresse");
    fireEvent.changeText(field, "kari@");
    fireEvent.press(screen.getByText("Opprett konto"));
    expect(
      screen.getByText("Skriv en gyldig e-postadresse, som navn@epost.no."),
    ).toBeTruthy();
    fireEvent.changeText(field, "kari@example.com");
    expect(
      screen.queryByText("Skriv en gyldig e-postadresse, som navn@epost.no."),
    ).toBeNull();
  });

  it("a whole pair goes on to the code page", () => {
    wrap(<Register />);
    fireEvent.changeText(
      screen.getByLabelText("E-postadresse"),
      "kari@example.com",
    );
    fireEvent.changeText(screen.getByLabelText("Passord"), "hemmelig1");
    fireEvent.press(screen.getByText("Opprett konto"));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: "/verify-code",
      params: { mode: "email" },
    });
  });
});

describe("Sjekk innboksen", () => {
  it("names the address and says what is missing", () => {
    act(() => setSignupEmail("kari@example.com"));
    wrap(<VerifyCode />);
    expect(screen.getByText("kari@example.com")).toBeTruthy();
    expect(screen.getByText("Endre e-postadresse")).toBeTruthy();
    fireEvent.press(screen.getByText("Bekreft"));
    expect(screen.getByText("Skriv inn alle 6 sifrene.")).toBeTruthy();
    expect(
      screen.getByText("Du kan sende en ny kode om 60 sekunder."),
    ).toBeTruthy();
    // One resend line (S4): the wait, no «Send på nytt» while locked.
    expect(screen.queryByText("Send på nytt")).toBeNull();
  });

  it("the sixth digit confirms without «Bekreft» (S2)", () => {
    act(() => setSignupEmail("kari@example.com"));
    wrap(<VerifyCode />);
    const box = screen.getByLabelText("Kode, 6 siffer");
    fireEvent.changeText(box, "12345");
    expect(mockReplace).not.toHaveBeenCalled();
    fireEvent.changeText(box, "123456");
    expect(mockReplace).toHaveBeenCalledTimes(1);
  });
});
