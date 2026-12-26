// Add review 2026-12-15, bigger fixes (0789): «Neste» on an unfinished step
// says what is missing and marks the field; a place's Hvor shows its pin on
// a drawn map once an area is picked; a sent-in place keeps everything the
// person entered (category, text, photos, details).
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AddWizard } from "@/features/add/AddWizard";
import { stepsFor } from "@/features/add/types";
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
    // Nothing typed yet: no reason under the button (walk 4 #19).
    expect(screen.queryByText("Navnet trenger minst 3 tegn.")).toBeNull();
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
    fireEvent.press(screen.getByRole("radio", { name: "Kafé" }));
    fireEvent.changeText(
      screen.getByPlaceholderText("Hva gjør dette stedet spesielt?"),
      "En stille hage bak kafeen.",
    );
    fireEvent.press(screen.getByText("Neste"));
    expect(screen.queryByLabelText("Bakgården på kartet")).toBeNull();
    fireEvent.press(screen.getByLabelText("Område, ikke valgt"));
    fireEvent.press(screen.getByLabelText("Grünerløkka"));
    expect(screen.getByLabelText("Bakgården på kartet")).toBeTruthy();
    fireEvent.press(screen.getByText("Neste"));
    fireEvent.press(screen.getByLabelText(/^Eksempelbilder/));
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
    // Interesse is optional, folded under «Flere valg» (A2).
    expect(screen.queryByLabelText("Interesse, ikke valgt")).toBeNull();
    fireEvent.press(
      screen.getByRole("button", { name: "Flere valg: Interesse" }),
    );
    expect(screen.getByLabelText("Interesse, ikke valgt")).toBeTruthy();
    fireEvent.changeText(
      screen.getByPlaceholderText(
        "F.eks. «Kaffekurs: Latte art for nybegynnere»",
      ),
      "Sjakkveld",
    );
    // Kategori: tiles with the category's drawing, one pick (2026-12-16).
    fireEvent.press(screen.getByRole("radio", { name: "Sosialt" }));
    expect(
      screen.getByRole("radio", { name: "Sosialt" }).props.accessibilityState,
    ).toMatchObject({ checked: true });
    fireEvent.press(screen.getByText("Neste"));
    // Når: Starter picks one time of day (or Annet tidspunkt), Varighet is
    // a slider, Gjentas one segment; nothing reads as a checkbox.
    expect(screen.getByText("Når skjer det?")).toBeTruthy();
    expect(screen.getByRole("radio", { name: /^18\.00/ })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Annet tidspunkt" })).toBeTruthy();
    // Varighet is a slider (its stops wait for a layout jest never runs).
    expect(screen.getByText("Varighet")).toBeTruthy();
    expect(screen.queryByRole("radio", { name: "2 timer" })).toBeNull();
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
  });
});

// User 2026-12-17: an experience is step pages, never one page; every
// field sits on its step (the short page of 0792/0816 is gone).
describe("Legg til, an experience step by step", () => {
  it("opens on step 1 of 8 with the description, not a short page", () => {
    expect(stepsFor("experience")).toEqual([
      "about",
      "when",
      "where",
      "photos",
      "frame",
      "mood",
      "plan",
      "review",
    ]);
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Opplevelse"));
    expect(screen.queryByText("Ny opplevelse")).toBeNull();
    expect(screen.queryByText("Legg til mer")).toBeNull();
    expect(screen.getByLabelText("Steg 1 av 8")).toBeTruthy();
    expect(screen.getByText("Hva skjer?")).toBeTruthy();
    expect(screen.getByText("Beskrivelse")).toBeTruthy();
    // The other steps wait for their own pages.
    expect(screen.queryByText("Når skjer det?")).toBeNull();
    expect(screen.queryByText("Plasser og pris")).toBeNull();
  });
});

// Add review 2026-12-15: the photo order was the order of taps; the picked
// photos now list in order (dragged by a handle since controls review
// 2026-12-24 #71, with «Gjør til hovedbilde» and «Fjern» per row), the
// first being the main one.
describe("Legg til, photo order (0796)", () => {
  it("moves a photo up to become the main photo", async () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Gruppe"));
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Løpegjengen på Løkka»"),
      "Løpegjengen",
    );
    fireEvent.press(screen.getByText("Neste"));
    // The interests mount the frame after the step's title (walk 3).
    fireEvent.press((await screen.findAllByRole("checkbox"))[0]!);
    fireEvent.press(screen.getByText("Neste"));
    fireEvent.press(screen.getByLabelText("Område, ikke valgt"));
    fireEvent.press(screen.getByLabelText("Grünerløkka"));
    fireEvent.press(screen.getByText("Neste"));
    expect(screen.queryByText("Rekkefølge")).toBeNull();
    fireEvent.press(screen.getByLabelText(/^Eksempelbilder/));
    fireEvent.press(screen.getByLabelText("Bilde 1"));
    fireEvent.press(screen.getByLabelText("Bilde 3"));
    expect(screen.getByText("Rekkefølge")).toBeTruthy();
    // The grid's badges follow: photo 3 is second until moved up.
    fireEvent.press(screen.getByLabelText("Gjør bilde 2 til hovedbilde"));
    // A picked photo says its place to a screen reader (walk 0996).
    const third = screen.getByLabelText("Bilde 3, hovedbilde");
    expect(third.props.accessibilityState).toMatchObject({ checked: true });
    expect(within(third).getByText("Hovedbilde")).toBeTruthy();
    expect(
      within(screen.getByLabelText("Bilde 1, nummer 2")).getByText("2"),
    ).toBeTruthy();
  });
});
