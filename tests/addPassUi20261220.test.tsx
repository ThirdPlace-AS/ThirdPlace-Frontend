// Apple-design pass, Legg til (whole-app review 2026-12-19, Legg til #1, #9,
// #15): a Rediger request while a listing is being written asks first, the
// pickers fold æ/ø/å, and a typed name of one of the list's own tiles picks
// that tile.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { interestSections } from "@/components/pickers/InterestPicker";
import { AddWizard } from "@/features/add/AddWizard";
import { OwnTags } from "@/features/add/controls";
import { clearAddDraft } from "@/features/add/draftStore";
import { experiences } from "@/fixtures";
import { resetCreated } from "@/fixtures/created";

let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    dismissTo: jest.fn(),
  },
  useLocalSearchParams: () => mockParams,
  useFocusEffect: () => {},
}));

afterEach(() => {
  mockParams = {};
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

describe("a Rediger request while writing", () => {
  it("asks before it replaces the listing", () => {
    const view = render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Sted"));
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Hemmelig takterrasse»"),
      "Bakeriet",
    );
    mockParams = { edit: experiences[0]!.id };
    view.rerender(<AddWizard />);
    expect(screen.getByText("Lagre som utkast?")).toBeTruthy();
    // Staying keeps what was typed.
    fireEvent.press(screen.getByText("Fortsett å redigere"));
    expect(screen.getByDisplayValue("Bakeriet")).toBeTruthy();
  });

  it("opens straight away when nothing was typed", () => {
    mockParams = { edit: experiences[0]!.id };
    render(<AddWizard />, { wrapper });
    expect(screen.queryByText("Lagre som utkast?")).toBeNull();
    expect(screen.getByDisplayValue(experiences[0]!.title)).toBeTruthy();
  });
});

describe("pickers fold æ, ø and å", () => {
  it("«ol» finds Øl and «baerekraft» finds Bærekraft", () => {
    const labels = (q: string) =>
      interestSections(q).flatMap((s) => s.items.map((i) => i.label));
    expect(labels("ol")).toContain("Øl");
    expect(labels("baerekraft")).toContain("Bærekraft");
  });
});

describe("OwnTags", () => {
  function Harness() {
    const [selected, setSelected] = useState<string[]>([]);
    return (
      <>
        <OwnTags
          base={["Rullestolvennlig"]}
          selected={selected}
          onChange={setSelected}
          label="Egen fasilitet"
          placeholder="F.eks. «Hundevennlig»"
        />
        {selected.map((s) => (
          <OwnTagsPicked key={s} value={s} />
        ))}
      </>
    );
  }
  function OwnTagsPicked({ value }: { value: string }) {
    return <Text>{`valgt:${value}`}</Text>;
  }

  it("a typed name of a tile picks the tile, not a second tag", () => {
    render(<Harness />, { wrapper });
    fireEvent.press(screen.getByLabelText("Legg til egen, Egen fasilitet"));
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Hundevennlig»"),
      "rullestolvennlig",
    );
    fireEvent(
      screen.getByPlaceholderText("F.eks. «Hundevennlig»"),
      "submitEditing",
    );
    expect(screen.getByText("valgt:Rullestolvennlig")).toBeTruthy();
    expect(screen.queryByText("valgt:rullestolvennlig")).toBeNull();
  });
});
