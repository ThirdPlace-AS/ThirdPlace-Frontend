// Add critique 2026-12-16, slice 3 (0813): one photo step in every flow.
// Your own photos come first (a group too), the library folds under
// «Eksempelbilder», and one photo is enough.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AddWizard } from "@/features/add/AddWizard";
import { groupById } from "@/fixtures";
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
jest.mock("@/lib/photoPicker", () => ({
  pickGalleryPhoto: () =>
    Promise.resolve({ status: "picked", uri: "file:///own.jpg" }),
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

describe("the photo step", () => {
  it("a group starts from its own photo, one is enough", async () => {
    render(<AddWizard />, { wrapper });
    fireEvent.press(screen.getByText("Gruppe"));
    fireEvent.press(screen.getByText("Fra bunnen av"));
    fireEvent.changeText(
      screen.getByPlaceholderText(/F\.eks\./),
      "Sjakkvenner",
    );
    fireEvent.press(screen.getByText("Neste"));
    fireEvent.press(screen.getAllByRole("checkbox")[0]!);
    fireEvent.press(screen.getByText("Neste"));
    fireEvent.press(screen.getByLabelText("Område, ikke valgt"));
    fireEvent.press(screen.getByLabelText("Grünerløkka"));
    fireEvent.press(screen.getByText("Neste"));
    expect(screen.getByText("Bilder")).toBeTruthy();
    // The library waits behind its row.
    expect(screen.queryByLabelText("Bilde 1")).toBeNull();
    await act(async () => {
      fireEvent.press(screen.getByLabelText("Legg til bilde fra telefonen"));
    });
    expect(screen.getByLabelText("Ditt bilde 1")).toBeTruthy();
    expect(screen.getByText("Hovedbilde")).toBeTruthy();
    for (let i = 0; i < 3; i++) {
      if (screen.queryByText("Opprett gruppen")) break;
      fireEvent.press(screen.getByText("Neste"));
    }
    fireEvent.press(screen.getByText("Opprett gruppen"));
    const g = groupById("gx1");
    expect(g?.cover).toEqual({ uri: "file:///own.jpg" });
    expect(g?.photos).toHaveLength(1);
  });

  it("the library opens from Eksempelbilder", () => {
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
    expect(screen.queryByText(/maks 10 MB/)).toBeNull();
    fireEvent.press(screen.getByLabelText(/^Eksempelbilder/));
    fireEvent.press(screen.getByLabelText("Bilde 2"));
    expect(screen.getByText("Hovedbilde")).toBeTruthy();
  });
});
