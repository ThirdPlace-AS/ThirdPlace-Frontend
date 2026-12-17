// Add follow-ups after the critique (0823): the group's rules sit with its
// text, a group can start from one made before, and a place takes an
// optional street address.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Text } from "react-native";

import { AddWizard, withStepPhotos } from "@/features/add/AddWizard";
import { StepTimeline } from "@/features/add/controls";
import { clearAddDraft } from "@/features/add/draftStore";
import { draftFromExperience } from "@/features/add/types";
import {
  buildExperience,
  createGroup,
  resetCreated,
  submitPlace,
  submittedPlaceList,
} from "@/fixtures/created";
import { experiences, groups, places } from "@/fixtures";
import { thingsToKnow } from "@/components/experience/ExperienceSections";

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

// User 2026-12-17: the wizard covers what the experience page shows; each
// step of «Hva dere skal gjøre» takes its own text (0827).
const BASE_EXP = {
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
  steps: [] as string[],
};

describe("Legg til, a step's description (0827)", () => {
  const BASE = BASE_EXP;

  it("stays with its step when an empty one is left out", () => {
    const e = buildExperience({
      ...BASE,
      steps: ["Vi møtes", "  ", "Vi spiller"],
      stepTexts: [" Ved inngangen ", "tapt", "Tre runder"],
    });
    expect(e.itinerary.map((s) => [s.title, s.text])).toEqual([
      ["Vi møtes", "Ved inngangen"],
      ["Vi spiller", "Tre runder"],
    ]);
  });

  it("comes back when the experience is edited", () => {
    const e = buildExperience({
      ...BASE,
      steps: ["Vi møtes"],
      stepTexts: ["Ved inngangen"],
    });
    const d = draftFromExperience(e, {
      area: "Grünerløkka",
      photos: [],
      next: null,
    });
    expect(d.steps).toEqual(["Vi møtes"]);
    expect(d.stepTexts).toEqual(["Ved inngangen"]);
  });

  it("removing a step removes its text too", () => {
    const onRemove = jest.fn();
    render(
      <StepTimeline
        steps={["A", "B"]}
        max={6}
        onChange={() => {}}
        onRemove={onRemove}
        renderField={(i) => <Text>{`felt ${i}`}</Text>}
      />,
      { wrapper },
    );
    fireEvent.press(screen.getByLabelText("Fjern steg 1"));
    expect(onRemove).toHaveBeenCalledWith(0);
  });
});

// User 2026-12-17: the page's Gruppe row can be set from Legg til, to one of
// the viewer's own groups (0828).
describe("Legg til, an experience's group (0828)", () => {
  it("offers no Gruppe before the viewer is in a group", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Opplevelse"));
    expect(
      screen.queryByRole("button", { name: "Flere valg: Gruppe" }),
    ).toBeNull();
  });

  it("picks one of the viewer's groups, and the page links it", () => {
    const { groupId } = createGroup({
      name: "Brettspillklubben",
      about: "",
      area: "Grünerløkka",
      interests: [],
      access: "open",
      photos: [groups[0]!.cover],
    });
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Opplevelse"));
    fireEvent.press(screen.getByRole("button", { name: "Flere valg: Gruppe" }));
    fireEvent.press(screen.getByRole("radio", { name: "Brettspillklubben" }));
    expect(
      screen.getByRole("radio", { name: "Brettspillklubben" }).props
        .accessibilityState,
    ).toMatchObject({ checked: true });
    expect(buildExperience({ ...BASE_EXP, groupId }).groupId).toBe(groupId);
    expect(buildExperience(BASE_EXP).groupId).toBe("");
  });
});

// User 2026-12-17: at an area the page knew nothing about access and left
// Tilgjengelighet out; the host can now tick it (0829).
describe("Legg til, Tilgjengelighet at an area (0829)", () => {
  const key = (e: ReturnType<typeof buildExperience>) =>
    thingsToKnow(e).find((k) => k.key === "tilgjengelighet");

  it("shows what the host ticked, and nothing when they ticked none", () => {
    const ticked = buildExperience({
      ...BASE_EXP,
      accessibility: ["Trinnfri inngang", "Heis"],
    });
    expect(ticked.accessUnknown).toBeUndefined();
    expect(key(ticked)?.summary).toBe("Trinnfri inngang, Heis");
    const none = buildExperience(BASE_EXP);
    expect(none.accessUnknown).toBe(true);
    expect(key(none)).toBeUndefined();
  });

  it("a place keeps its own facts", () => {
    const place = places.find((p) => p.accessibility.length > 0)!;
    const e = buildExperience({
      ...BASE_EXP,
      area: place.name,
      accessibility: ["Heis"],
    });
    expect(e.accessibility).toBeUndefined();
    expect(key(e)?.summary).toBe(place.accessibility.join(", "));
  });

  it("comes back when the experience is edited", () => {
    const e = buildExperience({ ...BASE_EXP, accessibility: ["Heis"] });
    expect(
      draftFromExperience(e, { area: "Grünerløkka", photos: [], next: null })
        .accessibility,
    ).toEqual(["Heis"]);
  });
});

// User 2026-12-17: «match the images or add to each step» (0831).
describe("Legg til, a step's photo (0831)", () => {
  const a = experiences[0]!.photos[0]!;
  const b = experiences[1]!.photos[0]!;
  const own = { uri: "file:///steg.jpg" };

  it("a step takes its own photo, the rest the listing's in turn", () => {
    const e = buildExperience({
      ...BASE_EXP,
      photos: [a, b],
      steps: ["En", "To", "Tre"],
      stepPhotos: [own, undefined, b],
    });
    expect(e.itinerary.map((s) => s.photo)).toEqual([own, b, b]);
  });

  it("comes back when the experience is edited", () => {
    const e = buildExperience({
      ...BASE_EXP,
      photos: [a, b],
      steps: ["En", "To"],
      stepPhotos: [own, undefined],
    });
    const d = withStepPhotos(
      draftFromExperience(e, {
        area: "Grünerløkka",
        photos: [],
        ownPhotos: [],
        next: null,
      }),
      e,
    );
    expect(d.stepPhotos[1]).toBeNull();
    expect(d.ownPhotos[d.stepPhotos[0]! - 9]).toBe(own.uri);
  });
});
