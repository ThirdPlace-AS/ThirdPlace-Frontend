// A2 plan 2026-12-16: Legg til fits anything. Kategori takes any interest
// from the catalogue or a name of your own; lists take your own answers.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AddWizard } from "@/features/add/AddWizard";
import { MoreOptions, OwnTags, tidyTag } from "@/features/add/controls";
import { Text } from "@/components/ui";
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

describe("Kategori, any kind", () => {
  it("offers every other kind and keeps a name of your own", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Sted"));
    fireEvent.press(
      screen.getByRole("radio", { name: "Flere kategorier. Alle typer" }),
    );
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Bakeri»"),
      "  Bakeri   på hjørnet ",
    );
    fireEvent.press(screen.getByText("Bruk «Bakeri på hjørnet»"));
    expect(
      screen.getByRole("radio", { name: "Bakeri på hjørnet. Endre kategori" }),
    ).toBeTruthy();
  });

  // Critique 2026-12-16, slice 6: a place picks a kind of place, not an
  // interest (Jazz and Løping are not places).
  it("a place offers kinds of place, searchable", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Sted"));
    for (const tile of [
      "Kafé",
      "Bar",
      "Restaurant",
      "Park",
      "Galleri",
      "Verksted",
    ])
      expect(screen.getByRole("radio", { name: tile })).toBeTruthy();
    expect(screen.queryByRole("radio", { name: "Utendørs" })).toBeNull();
    fireEvent.press(
      screen.getByRole("radio", { name: "Flere kategorier. Alle typer" }),
    );
    expect(screen.getByText("Alle typer steder")).toBeTruthy();
    expect(screen.queryByPlaceholderText("Søk etter en interesse")).toBeNull();
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Bakeri»"),
      "baker",
    );
    expect(screen.getByText("Treff")).toBeTruthy();
    fireEvent.press(screen.getByRole("radio", { name: "Bakeri" }));
    expect(
      screen.getByRole("radio", { name: "Bakeri. Endre kategori" }),
    ).toBeTruthy();
  });

  it("an experience takes an interest from the catalogue", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Opplevelse"));
    fireEvent.press(
      screen.getByRole("radio", { name: "Flere kategorier. Alle typer" }),
    );
    fireEvent.changeText(
      screen.getByPlaceholderText("Søk etter en interesse"),
      "klatr",
    );
    fireEvent.press(screen.getByText("Klatring"));
    expect(
      screen.getByRole("radio", { name: "Klatring. Endre kategori" }),
    ).toBeTruthy();
  });
});

describe("Gruppe, ideas to start from", () => {
  // Critique 2026-12-16 (0815): the ideas stay while the name is still
  // an idea's, so another can be picked; a typed name hides them.
  it("fills a name and the interest, and can switch to another idea", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Gruppe"));
    fireEvent.press(screen.getByRole("button", { name: "Start fra Bokklubb" }));
    expect(screen.getByDisplayValue("Bokklubb")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Start fra Bokklubb" }).props
        .accessibilityState,
    ).toMatchObject({ selected: true });
    fireEvent.press(
      screen.getByRole("button", { name: "Start fra Fotoklubb" }),
    );
    expect(screen.getByDisplayValue("Fotoklubb")).toBeTruthy();
    expect(screen.queryByText("Fra bunnen av")).toBeNull();
  });

  it("a name of your own hides them", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Gruppe"));
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Løpegjengen på Løkka»"),
      "Sjakk på Løkka",
    );
    expect(screen.queryByText("Start fra en idé")).toBeNull();
  });
});

function Harness({ base }: { base: string[] }) {
  const [v, setV] = useState<string[]>([]);
  return (
    <OwnTags
      base={base}
      selected={v}
      onChange={setV}
      label="Egen vibe"
      placeholder="F.eks. «Lekent»"
    />
  );
}

describe("OwnTags", () => {
  it("adds, refuses a repeat, removes, and stops at five", () => {
    render(<Harness base={["Rolig"]} />, { wrapper });
    const add = (t: string) => {
      fireEvent.press(
        screen.getByRole("button", { name: "Legg til egen, Egen vibe" }),
      );
      fireEvent.changeText(screen.getByPlaceholderText("F.eks. «Lekent»"), t);
      fireEvent.press(screen.getByText("Legg til"));
    };
    add("Lekent");
    expect(screen.getByRole("button", { name: "Fjern Lekent" })).toBeTruthy();
    fireEvent.press(
      screen.getByRole("button", { name: "Legg til egen, Egen vibe" }),
    );
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Lekent»"),
      "lekent",
    );
    expect(screen.getByText("Den er allerede med.")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "Avbryt" }));
    fireEvent.press(screen.getByRole("button", { name: "Fjern Lekent" }));
    expect(screen.queryByRole("button", { name: "Fjern Lekent" })).toBeNull();
    for (const t of ["A1", "B2", "C3", "D4", "E5"]) add(t);
    expect(screen.getByText("Du har lagt til 5 egne.")).toBeTruthy();
  });

  it("tidies what was typed", () => {
    expect(tidyTag("  to   ord ")).toBe("to ord");
  });
});

describe("Flere valg", () => {
  it("folds what is optional and opens by itself when it holds something", () => {
    const { unmount } = render(
      <MoreOptions names={["Sesong"]}>
        <Text>Inni</Text>
      </MoreOptions>,
      { wrapper },
    );
    expect(screen.queryByText("Inni")).toBeNull();
    fireEvent.press(screen.getByRole("button", { name: "Flere valg: Sesong" }));
    expect(screen.getByText("Inni")).toBeTruthy();
    unmount();
    render(
      <MoreOptions names={["Sesong"]} filled>
        <Text>Inni</Text>
      </MoreOptions>,
      { wrapper },
    );
    expect(screen.getByText("Inni")).toBeTruthy();
  });
});
