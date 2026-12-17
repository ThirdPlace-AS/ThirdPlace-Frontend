// Add follow-ups after the critique (0823): the group's rules sit with its
// text, a group can start from one made before, and a place takes an
// optional street address.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AddWizard } from "@/features/add/AddWizard";
import { clearAddDraft } from "@/features/add/draftStore";
import {
  createGroup,
  resetCreated,
  submitPlace,
  submittedPlaceList,
} from "@/fixtures/created";
import { groups } from "@/fixtures";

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

describe("group rules", () => {
  it("are written on Om gruppen, under Flere valg", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Gruppe"));
    expect(screen.getByText("Om gruppen")).toBeTruthy();
    fireEvent.press(screen.getByLabelText(/^Flere valg/));
    expect(screen.getByLabelText("Regler for gruppen")).toBeTruthy();
  });
});

describe("start from a previous group", () => {
  it("is offered once a group was made, and fills its text, not its name", () => {
    const { groupId } = createGroup({
      name: "Sjakkvenner",
      about: "Vi spiller lyn hver torsdag.",
      interests: ["Sjakk"],
      area: "Grünerløkka",
      photos: [groups[0]!.cover],
      access: "open",
      rules: "Ingen remis før trekk 20.",
    });
    expect(groupId).toBeTruthy();
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Gruppe"));
    fireEvent.press(screen.getByText("Start fra en tidligere gruppe"));
    fireEvent.press(screen.getByRole("button", { name: "Sjakkvenner" }));
    expect(
      screen.getByDisplayValue("Vi spiller lyn hver torsdag."),
    ).toBeTruthy();
    expect(screen.queryByDisplayValue("Sjakkvenner")).toBeNull();
    // Filled in, the offer goes.
    expect(screen.queryByText("Start fra en tidligere gruppe")).toBeNull();
  });

  it("is not offered before any group was made", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Gruppe"));
    expect(screen.queryByText("Start fra en tidligere gruppe")).toBeNull();
  });
});

describe("a new listing starts calm", () => {
  it("does not carry the nudge from one left on the menu", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Gruppe"));
    fireEvent.press(screen.getByText("Neste"));
    expect(screen.getByText("Minst 3 tegn.")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Tilbake"));
    fireEvent.press(screen.getByText("Sted"));
    expect(screen.queryByText("Minst 3 tegn.")).toBeNull();
  });
});

describe("place address", () => {
  it("is an optional field on Hvor er det?", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Sted"));
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Hemmelig takterrasse»"),
      "Bakeli",
    );
    fireEvent.press(screen.getAllByRole("radio")[0]!);
    fireEvent.press(screen.getByText("Neste"));
    expect(screen.getByText("Hvor er det?")).toBeTruthy();
    const field = screen.getByLabelText("Adresse");
    expect(screen.getByText("Valgfritt")).toBeTruthy();
    fireEvent.changeText(field, "Thorvald Meyers gate 12");
    expect(screen.getByDisplayValue("Thorvald Meyers gate 12")).toBeTruthy();
  });

  it("is kept with the place sent in", () => {
    submitPlace("Bakeli", "Grünerløkka", {
      category: "Bakeri",
      about: "",
      photos: [],
      features: [],
      season: "",
      street: " Thorvald Meyers gate 12 ",
    });
    expect(submittedPlaceList()[0]!.street).toBe("Thorvald Meyers gate 12");
  });
});
