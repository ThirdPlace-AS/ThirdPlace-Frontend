// Apple-design pass, Sveip / group swipe / Lagret (whole-app review
// 2026-12-19, Sveip #3, #4, #6, #9, #10, #14): nobody invited until picked,
// no start on an empty saved deck, a chip that hides everything says so,
// the long-press menu reaches a screen reader, photos say which one shows.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react-native";
import { Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { useMapSaved } from "@/components/map/hooks/useMapSaved";
import { PhotoCarousel } from "@/components/swipe/PhotoCarousel";
import { EmptyState } from "@/components/ui";
import GroupSwipeScreen from "@/features/groupswipe/GroupSwipeScreen";
import SavedScreen from "@/features/saved/SavedScreen";
import { experiences } from "@/fixtures";
import { resetFollowing } from "@/lib/following";

let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    navigate: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => mockParams,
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
  mockParams = {};
  act(() => resetFollowing());
});

describe("group swipe", () => {
  it("starts with nobody invited", () => {
    render(<GroupSwipeScreen />, { wrapper });
    expect(screen.getByText("Velg minst én venn.")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Start gruppe-sveip" }).props
        .accessibilityState,
    ).toMatchObject({ disabled: true });
  });

  it("from Lagret with nothing saved, asks for a save first", () => {
    mockParams = { from: "saved" };
    render(<GroupSwipeScreen />, { wrapper });
    expect(screen.getByText("Lagre minst én opplevelse først.")).toBeTruthy();
  });
});

describe("Lagret", () => {
  it("a chip that hides everything says so, and Vis alle brings it back", () => {
    const saved = renderHook(() => useMapSaved());
    const key = `experience:${experiences[0]!.id}`;
    act(() => saved.result.current.toggle(key));
    render(<SavedScreen />, { wrapper });
    fireEvent.press(screen.getByText("Bedrifter"));
    expect(screen.getByText("Ingen bedrifter lagret")).toBeTruthy();
    expect(screen.queryByText("Ingenting lagret – ennå")).toBeNull();
    fireEvent.press(screen.getByText("Vis alle"));
    expect(screen.getByText(experiences[0]!.title)).toBeTruthy();
    act(() => saved.result.current.toggle(key));
  });

  it("offers Del, Vis på kartet and Fjern as screen-reader actions", () => {
    const saved = renderHook(() => useMapSaved());
    const e = experiences[0]!;
    const key = `experience:${e.id}`;
    act(() => saved.result.current.toggle(key));
    render(<SavedScreen />, { wrapper });
    const tile = screen.getByRole("link", { name: new RegExp(e.title) });
    expect(
      tile.props.accessibilityActions.map((a: { label: string }) => a.label),
    ).toEqual(["Del", "Vis på kartet", "Fjern fra Lagret"]);
    act(() => saved.result.current.toggle(key));
  });
});

describe("photo carousel", () => {
  it("says which photo shows", () => {
    const e = experiences.find((x) => x.photos.length > 1)!;
    render(<PhotoCarousel photos={e.photos} interactive />, { wrapper });
    expect(
      screen.getByRole("button", { name: "Neste bilde" }).props
        .accessibilityValue,
    ).toEqual({ text: `Bilde 1 av ${e.photos.length}` });
  });
});

describe("EmptyState footer", () => {
  it("renders under the actions", () => {
    render(
      <EmptyState
        icon="albums-outline"
        title="Du har sett alt for nå"
        actionLabel="Endre filtre"
        footer={<Text>Angre siste sveip</Text>}
      />,
    );
    expect(screen.getByText("Angre siste sveip")).toBeTruthy();
  });
});
