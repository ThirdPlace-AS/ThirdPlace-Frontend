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
import { advanceHint, EMPTY_DRAFT, stepsFor } from "@/features/add/types";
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
    fireEvent.press(screen.getByText("Legg til mer"));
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
    expect(screen.getByRole("radio", { name: /^18:00/ })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Annet tidspunkt" })).toBeTruthy();
    // Varighet is a slider (its stops wait for a layout jest never runs).
    expect(screen.getByText("Varighet")).toBeTruthy();
    expect(screen.queryByRole("radio", { name: "2 timer" })).toBeNull();
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
  });
});

// User 2026-12-15 (A1): an experience is made the quick way (one page with
// what publishing needs, then Se over) or step by step (the design's steps).
describe("Legg til, an experience the quick way (0792)", () => {
  it("is one page and Se over; the hint names the first missing field", () => {
    expect(stepsFor("experience", true)).toEqual(["quick", "review"]);
    expect(stepsFor("experience")).toHaveLength(8);
    const d = { ...EMPTY_DRAFT, kind: "experience" as const, quick: true };
    expect(advanceHint("quick", d)).toBe("Navnet trenger minst 3 tegn.");
    const named = { ...d, title: "Sjakkveld", category: "Sosialt" };
    expect(advanceHint("quick", named)).toBe("Velg dato og starttid.");
    const ready = {
      ...named,
      date: "2026-12-20",
      startTime: "18:00",
      area: "Grünerløkka",
      capacity: "8",
      photos: [0],
    };
    // No vibes needed on the quick way.
    expect(advanceHint("quick", ready)).toBeNull();
  });

  // Critique 2026-12-16 (0816): Opplevelse opens the short page at once,
  // with no way sheet and no step counter.
  it("opens the short page with the parts, without the extras", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Opplevelse"));
    expect(screen.queryByText("Hvordan vil du lage den?")).toBeNull();
    expect(screen.getByText("Ny opplevelse")).toBeTruthy();
    expect(screen.queryByText(/^Steg \d+ av/)).toBeNull();
    // Beskrivelse and Hvem kan bli med wait behind «Legg til mer».
    expect(screen.queryByText("Beskrivelse")).toBeNull();
    expect(screen.queryByText("Hvem kan bli med?")).toBeNull();
    // The date is the coming week as chips; the calendar only on demand.
    expect(screen.queryByLabelText("Forrige måned")).toBeNull();
    fireEvent.press(screen.getByRole("radio", { name: "I morgen" }));
    expect(
      screen.getByRole("radio", { name: "I morgen" }).props.accessibilityState,
    ).toMatchObject({ checked: true });
    fireEvent.press(screen.getByRole("radio", { name: "Annen dato" }));
    expect(screen.getByLabelText("Forrige måned")).toBeTruthy();
    for (const part of [
      "Hva skjer?",
      "Når skjer det?",
      "Hvor skjer det?",
      "Bilder",
      "Plasser og pris",
    ])
      expect(screen.getByText(part)).toBeTruthy();
    expect(screen.queryByText("Gjentas")).toBeNull();
    expect(screen.queryByText("Flere valg")).toBeNull();
    expect(screen.queryByLabelText("Interesse, ikke valgt")).toBeNull();
    // Hvor stays short: the areas open from one row (0794).
    expect(screen.queryByLabelText("Grünerløkka")).toBeNull();
    fireEvent.press(screen.getByLabelText("Område, ikke valgt"));
    expect(screen.getByText("Velg område")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Grünerløkka"));
    expect(screen.getByLabelText(/^Område, Grünerløkka/)).toBeTruthy();
    expect(screen.queryByLabelText("Grünerløkka")).toBeNull();
    fireEvent.press(screen.getByText("Neste"));
    expect(screen.getByText("Navnet trenger minst 3 tegn.")).toBeTruthy();
    // «Legg til mer» keeps the name and opens the first step.
    fireEvent.changeText(
      screen.getByPlaceholderText(
        "F.eks. «Kaffekurs: Latte art for nybegynnere»",
      ),
      "Sjakkveld",
    );
    fireEvent.changeText(
      screen.getByPlaceholderText(
        "F.eks. «Kaffekurs: Latte art for nybegynnere»",
      ),
      "Sj",
    );
    expect(screen.getByText("Minst 3 tegn.")).toBeTruthy();
    fireEvent.press(screen.getByText("Legg til mer"));
    expect(screen.getByLabelText("Steg 1 av 8")).toBeTruthy();
    // The steps start calm: the quick page's red mark is not carried over.
    expect(screen.queryByText("Minst 3 tegn.")).toBeNull();
    fireEvent.changeText(
      screen.getByPlaceholderText(
        "F.eks. «Kaffekurs: Latte art for nybegynnere»",
      ),
      "Sjakkveld",
    );
    expect(screen.getByDisplayValue("Sjakkveld")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Flere valg: Interesse" }),
    ).toBeTruthy();
  });
});

// Add review 2026-12-15: the photo order was the order of taps; the picked
// photos now list in order with up and down, the first being the main one.
describe("Legg til, photo order (0796)", () => {
  it("moves a photo up to become the main photo", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Gruppe"));
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Løpegjengen på Løkka»"),
      "Løpegjengen",
    );
    fireEvent.press(screen.getByText("Neste"));
    fireEvent.press(screen.getAllByRole("checkbox")[0]!);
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
    fireEvent.press(screen.getByLabelText("Gjør til hovedbilde"));
    const third = screen.getByLabelText("Bilde 3");
    expect(within(third).getByText("Hovedbilde")).toBeTruthy();
    expect(
      within(screen.getByLabelText("Bilde 1")).getByText("2"),
    ).toBeTruthy();
  });
});
