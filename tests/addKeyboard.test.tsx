// Add critique 2026-12-16, slice 10 (0818): the keyboard gets out of the
// way. Dragging the step closes it, a pick (chip, tile, card) closes it,
// typing keeps it.
import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Keyboard, ScrollView } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AddWizard } from "@/features/add/AddWizard";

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

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>
  );
}

describe("Legg til and the keyboard", () => {
  it("the step closes the keyboard on drag", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Opplevelse"));
    const list = screen
      .UNSAFE_getAllByType(ScrollView)
      .find((s) => s.props.keyboardDismissMode === "on-drag");
    expect(list).toBeTruthy();
  });

  it("a pick closes the keyboard, typing keeps it", () => {
    const dismiss = jest.spyOn(Keyboard, "dismiss");
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Opplevelse"));
    dismiss.mockClear();
    fireEvent.changeText(
      screen.getByPlaceholderText(
        "F.eks. «Kaffekurs: Latte art for nybegynnere»",
      ),
      "Sjakkveld",
    );
    expect(dismiss).not.toHaveBeenCalled();
    // The name and the category share step 1 (no short page since 0826).
    fireEvent.press(screen.getByRole("radio", { name: "Sosialt" }));
    expect(dismiss).toHaveBeenCalled();
    dismiss.mockRestore();
  });

  // Phone check 2026-12-16: dismissing after the step changed found no
  // focused field, and the keyboard stayed over Gruppe's next steps.
  it("Neste closes the keyboard while the step's field is still there", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Gruppe"));
    const seen: boolean[] = [];
    const dismiss = jest.spyOn(Keyboard, "dismiss").mockImplementation(() => {
      seen.push(screen.queryByLabelText(/Steg 1 av/) !== null);
    });
    fireEvent.press(screen.getAllByText("Løpegruppe")[0]!);
    seen.length = 0;
    fireEvent.press(screen.getByRole("button", { name: "Neste" }));
    expect(screen.getByLabelText(/Steg 2 av/)).toBeTruthy();
    expect(seen[0]).toBe(true);
    dismiss.mockRestore();
  });
});

// Phone check of 0831: a nested list kept React Native's default ("never"),
// so with a field still focused its first tap only closed that field (0833).
describe("Legg til, every scroll lets the first tap through", () => {
  it("each ScrollView in the Add flow says keyboardShouldPersistTaps", () => {
    const fs = jest.requireActual<typeof import("fs")>("fs");
    const path = jest.requireActual<typeof import("path")>("path");
    const dir = path.join(__dirname, "..", "src", "features", "add");
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith(".tsx")) continue;
      const src = fs.readFileSync(path.join(dir, name), "utf8");
      const opens = src.match(/\s<ScrollView\b[\s\S]*?\n\s*>/g) ?? [];
      for (const tag of opens) {
        expect(`${name}: ${tag.includes("keyboardShouldPersistTaps")}`).toBe(
          `${name}: true`,
        );
      }
    }
  });
});
