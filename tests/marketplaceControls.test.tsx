// Controls review 2026-12-24, items 2, 10, 25, 66 and 112: a listing has its
// own photos (never another listing's), a new one can wait as a draft,
// Marketplace's Type is one choice in one place and «Nullstill søk» clears
// everything that narrows the list.
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ListingEditorScreen from "@/features/marketplace/ListingEditorScreen";
import MarketplaceScreen from "@/features/marketplace/MarketplaceScreen";
import MyListingsScreen from "@/features/marketplace/MyListingsScreen";
import { listings } from "@/fixtures";
import {
  isListingDraft,
  listingCover,
  listingPhotos,
  resetCreated,
} from "@/fixtures/created";

const mockPush = jest.fn();
const mockBack = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: () => mockBack(),
    replace: jest.fn(),
    navigate: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => mockParams,
  useFocusEffect: () => {},
}));

const mockPick = jest.fn<() => Promise<unknown>>();
jest.mock("@/features/add/galleryPick", () => ({
  pickGalleryPhotos: () => mockPick(),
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

beforeEach(() => {
  mockPush.mockClear();
  mockBack.mockClear();
  mockPick.mockReset();
  mockParams = {};
});
afterEach(() => {
  act(() => resetCreated());
});

const titleField = () =>
  screen.getByPlaceholderText("F.eks. «Koselig lokale med scene»");
const created = (title: string) => listings.find((l) => l.title === title)!;

describe("Ny listing", () => {
  it("publishes without another listing's photos", () => {
    render(<ListingEditorScreen />, { wrapper });
    fireEvent.changeText(titleField(), "Uten bilder");
    fireEvent.press(screen.getByText("Publiser listing"));
    const l = created("Uten bilder");
    expect(listingPhotos(l)).toEqual([]);
    expect(listingCover(l)).toBeNull();
  });

  it("keeps the photos picked from the phone, in order", async () => {
    mockPick.mockResolvedValue({
      status: "picked",
      uris: ["file:///a.jpg", "file:///b.jpg"],
    });
    render(<ListingEditorScreen />, { wrapper });
    fireEvent.changeText(titleField(), "Med bilder");
    await act(async () => {
      fireEvent.press(screen.getByText("Legg til bilder fra telefonen"));
    });
    expect(screen.getByText("Hovedbilde")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Gjør bilde 2 til hovedbilde"));
    fireEvent.press(screen.getByText("Publiser listing"));
    const l = created("Med bilder");
    expect(listingPhotos(l)).toEqual([
      { uri: "file:///b.jpg" },
      { uri: "file:///a.jpg" },
    ]);
  });

  it("«Lagre utkast» keeps it out of Marketplace until it is published", () => {
    render(<ListingEditorScreen />, { wrapper });
    fireEvent.changeText(titleField(), "Et utkast");
    fireEvent.press(screen.getByText("Lagre utkast"));
    const l = created("Et utkast");
    expect(isListingDraft(l.id)).toBe(true);
    const market = render(<MarketplaceScreen />, { wrapper });
    expect(screen.queryByText("Et utkast")).toBeNull();
    market.unmount();
    // Publishing the draft from its editor moves it to Aktive.
    mockParams = { id: l.id };
    const editor = render(<ListingEditorScreen />, { wrapper });
    fireEvent.press(screen.getByText("Publiser listing"));
    editor.unmount();
    expect(isListingDraft(l.id)).toBe(false);
    render(<MarketplaceScreen />, { wrapper });
    expect(screen.getByText("Et utkast")).toBeTruthy();
  });

  it("Type is one choice", () => {
    render(<ListingEditorScreen />, { wrapper });
    const radios = screen.getAllByRole("radio");
    expect(radios.length).toBeGreaterThan(1);
    expect(
      radios.filter((r) => r.props.accessibilityState?.checked === true),
    ).toHaveLength(1);
  });
});

describe("Marketplace", () => {
  it("Type is one radio row, not repeated in Filtre", () => {
    render(<MarketplaceScreen />, { wrapper });
    expect(screen.getByRole("radio", { name: "Alle" })).toBeTruthy();
    fireEvent.press(screen.getByText("Filtre"));
    expect(screen.getAllByText("Alle")).toHaveLength(1);
  });

  it("«Nullstill søk» clears the search, the type and Kun gratis", () => {
    render(<MarketplaceScreen />, { wrapper });
    fireEvent.press(screen.getByText("Filtre"));
    fireEvent.press(screen.getByText("Kun gratis / eksponering"));
    fireEvent.changeText(
      screen.getByLabelText("Søk i Marketplace"),
      "finnes ikke noe sted",
    );
    expect(screen.getByText("Ingen listings matcher søket")).toBeTruthy();
    fireEvent.press(screen.getByText("Nullstill søk"));
    expect(screen.queryByText("Ingen listings matcher søket")).toBeNull();
    expect(screen.queryByText("Filtre (1)")).toBeNull();
  });

  it("one result is «Vis 1 resultat»", () => {
    render(<MarketplaceScreen />, { wrapper });
    fireEvent.changeText(
      screen.getByLabelText("Søk i Marketplace"),
      listings[0]!.title,
    );
    fireEvent.press(screen.getByText("Filtre"));
    expect(screen.getByText("Vis 1 resultat")).toBeTruthy();
  });
});

describe("Mine listings", () => {
  it("an empty tab has a «Ny listing» button", () => {
    render(<MyListingsScreen />, { wrapper });
    fireEvent.press(screen.getByText("Utkast (0)"));
    expect(screen.getByText("Ingen utkast")).toBeTruthy();
    fireEvent.press(screen.getByText("Ny listing"));
    expect(mockPush).toHaveBeenLastCalledWith("/my-listings/new");
  });
});
