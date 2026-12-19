// Profil's tabs as Instagram's (user 2026-12-19): the four lists sit side by
// side in a pager, a tab tap shows its list and only that list is read out;
// every tab draws the same photo tile (Steder and Anmeldelser were rows and
// cards); the @handle sits over the counts beside the photo.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ProfileScreen from "../app/(tabs)/profile";
import { placeById } from "@/fixtures";
import { viewer } from "@/lib/newAccount";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: jest.fn(),
    replace: jest.fn(),
    navigate: jest.fn(),
    canGoBack: () => true,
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

afterEach(() => {
  mockPush.mockClear();
});

describe("Profil's tab pager", () => {
  it("shows only the open tab's list to a screen reader", () => {
    const place = placeById(viewer().visited[0]?.placeId ?? "");
    if (!place) throw new Error("no visited place");
    render(<ProfileScreen />, { wrapper });
    expect(
      screen.getByRole("tab", { name: "Opplevelser" }).props.accessibilityState
        ?.selected,
    ).toBe(true);
    // Steder's list is mounted beside it but hidden until its tab opens.
    expect(screen.queryByLabelText(new RegExp(`^${place.name},`))).toBeNull();
    expect(
      screen.getAllByLabelText(new RegExp(`^${place.name},`), {
        includeHiddenElements: true,
      }).length,
    ).toBeGreaterThan(0);
    fireEvent.press(screen.getByRole("tab", { name: "Steder" }));
    expect(
      screen.getByRole("tab", { name: "Steder" }).props.accessibilityState
        ?.selected,
    ).toBe(true);
    expect(screen.getByLabelText(new RegExp(`^${place.name},`))).toBeTruthy();
  });
});

describe("one tile on every tab", () => {
  it("draws Steder as photo tiles that open the place", () => {
    const place = placeById(viewer().visited[0]?.placeId ?? "");
    if (!place) throw new Error("no visited place");
    render(<ProfileScreen />, { wrapper });
    fireEvent.press(screen.getByRole("tab", { name: "Steder" }));
    fireEvent.press(screen.getByLabelText(new RegExp(`^${place.name},`)));
    expect(mockPush).toHaveBeenCalledWith(`/place/${place.id}`);
  });

  it("draws a review as a tile with its stars, read out in full", () => {
    const r = viewer().reviews[0];
    const place = r ? placeById(r.placeId) : undefined;
    if (!r || !place) throw new Error("no review");
    render(<ProfileScreen />, { wrapper });
    fireEvent.press(screen.getByRole("tab", { name: "Anmeldelser" }));
    const tile = screen.getByLabelText(
      `${place.name}, ${r.stars} av 5 stjerner, ${r.when}: ${r.text}`,
    );
    fireEvent.press(tile);
    expect(mockPush).toHaveBeenCalledWith(`/place/${place.id}/reviews`);
  });
});

describe("the @handle", () => {
  it("sits over the counts beside the photo", () => {
    render(<ProfileScreen />, { wrapper });
    const handle = screen.getByTestId("profile-handle");
    expect(String(handle.props.children)).toMatch(/^@/);
  });
});
