// Profil's tabs as Instagram's (user 2026-12-19): the four lists sit side by
// side in a pager, a tab tap shows its list and only that list is read out;
// the two experience tabs draw photo tiles, Steder rows and Anmeldelser the
// reviews themselves (2026-12-19: «fits their content»); the @handle leads
// the counts row; Neste plan is a ticket; Høydepunkter come after the
// interests.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ProfileScreen from "@/features/profile/ProfileScreen";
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
    // Steder's list is two tabs away: not mounted until it comes in reach
    // (apple-design pass 0912, review 2026-12-19 Profil #9), so a screen
    // reader cannot find it either.
    expect(
      screen.queryByLabelText(new RegExp(`^${place.name},`), {
        includeHiddenElements: true,
      }),
    ).toBeNull();
    fireEvent.press(screen.getByRole("tab", { name: "Steder" }));
    expect(
      screen.getByRole("tab", { name: "Steder" }).props.accessibilityState
        ?.selected,
    ).toBe(true);
    expect(screen.getByLabelText(new RegExp(`^${place.name},`))).toBeTruthy();
  });
});

describe("each tab fits its content", () => {
  it("draws Steder as rows with the kind and when, that open the place", () => {
    const v = viewer().visited[0];
    const place = placeById(v?.placeId ?? "");
    if (!v || !place) throw new Error("no visited place");
    render(<ProfileScreen />, { wrapper });
    fireEvent.press(screen.getByRole("tab", { name: "Steder" }));
    expect(screen.getByTestId("profile-places")).toBeTruthy();
    expect(
      screen.getAllByText(`${place.category} · ${v.when}`).length,
    ).toBeGreaterThan(0);
    fireEvent.press(screen.getByLabelText(new RegExp(`^${place.name},`)));
    expect(mockPush).toHaveBeenCalledWith(`/place/${place.id}`);
  });

  it("shows what a review says, and reads it out in full", () => {
    const r = viewer().reviews[0];
    if (!r) throw new Error("no review");
    render(<ProfileScreen />, { wrapper });
    fireEvent.press(screen.getByRole("tab", { name: "Anmeldelser" }));
    expect(screen.getByText(r.text)).toBeTruthy();
  });

  it("opens a review's place reviews, read out in full", () => {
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
  it("sits in the top bar, as on a person page (0889)", () => {
    render(<ProfileScreen />, { wrapper });
    const handle = screen.getByTestId("profile-handle");
    expect(String(handle.props.children)).toMatch(/^@/);
    const bar = screen.getByTestId("cover-top-bar");
    expect(within(bar).getByTestId("profile-handle")).toBe(handle);
    expect(within(bar).getByLabelText("Innstillinger")).toBeTruthy();
    // Not on the counts row any more.
    const row = screen.queryByTestId("profile-counts-row");
    if (row) expect(within(row).queryByTestId("profile-handle")).toBeNull();
  });
});

describe("Profil's order", () => {
  it("puts Høydepunkter after the interests", () => {
    render(<ProfileScreen />, { wrapper });
    const tree = JSON.stringify(screen.toJSON());
    const interests = tree.indexOf("profile-interests");
    const highlights = tree.indexOf('"Høydepunkter"');
    expect(interests).toBeGreaterThan(-1);
    expect(highlights).toBeGreaterThan(interests);
  });
});

describe("Neste plan", () => {
  it("is a ticket: the day on a stub, time and place beside it", () => {
    render(<ProfileScreen />, { wrapper });
    const card = screen.queryByTestId("next-plan-card");
    if (!card) return; // no upcoming plan in this account
    expect(
      screen.getByTestId("next-plan-stub", { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(card.props.accessibilityLabel).toMatch(/^Neste plan: /);
  });
});
