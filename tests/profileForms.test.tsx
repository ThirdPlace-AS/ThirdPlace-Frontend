// Phase 13 J2: Preferanser (PDF p13) and Rediger profil per PDF p13 write
// shared in-memory stores, and onboarding answers carry into them.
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

import Onboarding from "../app/onboarding";
import EditProfileScreen from "@/features/profile/EditProfileScreen";
import PreferencesScreen from "@/features/settings/PreferencesScreen";
import { getMyProfile, resetMyProfile } from "@/lib/myProfile";
import {
  getPreferences,
  PREFERENCE_ROWS,
  resetPreferences,
  setPreferences,
} from "@/lib/preferences";
import { resetSignupProgress } from "@/lib/signupProgress";
import { takeSignInReturn } from "@/lib/signInReturn";

const mockPush = jest.fn();
const mockBack = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: () => mockBack(),
    replace: jest.fn(),
    navigate: jest.fn(),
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

beforeEach(() => {
  mockPush.mockClear();
  mockBack.mockClear();
});
afterEach(() => {
  act(() => {
    resetPreferences();
    resetMyProfile();
    resetSignupProgress();
  });
});

describe("preferences store", () => {
  it("drops empty choices and resets", () => {
    setPreferences({ "Sosial komfort": "Middels", Alkohol: "" });
    expect(getPreferences()).toEqual({ "Sosial komfort": "Middels" });
    resetPreferences();
    expect(getPreferences()).toEqual({});
  });

  it("Preferanser rows: PDF p13's five and the onboarding's four (v69)", () => {
    expect(PREFERENCE_ROWS.map((r) => r.label)).toEqual([
      "Avstand",
      "Tid på dagen",
      "Sosial komfort",
      "Personlighet",
      "Planleggingsstil",
      "Forbruksstil",
      "Energinivå",
      "Gruppestørrelse",
      "Alkohol",
    ]);
  });
});

describe("Preferanser page", () => {
  it("shows every row, saves the choice and goes back", () => {
    render(<PreferencesScreen />, { wrapper });
    for (const r of PREFERENCE_ROWS)
      expect(screen.getAllByText(r.label).length).toBeGreaterThan(0);
    fireEvent.press(screen.getByText("Middels"));
    fireEvent.press(screen.getByText("2–4"));
    fireEvent.press(screen.getByText("Lagre"));
    expect(getPreferences()).toEqual({
      "Sosial komfort": "Middels",
      Gruppestørrelse: "2–4",
    });
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("makes no claim about recommendations or scores", () => {
    render(<PreferencesScreen />, { wrapper });
    expect(screen.queryByText(/anbefaling/i)).toBeNull();
    expect(screen.queryByText(/[Ss]core/)).toBeNull();
  });

  it("a second tap clears a row", () => {
    render(<PreferencesScreen />, { wrapper });
    fireEvent.press(screen.getByText("Rolig"));
    fireEvent.press(screen.getByText("Rolig"));
    fireEvent.press(screen.getByText("Lagre"));
    expect(getPreferences()).toEqual({});
  });
});

describe("Rediger profil", () => {
  it("saves name, interests and photo to the shared profile", () => {
    render(<EditProfileScreen />, { wrapper });
    fireEvent.changeText(screen.getByDisplayValue("Ola Nordmann"), "Sara Berg");
    fireEvent.press(screen.getByText("+ Legg til"));
    fireEvent.press(screen.getByText("Yoga"));
    fireEvent.press(screen.getByText("Ferdig"));
    fireEvent.press(screen.getByLabelText("Bytt bilde"));
    fireEvent.press(screen.getByText("Fjern bildet"));
    fireEvent.press(screen.getByText("Lagre"));
    const me = getMyProfile();
    expect(me.name).toBe("Sara Berg");
    expect(me.interests).toContain("Yoga");
    expect(me.avatar).toBeNull();
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("saves the interests in the order they were moved to (P9)", () => {
    const before = getMyProfile().interests;
    expect(before.length).toBeGreaterThan(1);
    render(<EditProfileScreen />, { wrapper });
    // The screen-reader action does what the drag does.
    fireEvent(screen.getByLabelText(before[0]!), "accessibilityAction", {
      nativeEvent: { actionName: "moveDown" },
    });
    fireEvent.press(screen.getByText("Lagre"));
    expect(getMyProfile().interests).toEqual([
      before[1],
      before[0],
      ...before.slice(2),
    ]);
  });

  it("Lagre needs a name", () => {
    render(<EditProfileScreen />, { wrapper });
    fireEvent.changeText(screen.getByDisplayValue("Ola Nordmann"), "  ");
    fireEvent.press(screen.getByText("Lagre"));
    expect(mockBack).not.toHaveBeenCalled();
    expect(getMyProfile().name).toBe("Ola Nordmann");
  });
});

describe("onboarding Skaper card (0640)", () => {
  it("the locked card shows the requirements and starts as Utforsker", () => {
    render(<Onboarding />, { wrapper });
    fireEvent.press(screen.getByText("Bedrift"));
    fireEvent.press(screen.getByText("Skaper"));
    expect(screen.getByText("Gjennomsnittlig vurdering 4,0+")).toBeTruthy();
    expect(screen.getByText("Verifisert identitet")).toBeTruthy();
    fireEvent.press(screen.getByText("Start som Utforsker"));
    const utforsker = screen.getByRole("radio", { name: /Utforsker/ });
    expect(utforsker.props.accessibilityState).toEqual({ checked: true });
  });
});

describe("onboarding answers carry over", () => {
  it("name, interests and preferences reach the profile and Preferanser", async () => {
    render(<Onboarding />, { wrapper });
    const next = () => fireEvent.press(screen.getByText("Fortsett"));
    const skip = () => fireEvent.press(screen.getByText("Hopp over"));
    next(); // role
    fireEvent.changeText(
      screen.getByPlaceholderText("Fornavn Etternavn"),
      "Kari Nordmann",
    );
    fireEvent.changeText(
      screen.getByPlaceholderText("dd.mm.åååå"),
      "12.05.1990",
    );
    next(); // Dette er deg
    // 0455: the social questions sit together on step 2; an optional step
    // with nothing picked offers "Hopp over".
    expect(screen.getByText("Slik er du sosialt")).toBeTruthy();
    expect(screen.getByText("Hopp over")).toBeTruthy();
    fireEvent.press(screen.getByText("Stor"));
    expect(screen.queryByText("Hopp over")).toBeNull();
    next(); // Slik er du sosialt
    skip(); // Hva ser du etter?
    // The button counts down to the minimum of 5 (report R6).
    expect(screen.getByText("Velg 5 til")).toBeTruthy();
    for (const i of ["Kaffe", "Jazz", "Løping", "Fotografi"])
      fireEvent.press(screen.getByText(i));
    expect(screen.getByText("Velg 1 til")).toBeTruthy();
    fireEvent.press(screen.getByText("Keramikk"));
    next(); // Hva liker du?
    expect(screen.getByText("Om deg (valgfritt)")).toBeTruthy();
    expect(screen.getByText("Kjønn")).toBeTruthy();
    skip(); // Dine preferanser
    // «Gi tillatelser» asks the phone (0639; no native module here), then
    // moves on.
    fireEvent.press(screen.getByText("Gi tillatelser"));
    // «Valgt for deg» (D3): nearby picks that share a chosen interest.
    expect(await screen.findByText("Valgt for deg")).toBeTruthy();
    expect(screen.getAllByText(/^Du valgte /).length).toBeGreaterThan(0);
    fireEvent.press(screen.getByText("Se det på kartet"));
    // The map opens on the first pick once the account is made.
    expect(String(takeSignInReturn())).toMatch(
      /^\/map\?focus=(place|experience):/,
    );
    expect(getMyProfile().name).toBe("Kari Nordmann");
    expect(getMyProfile().interests).toEqual([
      "Kaffe",
      "Jazz",
      "Løping",
      "Fotografi",
      "Keramikk",
    ]);
    expect(getMyProfile().avatar).toBeNull();
    expect(getPreferences()).toEqual({ "Sosial komfort": "Stor" });
    expect(mockPush).toHaveBeenLastCalledWith("/register");
  });
});
