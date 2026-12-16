// Add critique 2026-12-16, slice 1 (0811): what the person chose is what
// publishes. Betalt without an amount stops at Pris; a place's own
// facilities show on Se over; leaving a draft nothing was typed into asks
// nothing; the hints name the control on screen.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { thingsToKnow } from "@/components/experience/ExperienceSections";
import { AddWizard } from "@/features/add/AddWizard";
import {
  advanceHint,
  canAdvance,
  draftCopyOf,
  EMPTY_DRAFT,
} from "@/features/add/types";
import { buildExperience, resetCreated } from "@/fixtures/created";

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

describe("Pris", () => {
  const exp = { ...EMPTY_DRAFT, kind: "experience" as const };
  it("Betalt needs an amount", () => {
    expect(canAdvance("price", exp)).toBe(true);
    expect(canAdvance("price", { ...exp, paid: true })).toBe(false);
    expect(advanceHint("price", { ...exp, paid: true })).toBe(
      "Skriv en pris, eller velg Gratis.",
    );
    expect(canAdvance("price", { ...exp, paid: true, price: "0" })).toBe(false);
    expect(canAdvance("price", { ...exp, paid: true, price: "250" })).toBe(
      true,
    );
  });
  it("the quick page stops on it too", () => {
    expect(
      advanceHint("quick", {
        ...exp,
        title: "Kveldstur",
        category: "Sosialt",
        date: "2026-12-20",
        startTime: "18:00",
        area: "Grünerløkka",
        capacity: "8",
        photos: [0],
        paid: true,
      }),
    ).toBe("Skriv en pris, eller velg Gratis.");
  });
  it("a copied paid experience starts as Betalt", () => {
    const e = buildExperience({
      title: "Vinsmaking",
      about: "",
      category: "Kurs & smaking",
      area: "Grünerløkka",
      meetingPoint: "",
      photos: [],
      date: "2026-12-20",
      startTime: "18:00",
      duration: "2 timer",
      repeat: "Gjentas ikke",
      capacity: 8,
      priceNok: 350,
      access: "Alle",
      cancellation: "Gratis frem til 24 t før",
      vibes: [],
      energy: null,
      languages: ["Norsk"],
      included: [],
      steps: [],
    });
    expect(draftCopyOf(e, { area: "Grünerløkka", photos: [] }).paid).toBe(true);
  });
});

describe("Ting å vite states only what the host set", () => {
  const input = {
    title: "Kveldstur",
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
    cancellation: "Gratis frem til 24 t før",
    vibes: [],
    energy: null,
    languages: ["Norsk"],
    included: [],
    steps: [],
  };
  it("leaves out an open level and access with no place", () => {
    const keys = thingsToKnow(buildExperience(input)).map((k) => k.key);
    expect(keys).toEqual(["krav"]);
  });
  it("keeps a level the host chose, and it comes back on edit", () => {
    const e = buildExperience({ ...input, energy: "Høyt" });
    expect(thingsToKnow(e).map((k) => k.key)).toContain("aktivitet");
    expect(draftCopyOf(e, { area: "Grünerløkka", photos: [] }).energy).toBe(
      "Høyt",
    );
    expect(
      draftCopyOf(buildExperience(input), { area: "Grünerløkka", photos: [] })
        .energy,
    ).toBeNull();
  });
});

describe("a place's Se over", () => {
  it("shows the person's own facilities", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Sted"));
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Hemmelig takterrasse»"),
      "Bakgården",
    );
    fireEvent.press(screen.getByRole("radio", { name: "Kafé" }));
    fireEvent.press(screen.getByText("Neste"));
    fireEvent.press(screen.getByLabelText("Område, ikke valgt"));
    fireEvent.press(screen.getByLabelText("Grünerløkka"));
    fireEvent.press(screen.getByText("Neste"));
    fireEvent.press(screen.getByLabelText(/^Eksempelbilder/));
    fireEvent.press(screen.getByLabelText("Bilde 1"));
    fireEvent.press(screen.getByText("Neste"));
    fireEvent.press(screen.getByText("Legg til egen"));
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Hundevennlig»"),
      "Hund",
    );
    fireEvent.press(screen.getByText("Legg til"));
    fireEvent.press(screen.getByText("Neste"));
    expect(screen.getByText("Hund")).toBeTruthy();
  });
});

describe("hints name the control", () => {
  it("Hvor and plasser", () => {
    const exp = { ...EMPTY_DRAFT, kind: "experience" as const };
    expect(advanceHint("where", exp)).toBe("Velg et sted eller et område.");
    expect(advanceHint("where", { ...exp, kind: "place" })).toBe(
      "Velg et område.",
    );
    expect(advanceHint("frame", exp)).toBe("Velg hvor mange som kan bli med.");
  });
});

describe("leaving the first step", () => {
  it("asks nothing when nothing was typed", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Sted"));
    fireEvent.press(screen.getByLabelText("Tilbake"));
    expect(screen.queryByText("Forkaste endringene?")).toBeNull();
    expect(screen.queryByText("Lagre som utkast?")).toBeNull();
    expect(screen.getByText("Hva vil du legge til?")).toBeTruthy();
  });
  it("asks once something was typed", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Sted"));
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Hemmelig takterrasse»"),
      "Bak",
    );
    fireEvent.press(screen.getByLabelText("Tilbake"));
    // A new listing offers to keep a draft (slice 8, 0822).
    expect(screen.getByText("Lagre som utkast?")).toBeTruthy();
  });
});

// Slice 2 (0812): one area row in every flow, with a search in its sheet.
describe("one area control", () => {
  it("a group picks its area from the row, searching the sheet", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Gruppe"));
    fireEvent.changeText(
      screen.getByPlaceholderText(/F\.eks\./),
      "Sjakkvenner",
    );
    fireEvent.press(screen.getByText("Neste"));
    fireEvent.press(screen.getAllByRole("checkbox")[0]!);
    fireEvent.press(screen.getByText("Neste"));
    expect(screen.getByText("Hvor holder dere til?")).toBeTruthy();
    expect(screen.queryByLabelText("Grünerløkka")).toBeNull();
    fireEvent.press(screen.getByLabelText("Område, ikke valgt"));
    fireEvent.changeText(screen.getByLabelText("Søk etter område"), "gruner");
    expect(screen.getByText("Treff")).toBeTruthy();
    expect(screen.queryByLabelText("Frogner")).toBeNull();
    fireEvent.press(screen.getByLabelText("Grünerløkka"));
    expect(screen.getByLabelText(/^Område, Grünerløkka/)).toBeTruthy();
    expect(screen.queryByText("Velg område")).toBeNull();
  });
});

// Critique 2026-12-16, slice 4 (0814): places and price share one step.
describe("places and price on one step", () => {
  it("needs both Kapasitet and a price before Neste", () => {
    const d = {
      ...EMPTY_DRAFT,
      kind: "experience" as const,
      capacity: "",
    };
    expect(advanceHint("frame", d)).toBe("Velg hvor mange som kan bli med.");
    const counted = { ...d, capacity: "8", paid: true, price: "" };
    expect(advanceHint("frame", counted)).toBe(
      "Skriv en pris, eller velg Gratis.",
    );
    expect(canAdvance("frame", { ...counted, price: "250" })).toBe(true);
  });
});
