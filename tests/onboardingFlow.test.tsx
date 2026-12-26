// v69 onboarding (0660+): the shell walks the pages in order, the footer
// button is never disabled (a press that is not ready says why), «Hopp over»
// sits top right on an unanswered question or on Område, «Hopp over alle» on
// the pause goes to «Lag kontoen din», and the code then writes the answers.
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import Onboarding from "../app/onboarding";
import { useOnbDraft } from "@/features/onboarding/draft";
import {
  completeOnboarding,
  getReceipt,
  settleOnboarding,
} from "@/features/onboarding/receipt";
import { getMyProfile, resetMyProfile } from "@/lib/myProfile";
import { resetSignupProgress } from "@/lib/signupProgress";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: jest.fn(),
    replace: jest.fn(),
    navigate: jest.fn(),
    dismissAll: jest.fn(),
    canDismiss: () => false,
    canGoBack: () => true,
  },
  useFocusEffect: () => {},
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>
);

beforeEach(() => {
  mockPush.mockClear();
  resetMyProfile();
  resetSignupProgress();
  useOnbDraft.getState().reset();
});

const press = (t: string | RegExp) => fireEvent.press(screen.getByText(t));
const flush = () => act(() => jest.runOnlyPendingTimers());

describe("onboarding v69", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  it("walks name, birthday and the first places, then «Hopp over alle»", async () => {
    render(<Onboarding />, { wrapper });
    await act(async () => {}); // the saved draft is looked for on open
    press("Start med navnet ditt");
    flush();
    // The button is never disabled: not ready, a press says why.
    press("Fortsett");
    expect(screen.getByText("Skriv inn navnet ditt.")).toBeTruthy();
    fireEvent.changeText(
      screen.getByPlaceholderText("Fornavn Etternavn"),
      "Kari Nordmann",
    );
    press("Fortsett");
    flush();
    const RULE = "Du må være minst 18 år for å bruke ThirdPlace.";
    expect(screen.getByText(RULE)).toBeTruthy();
    fireEvent.changeText(screen.getByPlaceholderText("DD"), "12");
    fireEvent.changeText(screen.getByPlaceholderText("MM"), "05");
    fireEvent.changeText(screen.getByPlaceholderText("ÅÅÅÅ"), "1990");
    // An adult date shows the age, and the rule line steps aside (walk
    // 2026-12-21: it read as a warning under «Du er N år»).
    expect(screen.getByText(/^Du er \d+ år$/)).toBeTruthy();
    expect(screen.queryByText(RULE)).toBeNull();
    press("Fortsett");
    flush();
    // Område is optional: «Hopp over» top right while no area is picked.
    fireEvent.press(screen.getByLabelText("Hopp over spørsmålet"));
    flush();
    press("Fortsett");
    expect(screen.getByText("Velg minst ett sted.")).toBeTruthy();
    fireEvent.press(screen.getAllByRole("checkbox")[0]);
    press("Fortsett");
    flush();
    press("Fortsett"); // the stack: Fortsett moves on at any card
    flush();
    expect(screen.getByText("Velg 5 til")).toBeTruthy();
    // Every category is open from the start (S1): no fold to open.
    expect(screen.queryByText("Vis alle kategorier")).toBeNull();
    const chips = screen.getAllByRole("checkbox");
    expect(chips.length).toBeGreaterThan(20);
    for (const c of chips.slice(0, 5)) fireEvent.press(c);
    expect(useOnbDraft.getState().picks).toHaveLength(5);
    press("Fortsett");
    flush();
    expect(screen.getByText("Her er noen steder")).toBeTruthy();
    press("Fortsett");
    flush();
    press("Hopp over alle");
    flush();
    expect(mockPush).toHaveBeenLastCalledWith("/register");

    // The code: the answers are written and «Du er inne» has its receipt.
    let done = false;
    act(() => {
      done = completeOnboarding();
    });
    expect(done).toBe(true);
    expect(getMyProfile().name).toBe("Kari Nordmann");
    expect(getMyProfile().interests).toHaveLength(5);
    const rows = getReceipt()?.rows.map((r) => r.label);
    expect(rows).toContain("Interesser");
    expect(rows).not.toContain("Område");
    // The draft stays until «Du er inne» has mounted, then clears.
    expect(useOnbDraft.getState().name).toBe("Kari Nordmann");
    act(() => settleOnboarding());
    expect(useOnbDraft.getState().name).toBe("");
  });

  it("Bilde: the footer says «Hopp over» until a photo is picked (N3)", async () => {
    render(<Onboarding />, { wrapper });
    await act(async () => {});
    act(() => useOnbDraft.getState().patch({ step: 15 }));
    flush();
    expect(screen.getByText("Legg til et bilde")).toBeTruthy();
    expect(screen.queryByLabelText("Hopp over spørsmålet")).toBeNull();
    expect(screen.queryByText("Fortsett")).toBeNull();
    press("Hopp over");
    flush();
    expect(useOnbDraft.getState().step).not.toBe(15);
  });
});
