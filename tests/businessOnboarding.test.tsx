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
  businessExtrasFor,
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
// Område is one picker row with its own search (controls review
// 2026-12-24, item 67).
const pickArea = (name: string) => {
  fireEvent.press(screen.getByLabelText("Område, ikke valgt"));
  fireEvent.press(screen.getByLabelText(name));
};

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
    pickArea("Grünerløkka");
    // Step 4 says «Fortsett» (business review 2026-12-25 B-50).
    next();
    next("Hopp over");
    next("Hopp over");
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
    pickArea("Grünerløkka");
    // Step 4 says «Fortsett» (business review 2026-12-25 B-50).
    next();
    next("Hopp over");
    next("Hopp over");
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
    pickArea("Grünerløkka");
    // Step 4 says «Fortsett» (business review 2026-12-25 B-50).
    next();
    next("Hopp over");
    next("Hopp over");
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
    pickArea("Grünerløkka");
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
    fireEvent.press(screen.getByLabelText("Område, ikke valgt"));
    type("Søk etter område", "grüner");
    expect(screen.getByLabelText("Grünerløkka")).toBeTruthy();
    expect(screen.queryByLabelText("Frogner")).toBeNull();
  });

  // Controls review 2026-12-24, items 3, 67 and 68.
  it("steps 5–6 stay with the business and show on the preview with «Endre»", () => {
    render(<BusinessOnboarding />, { wrapper });
    type("Ditt navn", "Kari Eier");
    type("Fødselsdag", "01011990");
    type("E-postadresse", "kari@bedrift.test");
    next();
    type("Bedriftsnavn", "Med Ekstra");
    fireEvent.press(screen.getByText("Kafé"));
    type("Nettside", "medekstra.no");
    next();
    pickArea("Grünerløkka");
    // Step 4 says «Fortsett» (business review 2026-12-25 B-50).
    next();
    expect(screen.getByText("Hopp over")).toBeTruthy();
    type("Instagram", "@medekstra");
    next();
    fireEvent.press(screen.getByText("Brunsj"));
    next();
    expect(screen.getByText("@medekstra")).toBeTruthy();
    expect(screen.getByText("Brunsj")).toBeTruthy();
    expect(screen.getByText("medekstra.no")).toBeTruthy();
    // «Endre» opens the step and comes back to the preview.
    fireEvent.press(screen.getByLabelText("Endre kontakt og sosialt"));
    expect(screen.getByText("Kontakt og sosialt")).toBeTruthy();
    type("Facebook", "facebook.com/medekstra");
    next("Tilbake til oversikten");
    expect(screen.getByText("facebook.com/medekstra")).toBeTruthy();
    next();
    act(() => {
      markAccountCreated();
    });
    const mine = ownedBusinesses().find((b) => b.name === "Med Ekstra")!;
    expect(businessExtrasFor(mine.id)).toEqual({
      web: "medekstra.no",
      instagram: "@medekstra",
      facebook: "facebook.com/medekstra",
      tags: ["Brunsj"],
    });
  });

  it("«Finn stedet ditt» fills in the area too", () => {
    mockParams = { add: "1" };
    render(<BusinessOnboarding />, { wrapper });
    type("Finn stedet ditt", "Oslo Kaffe");
    fireEvent.press(screen.getAllByLabelText(/^Fyll inn fra /)[0]!);
    next();
    expect(screen.queryByLabelText("Område, ikke valgt")).toBeNull();
    expect(screen.getByLabelText(/^Område, /)).toBeTruthy();
  });

  // Business review 2026-12-25 B-48: «Hopp over» sits at the header's right
  // while an optional step is empty; the footer always says «Fortsett».
  it("an empty optional step offers «Hopp over» in the header, not the footer", () => {
    render(<BusinessOnboarding />, { wrapper });
    type("Ditt navn", "Kari Eier");
    type("Fødselsdag", "01011990");
    type("E-postadresse", "kari@bedrift.test");
    next();
    type("Bedriftsnavn", "Hopp Kafé");
    fireEvent.press(screen.getByText("Kafé"));
    next();
    expect(screen.queryByLabelText("Hopp over steget")).toBeNull();
    pickArea("Grünerløkka");
    next();
    expect(screen.getByText("Kontakt og sosialt")).toBeTruthy();
    expect(screen.getByLabelText("Hopp over steget")).toBeTruthy();
    expect(screen.getByText("Fortsett")).toBeTruthy();
    type("Instagram", "@hopp");
    expect(screen.queryByLabelText("Hopp over steget")).toBeNull();
    expect(screen.getByText("Fortsett")).toBeTruthy();
    next();
    expect(screen.getByText("Hva vil dere oppnå?")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Hopp over steget"));
    expect(screen.getByText("Se bedriften på kartet")).toBeTruthy();
  });

  // B-54: the same screen opened with other params starts that flow fresh.
  it("new params start their own flow at its first step", () => {
    const view = render(<BusinessOnboarding />, { wrapper });
    type("Ditt navn", "Kari Eier");
    type("Fødselsdag", "01011990");
    type("E-postadresse", "kari@bedrift.test");
    next();
    type("Bedriftsnavn", "Gammel Kafé");
    fireEvent.press(screen.getByText("Kafé"));
    next();
    pickArea("Grünerløkka");
    next();
    expect(screen.getByText("Kontakt og sosialt")).toBeTruthy();
    mockParams = { add: "1" };
    view.rerender(<BusinessOnboarding />);
    expect(screen.getByText("Om stedet")).toBeTruthy();
    expect(screen.getByLabelText("1 av 2")).toBeTruthy();
    expect(screen.getByLabelText("Stedets navn").props.value).toBe("");
  });

  it("Kategori reads as one choice (item 112)", () => {
    mockParams = { add: "1" };
    render(<BusinessOnboarding />, { wrapper });
    const kafe = screen.getByRole("radio", { name: "Kafé" });
    fireEvent.press(kafe);
    expect(
      screen.getByRole("radio", { name: "Kafé" }).props.accessibilityState
        ?.checked,
    ).toBe(true);
  });
});
