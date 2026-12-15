// Add review 2026-12-15, bigger fixes (0789): «Neste» on an unfinished step
// says what is missing and marks the field; a place's Hvor shows its pin on
// a drawn map once an area is picked; a sent-in place keeps everything the
// person entered (category, text, photos, details).
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AddWizard } from "@/features/add/AddWizard";
import { interestById, interestForLabel } from "@/fixtures/catalog/interests";
import {
  buildExperience,
  resetCreated,
  submittedPlaceList,
} from "@/fixtures/created";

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

afterEach(() => resetCreated());

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>
  );
}

describe("Legg til, unfinished steps", () => {
  it("«Neste» stays pressable and names what is missing", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Sted"));
    expect(screen.queryByText("Minst 3 tegn.")).toBeNull();
    fireEvent.press(screen.getByText("Neste"));
    // Still on the first step, with the field marked.
    expect(screen.getByText("Minst 3 tegn.")).toBeTruthy();
    expect(screen.getByText("Navnet trenger minst 3 tegn.")).toBeTruthy();
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Hemmelig takterrasse»"),
      "Bakgården",
    );
    expect(screen.queryByText("Minst 3 tegn.")).toBeNull();
  });
});

describe("Legg til, a place", () => {
  it("shows its pin on Hvor and keeps what was entered", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Sted"));
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Hemmelig takterrasse»"),
      "Bakgården",
    );
    fireEvent.press(screen.getByLabelText("Kategori, ikke valgt"));
    fireEvent.press(screen.getByText("Kafé"));
    fireEvent.changeText(
      screen.getByPlaceholderText("Hva gjør dette stedet spesielt?"),
      "En stille hage bak kafeen.",
    );
    fireEvent.press(screen.getByText("Neste"));
    expect(screen.queryByLabelText("Bakgården på kartet")).toBeNull();
    fireEvent.press(screen.getByLabelText("Grünerløkka"));
    expect(screen.getByLabelText("Bakgården på kartet")).toBeTruthy();
    fireEvent.press(screen.getByText("Neste"));
    fireEvent.press(screen.getByLabelText("Bilde 1"));
    // Through the remaining steps to «Send inn til vurdering».
    for (let i = 0; i < 4; i++) {
      const send = screen.queryByText("Send inn til vurdering");
      if (send) break;
      fireEvent.press(screen.getByText("Neste"));
    }
    fireEvent.press(screen.getByText("Send inn til vurdering"));
    const [sent] = submittedPlaceList();
    expect(sent).toMatchObject({
      name: "Bakgården",
      area: "Grünerløkka",
      category: "Kafé",
      about: "En stille hage bak kafeen.",
    });
    expect(sent!.photos).toHaveLength(1);
  });
});

describe("Legg til, an experience's choices (0791)", () => {
  const BASE = {
    title: "Sjakkveld",
    about: "",
    category: "Sosialt",
    area: "Grünerløkka",
    meetingPoint: "",
    photos: [],
    date: "2026-12-20",
    startTime: "18:00",
    duration: "2 timer",
    repeat: "Gjentas ikke",
    capacity: 8,
    priceNok: 0,
    access: "Alle",
    cancellation: "Ingen refusjon",
    vibes: [],
    energy: null,
    languages: ["Norsk"],
    included: [],
    steps: [],
  };

  it("takes the picked interest, else the category's own one", () => {
    const chess = interestById("sjakk")!;
    expect(buildExperience({ ...BASE, interest: chess.label }).interestId).toBe(
      "sjakk",
    );
    expect(buildExperience({ ...BASE, category: "Musikk" }).interestId).toBe(
      interestForLabel("Musikk")!.id,
    );
    expect(buildExperience(BASE).interestId).toBeUndefined();
  });

  it("single choices read as radios, several as checkboxes", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Opplevelse"));
    expect(screen.getByLabelText("Interesse, ikke valgt")).toBeTruthy();
    fireEvent.changeText(
      screen.getByPlaceholderText(
        "F.eks. «Kaffekurs: Latte art for nybegynnere»",
      ),
      "Sjakkveld",
    );
    fireEvent.press(screen.getByLabelText("Kategori, ikke valgt"));
    fireEvent.press(screen.getByText("Sosialt"));
    fireEvent.press(screen.getByText("Neste"));
    // Når: Starter, Varighet and Gjentas each pick one.
    expect(screen.getByText("Når skjer det?")).toBeTruthy();
    expect(screen.getByRole("radio", { name: /2 timer/ })).toBeTruthy();
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
  });
});
