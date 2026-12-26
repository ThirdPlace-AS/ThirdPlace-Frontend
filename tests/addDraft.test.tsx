// Add critique 2026-12-16, slice 8 (0822): an unfinished listing can be kept
// as a draft for the session, shown as «Fortsett på utkastet» on the menu.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AddWizard } from "@/features/add/AddWizard";
import { clearAddDraft } from "@/features/add/draftStore";
import { resetCreated } from "@/fixtures/created";

jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    dismissTo: jest.fn(),
  },
  useLocalSearchParams: () => ({}),
  useFocusEffect: () => {},
}));

afterEach(() => {
  clearAddDraft();
  resetCreated();
});

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>
  );
}

async function saveFromFirstStep() {
  fireEvent.press(screen.getByLabelText("Tilbake"));
  fireEvent.press(screen.getByText("Lagre utkast"));
  await waitFor(() =>
    expect(screen.getByText("Hva vil du legge til?")).toBeTruthy(),
  );
}

describe("Legg til, the session draft", () => {
  it("keeps what was typed and opens it again from the menu", async () => {
    render(<AddWizard />, { wrapper });
    expect(screen.queryByText("Fortsett på utkastet")).toBeNull();
    fireEvent.press(screen.getByText("Sted"));
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Hemmelig takterrasse»"),
      "Bakeriet",
    );
    await saveFromFirstStep();
    fireEvent.press(
      screen.getByRole("button", {
        name: "Fortsett på utkastet. Sted · Bakeriet",
      }),
    );
    expect(screen.getByDisplayValue("Bakeriet")).toBeTruthy();
    // Opened, it is no longer on the menu: leaving asks again.
    fireEvent.press(screen.getByLabelText("Tilbake"));
    expect(screen.getByText("Lagre som utkast?")).toBeTruthy();
  });

  it("opens at the first step that still needs something", async () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Gruppe"));
    // The idea fills the name and the interest: steps 1 and 2 are done.
    fireEvent.press(screen.getByRole("button", { name: "Start fra Bokklubb" }));
    await saveFromFirstStep();
    fireEvent.press(screen.getByText("Fortsett på utkastet"));
    expect(screen.getByText("Hvor holder dere til?")).toBeTruthy();
  });

  it("Forkast keeps no draft", async () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Sted"));
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Hemmelig takterrasse»"),
      "Bak",
    );
    fireEvent.press(screen.getByLabelText("Tilbake"));
    fireEvent.press(screen.getByText("Forkast"));
    await waitFor(() =>
      expect(screen.getByText("Hva vil du legge til?")).toBeTruthy(),
    );
    expect(screen.queryByText("Fortsett på utkastet")).toBeNull();
  });

  it("deletes the draft after asking", async () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Sted"));
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Hemmelig takterrasse»"),
      "Bak",
    );
    await saveFromFirstStep();
    fireEvent.press(screen.getByLabelText("Slett utkastet"));
    expect(screen.getByText("Slette utkastet?")).toBeTruthy();
    fireEvent.press(screen.getByText("Slett"));
    // The draft goes after the sheet has closed.
    await act(async () => {
      await new Promise((r) => setTimeout(r, 400));
    });
    expect(screen.queryByText("Fortsett på utkastet")).toBeNull();
  });
});
