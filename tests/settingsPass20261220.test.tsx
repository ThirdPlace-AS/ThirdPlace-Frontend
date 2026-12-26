// Whole-app review 2026-12-19 ("Profil / people / settings", "Honesty and
// governance"), Apple design pass 2026-12-20: Kontoinformasjon is a real
// draft (saved, checked, guarded), Rediger profil compares trimmed text,
// settings search hides a guest's locked pages and knows «Bytt konto», one
// «Norsk (bokmål)», «Logg ut alle andre enheter» asks first, the danger links
// are 44 pt tall, a new business has sent nothing for verification, and no
// review/reply promises or demo submissions for a new account.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { usePreventRemove } from "expo-router/react-navigation";

import SystemStateRoute from "../app/state/[kind]";
import {
  setGuestMode,
  useGuestMode,
} from "@/components/map/hooks/useGuestMode";
import { AccountScreen } from "@/features/settings/SettingsPages";
import SettingsScreen from "@/features/settings/SettingsScreen";
import { searchSettings } from "@/features/settings/settingsIndex";
import { SubmissionsScreen } from "@/features/workspace/PayoutsAndSubmissions";
import VerificationScreen from "@/features/workspace/VerificationScreen";
import { createOwnBusiness, resetCreated } from "@/fixtures/created";
import {
  DEMO_PHONE,
  PHONE_BAD,
  getAccountContact,
  phoneError,
  resetAccountContact,
} from "@/lib/accountContact";
import { EMAIL_BAD } from "@/lib/emailShape";
import {
  getMyProfile,
  profileDraftChanged,
  resetMyProfile,
  type MyProfileDraft,
} from "@/lib/myProfile";
import { markNewAccount, resetNewAccount } from "@/lib/newAccount";
import { signOut } from "@/lib/signOut";
import { restoreLeaveGuards } from "@/lib/useConfirmLeave";

const mockPush = jest.fn();
const mockBack = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: () => mockBack(),
    replace: jest.fn(),
    navigate: jest.fn(),
    dismissTo: jest.fn(),
    canGoBack: () => true,
    canDismiss: () => false,
    dismissAll: jest.fn(),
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

afterEach(() => {
  mockPush.mockClear();
  mockBack.mockClear();
  mockParams = {};
  act(() => {
    resetAccountContact();
    resetNewAccount();
    resetCreated();
    resetMyProfile();
    // signOut() leaves the app a guest, its pages unguarded for a moment.
    setGuestMode(false);
    restoreLeaveGuards();
  });
});

const disabled = (label: string) =>
  screen.getByRole("button", { name: label }).props.accessibilityState
    ?.disabled;
const save = () =>
  fireEvent.press(screen.getByRole("button", { name: "Lagre endringer" }));

describe("Kontoinformasjon is a real draft (#7)", () => {
  it("Lagre stays off until a change, then checks, saves and goes back", () => {
    render(<AccountScreen />, { wrapper });
    expect(disabled("Lagre endringer")).toBe(true);
    save();
    expect(mockBack).not.toHaveBeenCalled();

    fireEvent.changeText(screen.getByDisplayValue(DEMO_PHONE), "+47 12");
    fireEvent.changeText(screen.getByDisplayValue("ola@epost.no"), "ola@");
    expect(disabled("Lagre endringer")).toBe(false);
    save();
    expect(screen.getByText(PHONE_BAD)).toBeTruthy();
    expect(screen.getByText(EMAIL_BAD)).toBeTruthy();
    expect(mockBack).not.toHaveBeenCalled();
    expect(getAccountContact().phone).toBe(DEMO_PHONE);

    fireEvent.changeText(screen.getByDisplayValue("+47 12"), "+47 400 00 000 ");
    fireEvent.changeText(screen.getByDisplayValue("ola@"), "ny@epost.no");
    expect(screen.queryByText(PHONE_BAD)).toBeNull();
    save();
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(getAccountContact()).toEqual({
      email: "ny@epost.no",
      phone: "+47 400 00 000",
    });
  });

  it("the page shows what was saved, and logout brings back the demo's", () => {
    render(<AccountScreen />, { wrapper });
    fireEvent.changeText(screen.getByDisplayValue(DEMO_PHONE), "22 33 44 55");
    save();
    screen.unmount();
    render(<AccountScreen />, { wrapper });
    expect(screen.getByDisplayValue("22 33 44 55")).toBeTruthy();
    expect(disabled("Lagre endringer")).toBe(true);
    act(() => signOut());
    expect(getAccountContact().phone).toBe(DEMO_PHONE);
  });

  it("asks before leaving with changes", () => {
    const preventRemove = jest.mocked(usePreventRemove);
    preventRemove.mockClear();
    const dirty = () => preventRemove.mock.calls.at(-1)?.[0];
    render(<AccountScreen />, { wrapper });
    expect(dirty()).toBe(false);
    fireEvent.changeText(screen.getByDisplayValue(DEMO_PHONE), "+47 99");
    expect(dirty()).toBe(true);
    // Run the guard's callback: the discard sheet asks.
    const onRemove = preventRemove.mock.calls.at(-1)?.[1] as (e: {
      data: { action: unknown };
    }) => void;
    act(() => onRemove({ data: { action: { type: "GO_BACK" } } }));
    expect(screen.getByText("Forkaste endringene?")).toBeTruthy();
  });

  it("Logg ut lets a page with changes go (phone check 2026-12-24)", () => {
    const preventRemove = jest.mocked(usePreventRemove);
    preventRemove.mockClear();
    const dirty = () => preventRemove.mock.calls.at(-1)?.[0];
    render(<AccountScreen />, { wrapper });
    fireEvent.changeText(screen.getByDisplayValue(DEMO_PHONE), "+47 99");
    expect(dirty()).toBe(true);
    act(() => signOut());
    expect(dirty()).toBe(false);
    expect(screen.queryByText("Forkaste endringene?")).toBeNull();
    act(() => restoreLeaveGuards());
    expect(dirty()).toBe(true);
  });

  it("a phone number is digits, spaces and a leading +, 8 digits or more", () => {
    expect(phoneError("")).toBe("");
    expect(phoneError("+47 912 34 567")).toBe("");
    expect(phoneError("91234567")).toBe("");
    expect(phoneError("1234 567")).toBe(PHONE_BAD);
    expect(phoneError("912-34-567")).toBe(PHONE_BAD);
    expect(phoneError("47+91234567")).toBe(PHONE_BAD);
  });

  it("a new account starts without the demo person's number", () => {
    act(() => markNewAccount());
    expect(getAccountContact().phone).toBe("");
  });
});

describe("Rediger profil compares trimmed text (#16)", () => {
  it("a trailing space is no change", () => {
    const saved = getMyProfile();
    const { age: _age, handle: _handle, ...rest } = saved;
    const draft: MyProfileDraft = {
      ...rest,
      name: `${saved.name} `,
      bio: ` ${saved.bio}`,
    };
    expect(profileDraftChanged(saved, draft)).toBe(false);
    expect(profileDraftChanged(saved, { ...draft, name: "Kari" })).toBe(true);
  });
});

describe("settings search (#19)", () => {
  const search = (text: string) =>
    fireEvent.changeText(screen.getByLabelText("Søk i innstillinger"), text);

  it("finds Koblede kontoer by «Bytt konto»", () => {
    render(<SettingsScreen />, { wrapper });
    search("bytt konto");
    fireEvent.press(screen.getByText("Koblede kontoer"));
    expect(mockPush).toHaveBeenCalledWith("/settings/linked");
  });

  it("a guest finds a locked row but not what its page holds", () => {
    const g = renderHook(() => useGuestMode());
    act(() => g.result.current.setGuest(true));
    try {
      render(<SettingsScreen />, { wrapper });
      search("passord");
      expect(screen.queryByText("Passord")).toBeNull();
      search("kontoinfo");
      expect(screen.getByText("Kontoinformasjon")).toBeTruthy();
      // Open pages keep their inside terms for guests.
      search("større");
      expect(screen.getByText("Større tekst")).toBeTruthy();
    } finally {
      act(() => g.result.current.setGuest(false));
    }
  });

  it("a keyword hit is the row itself, once", () => {
    const rows = [
      {
        label: "Koblede kontoer",
        keywords: ["Bytt konto", "Bytt til"],
        accountOnly: true,
      },
    ];
    const hits = searchSettings([{ title: "Konto", rows }], "bytt");
    expect(hits.map((h) => [h.title, h.where])).toEqual([
      ["Koblede kontoer", "Konto"],
    ]);
    expect(
      searchSettings([{ title: "Konto", rows }], "bytt", { guest: true }),
    ).toEqual([]);
  });
});

describe("one language label (#20)", () => {
  it("Innstillinger says «Norsk (bokmål)», as the language page does", () => {
    render(<SettingsScreen />, { wrapper });
    expect(screen.getByText("Norsk (bokmål)")).toBeTruthy();
    expect(screen.queryByText("Norsk")).toBeNull();
  });
});

describe("«Logg ut alle andre enheter» asks first (#21)", () => {
  it("one tap opens the question; the red button signs them out", () => {
    render(<AccountScreen />, { wrapper });
    fireEvent.press(
      screen.getByRole("button", { name: "Logg ut alle andre enheter" }),
    );
    expect(screen.getByText("Logg ut alle andre enheter?")).toBeTruthy();
    expect(screen.getByText("Chrome · Windows")).toBeTruthy();
    fireEvent.press(
      screen.getByRole("button", { name: "Logg ut andre enheter" }),
    );
    expect(screen.queryByText("Chrome · Windows")).toBeNull();
    expect(screen.getByText("Denne enheten")).toBeTruthy();
  });

  it("Avbryt keeps the devices", () => {
    render(<AccountScreen />, { wrapper });
    fireEvent.press(
      screen.getByRole("button", { name: "Logg ut alle andre enheter" }),
    );
    fireEvent.press(screen.getByRole("button", { name: "Avbryt" }));
    expect(screen.getByText("Chrome · Windows")).toBeTruthy();
  });
});

describe("danger links are 48 dp tall (#22; 48 since the audit of 2026-12-24)", () => {
  it("Slett konto and Logg ut alle andre enheter", () => {
    render(<AccountScreen />, { wrapper });
    // Logg ut alle andre enheter stays a text link with the 48 dp target;
    // Slett konto is a full-width danger row since the design audit of
    // 2026-12-25 (Personvern's look), so the whole row takes the tap.
    const style = StyleSheet.flatten(
      screen.getByRole("button", { name: "Logg ut alle andre enheter" }).props
        .style,
    );
    expect(style?.minHeight).toBe(48);
    expect(screen.getByRole("button", { name: "Slett konto" })).toBeTruthy();
  });
});

describe("Verifisering for a business set up just now (honesty)", () => {
  it("shows nothing sent: no date, no documents", () => {
    const id = createOwnBusiness({
      name: "Nytt Bakeri",
      category: null,
      about: "",
      street: "Gata 1",
      area: null,
    });
    mockParams = { id };
    render(<VerificationScreen />, { wrapper });
    expect(screen.getByText("Nytt Bakeri")).toBeTruthy();
    expect(screen.getByText("Ikke sendt inn ennå")).toBeTruthy();
    expect(
      screen.getByText("Ingen dokumenter er sendt inn ennå."),
    ).toBeTruthy();
    expect(screen.queryByText(/12\. juli/)).toBeNull();
    expect(screen.queryByText("Firmaattest.pdf")).toBeNull();
  });
});

describe("no review promises, no demo submissions as yours (honesty)", () => {
  it("a suspended account is not promised a review or reply", () => {
    mockParams = { kind: "suspended" };
    render(<SystemStateRoute />, { wrapper });
    expect(screen.getByText("Kontoen er suspendert")).toBeTruthy();
    expect(screen.queryByText(/gjennomgår|svarer deg/)).toBeNull();
  });

  it("Innleveringer states no review rule", () => {
    render(<SubmissionsScreen />, { wrapper });
    expect(screen.getByText("Skjult hage, Kampen")).toBeTruthy();
    expect(screen.queryByText(/Under gjennomgang|sendes på nytt/)).toBeNull();
  });

  it("a new account sees the empty state, not the demo's submissions", () => {
    act(() => markNewAccount());
    render(<SubmissionsScreen />, { wrapper });
    expect(screen.queryByText("Skjult hage, Kampen")).toBeNull();
    expect(screen.getByText("Ingen innleveringer ennå")).toBeTruthy();
    fireEvent.press(screen.getByRole("radio", { name: "Avvist" }));
    expect(screen.getByText("Ingen avviste innleveringer")).toBeTruthy();
  });
});
