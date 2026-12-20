// Onboarding review 2026-11-29 (0638): a Bedrift or Enterprise sign-up
// landed on the explorer map as the demo person, with nothing from the
// wizard. It now sets up the person's own business (waiting on
// verification, not on the map), switches to it and lands in Arbeidsflate.
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import BusinessOnboarding from "../app/business-onboarding";
import {
  organizationName,
  resetCreated,
  isCreatedBusiness,
} from "@/fixtures/created";
import { getActiveBusinessId, resetActiveAccount } from "@/lib/activeAccount";
import { getMyProfile, resetMyProfile } from "@/lib/myProfile";
import { markNewAccount, resetNewAccount } from "@/lib/newAccount";
import { ownedBusinesses } from "@/lib/ownedBusinesses";
import { forgetSignInReturn, takeSignInReturn } from "@/lib/signInReturn";
import { markAccountCreated, resetSignupProgress } from "@/lib/signupProgress";

const mockPush = jest.fn();
const mockBack = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: () => mockBack(),
    replace: jest.fn(),
    navigate: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => mockParams,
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
  mockBack.mockClear();
  mockParams = {};
});
afterEach(() => {
  act(() => {
    resetCreated();
    resetActiveAccount();
    resetMyProfile();
    resetNewAccount();
    resetSignupProgress();
    forgetSignInReturn();
  });
});

const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const next = (label = "Fortsett") => fireEvent.press(screen.getByText(label));

describe("business onboarding (0638)", () => {
  it("Bedrift: sets up the person's own business and lands in Arbeidsflate", () => {
    render(<BusinessOnboarding />, { wrapper });
    type("Ditt navn", "Kari Eier");
    type("Fødselsdag", "01011990");
    type("E-postadresse", "kari@bedrift.test");
    next();
    type("Bedriftsnavn", "Test Kafé");
    fireEvent.press(screen.getByText("Kafé"));
    next();
    fireEvent.press(screen.getByText("Grünerløkka"));
    next("Bekreft plassering");
    next();
    next();
    expect(screen.getByText("Se bedriften på kartet")).toBeTruthy();
    next();
    // Nothing is written before the account exists (review 2026-12-19 #1).
    expect(ownedBusinesses().some((b) => b.name === "Test Kafé")).toBe(false);
    expect(mockPush).toHaveBeenCalledWith("/register");
    act(() => {
      markAccountCreated();
    });

    const owned = ownedBusinesses();
    const mine = owned.find((b) => b.name === "Test Kafé");
    expect(mine).toBeDefined();
    expect(isCreatedBusiness(mine!.id)).toBe(true);
    expect(mine!.verified).toBe(false);
    expect(mine!.placeId).toBe("");
    expect(getActiveBusinessId()).toBe(mine!.id);
    expect(getMyProfile().name).toBe("Kari Eier");
    expect(getMyProfile().interests).toEqual([]);
    expect(takeSignInReturn()).toBe("/workspace");
    expect(mockPush).toHaveBeenCalledWith("/register");
    expect(organizationName()).toBeNull();
  });

  it("Enterprise: names the organisation and calls the place its first", () => {
    mockParams = { kind: "enterprise" };
    render(<BusinessOnboarding />, { wrapper });
    type("Ditt navn", "Per Leder");
    type("Organisasjonsnavn", "Byens Kaffe AS");
    type("Fødselsdag", "01011985");
    type("E-postadresse", "per@byens.test");
    next();
    expect(screen.getByText("Det første stedet")).toBeTruthy();
    expect(
      screen.getByText(
        "Flere steder legger du til i Arbeidsflate under Lokasjoner.",
      ),
    ).toBeTruthy();
    type("Stedets navn", "Byens Kaffe Torget");
    fireEvent.press(screen.getByText("Kafé"));
    next();
    fireEvent.press(screen.getByText("Grünerløkka"));
    next("Bekreft plassering");
    next();
    next();
    next();
    expect(organizationName()).toBeNull();
    act(() => {
      markAccountCreated();
    });
    expect(organizationName()).toBe("Byens Kaffe AS");
  });

  it("Fortsett pressed twice after going back makes one business", () => {
    render(<BusinessOnboarding />, { wrapper });
    type("Ditt navn", "Kari Eier");
    type("Fødselsdag", "01011990");
    type("E-postadresse", "kari@bedrift.test");
    next();
    type("Bedriftsnavn", "To Ganger");
    fireEvent.press(screen.getByText("Kafé"));
    next();
    fireEvent.press(screen.getByText("Grünerløkka"));
    next("Bekreft plassering");
    next();
    next();
    next();
    next();
    act(() => {
      markAccountCreated();
    });
    expect(
      ownedBusinesses().filter((b) => b.name === "To Ganger"),
    ).toHaveLength(1);
  });

  it("an empty step takes the tap and names what is missing", () => {
    render(<BusinessOnboarding />, { wrapper });
    next();
    expect(screen.getByText("Skriv inn navnet ditt.")).toBeTruthy();
    expect(screen.getByText("Personen bak bedriften")).toBeTruthy();
    type("Ditt navn", "Kari Eier");
    type("Fødselsdag", "01011990");
    type("E-postadresse", "kari@bedrift");
    next();
    expect(
      screen.getByText("Skriv en gyldig e-postadresse, som navn@epost.no."),
    ).toBeTruthy();
  });

  it("Lokasjoner: «Legg til lokasjon» adds another place and goes back", () => {
    act(() => markNewAccount());
    mockParams = { add: "1" };
    render(<BusinessOnboarding />, { wrapper });
    expect(screen.getByText("Om stedet")).toBeTruthy();
    type("Stedets navn", "Andre sted");
    fireEvent.press(screen.getByText("Bar"));
    next();
    fireEvent.press(screen.getByText("Grünerløkka"));
    next("Legg til lokasjon");
    expect(ownedBusinesses().map((b) => b.name)).toEqual(["Andre sted"]);
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("«Finn stedet ditt» fills in what the map knows", () => {
    mockParams = { add: "1" };
    render(<BusinessOnboarding />, { wrapper });
    type("Finn stedet ditt", "Oslo Kaffe");
    fireEvent.press(screen.getAllByLabelText(/^Fyll inn fra /)[0]!);
    expect(screen.getByText(/^Fylt inn fra «/)).toBeTruthy();
  });

  it("the area list narrows to the search", () => {
    mockParams = { add: "1" };
    render(<BusinessOnboarding />, { wrapper });
    type("Stedets navn", "Et sted");
    fireEvent.press(screen.getByText("Bar"));
    next();
    type("Område", "grüner");
    expect(screen.getByText("Grünerløkka")).toBeTruthy();
    expect(screen.queryByText("Frogner")).toBeNull();
  });
});
