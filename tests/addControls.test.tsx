// Controls review 2026-12-24, Legg til: «Neste» marks the first missing
// field (item 62), «Lagre og lukk» on every step (item 63), a `kind` link
// opens its flow (item 65), a start time already gone is not offered (item
// 69) and the photo order removes and promotes per row (item 71).
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AddWizard } from "@/features/add/AddWizard";
import { ChoiceTiles } from "@/features/add/controls";
import { clearAddDraft, takeAddDraft } from "@/features/add/draftStore";
import { missingFields, FIELD_ERRORS } from "@/features/add/types";
import { PhotoOrder } from "@/features/add/wizardFields";
import { resetCreated } from "@/fixtures/created";

let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    navigate: jest.fn(),
    dismissTo: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => mockParams,
  useFocusEffect: () => {},
}));

afterEach(() => {
  resetCreated();
  clearAddDraft();
  mockParams = {};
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

const PLACE_TITLE = "F.eks. «Hemmelig takterrasse»";

describe("Legg til, controls review 2026-12-24", () => {
  it("«Neste» marks each missing field, not only the first line", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Sted"));
    fireEvent.changeText(screen.getByPlaceholderText(PLACE_TITLE), "Bakgården");
    fireEvent.press(screen.getByText("Neste"));
    // The title is fine now; the category is what is missing.
    expect(screen.getByText(FIELD_ERRORS.category)).toBeTruthy();
    fireEvent.press(screen.getByRole("radio", { name: "Kafé" }));
    expect(screen.queryByText(FIELD_ERRORS.category)).toBeNull();
  });

  it("missingFields lists a step's fields in screen order", () => {
    const empty = {
      kind: "place",
      title: "",
      category: null,
    } as unknown as Parameters<typeof missingFields>[1];
    expect(missingFields("about", empty)).toEqual(["title", "category"]);
  });

  it("«Lagre og lukk» shows once something is filled in and keeps the draft", () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Sted"));
    expect(screen.queryByText("Lagre og lukk")).toBeNull();
    fireEvent.changeText(screen.getByPlaceholderText(PLACE_TITLE), "Bakgården");
    fireEvent.press(screen.getByText("Lagre og lukk"));
    expect(takeAddDraft()).toMatchObject({ kind: "place", title: "Bakgården" });
  });

  it("a `kind` link opens that flow at its first step", () => {
    mockParams = { kind: "place", at: "1" };
    render(<AddWizard />, { wrapper });
    expect(screen.getByPlaceholderText(PLACE_TITLE)).toBeTruthy();
  });

  // Walk 2026-12-26: back from a flow opened by a link showed the menu the
  // person never saw; a flow picked from the menu still goes back to it.
  it("back from a `kind` link's first step returns to the page it came from", () => {
    const { router } = jest.requireMock("expo-router") as {
      router: { back: jest.Mock };
    };
    router.back.mockClear();
    mockParams = { kind: "place", at: "2" };
    const view = render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getAllByLabelText("Tilbake")[0]!);
    expect(router.back).toHaveBeenCalledTimes(1);
    view.unmount();
    mockParams = {};
    router.back.mockClear();
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Sted"));
    fireEvent.press(screen.getAllByLabelText("Tilbake")[0]!);
    expect(router.back).not.toHaveBeenCalled();
    expect(screen.getByText("Hva vil du legge til?")).toBeTruthy();
  });

  it("a start time already gone is dimmed and cannot be picked", () => {
    const onPress = jest.fn();
    render(
      <ChoiceTiles
        label="Starttid"
        choices={[{ value: "08:00" }, { value: "20:00" }]}
        selected={[]}
        disabled={["08:00"]}
        onPress={onPress}
      />,
    );
    const gone = screen.getByRole("radio", { name: "08:00" });
    expect(gone.props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(gone);
    expect(onPress).not.toHaveBeenCalled();
    fireEvent.press(screen.getByRole("radio", { name: "20:00" }));
    expect(onPress).toHaveBeenCalledWith("20:00");
  });

  it("the photo order removes a photo and makes another the main one", () => {
    const onChange = jest.fn();
    render(
      <PhotoOrder
        photos={["a", "b", "c"]}
        sourceOf={(uri) => ({ uri })}
        onChange={onChange}
      />,
      { wrapper },
    );
    expect(screen.getByText("Hovedbilde")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Fjern bilde 2"));
    expect(onChange).toHaveBeenLastCalledWith(["a", "c"]);
    fireEvent.press(screen.getByLabelText("Gjør bilde 3 til hovedbilde"));
    expect(onChange).toHaveBeenLastCalledWith(["c", "a", "b"]);
  });
});
