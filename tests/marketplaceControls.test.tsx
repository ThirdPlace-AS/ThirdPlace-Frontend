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

describe("Ny annonse", () => {
  it("publishes without another listing's photos", () => {
    render(<ListingEditorScreen />, { wrapper });
    fireEvent.changeText(titleField(), "Uten bilder");
    fireEvent.press(screen.getByText("Publiser annonse"));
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
      // B-42: a dashed add tile (labelled), no longer a text button.
      fireEvent.press(screen.getByLabelText("Legg til bilder fra telefonen"));
    });
    expect(screen.getByText("Hovedbilde")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Gjør bilde 2 til hovedbilde"));
    fireEvent.press(screen.getByText("Publiser annonse"));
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
    fireEvent.press(screen.getByText("Publiser annonse"));
    editor.unmount();
    expect(isListingDraft(l.id)).toBe(false);
    render(<MarketplaceScreen />, { wrapper });
    expect(screen.getByText("Et utkast")).toBeTruthy();
  });

  // Business review 2026-12-25 (B-40): «Lagre utkast» is the header's text
  // action and waits only for a title, not for the 3 characters publishing
  // needs.
  it("«Lagre utkast» takes a draft once it has a title", () => {
    render(<ListingEditorScreen />, { wrapper });
    const draft = () => screen.getByRole("button", { name: "Lagre utkast" });
    expect(draft().props.accessibilityState?.disabled).toBe(true);
    fireEvent.changeText(titleField(), "Ka");
    expect(draft().props.accessibilityState?.disabled).toBeFalsy();
    fireEvent.press(draft());
    expect(isListingDraft(created("Ka").id)).toBe(true);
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

describe("Markedsplass", () => {
  // Business review 2026-12-25 (B-29): Filtre held only «Kun gratis», so it
  // is a «Gratis» chip after the type row; the sheet (and its «Vis N
  // resultater») is gone.
  it("Type is one radio row, shown once; Gratis is a checkbox apart", () => {
    render(<MarketplaceScreen />, { wrapper });
    expect(screen.getByRole("radio", { name: "Alle" })).toBeTruthy();
    expect(screen.getAllByText("Alle")).toHaveLength(1);
    expect(screen.queryByText("Filtre")).toBeNull();
    expect(screen.queryByRole("radio", { name: "Gratis" })).toBeNull();
    expect(screen.getByRole("checkbox", { name: "Gratis" })).toBeTruthy();
  });

  it("Gratis keeps only listings whose terms say gratis", () => {
    render(<MarketplaceScreen />, { wrapper });
    const notFree = listings.find(
      (l) => l.terms && !l.terms.toLowerCase().includes("gratis"),
    )!;
    const free = listings.find((l) =>
      l.terms.toLowerCase().includes("gratis"),
    )!;
    expect(screen.getByText(notFree.title)).toBeTruthy();
    fireEvent.press(screen.getByRole("checkbox", { name: "Gratis" }));
    expect(
      screen.getByRole("checkbox", { name: "Gratis" }).props.accessibilityState
        ?.checked,
    ).toBe(true);
    expect(screen.queryByText(notFree.title)).toBeNull();
    expect(screen.getByText(free.title)).toBeTruthy();
  });

  it("«Nullstill søk» clears the search, the type and Gratis", () => {
    render(<MarketplaceScreen />, { wrapper });
    fireEvent.press(screen.getByRole("checkbox", { name: "Gratis" }));
    fireEvent.changeText(
      screen.getByLabelText("Søk i Markedsplass"),
      "finnes ikke noe sted",
    );
    expect(screen.getByText("Ingen annonser matcher søket")).toBeTruthy();
    fireEvent.press(screen.getByText("Nullstill søk"));
    expect(screen.queryByText("Ingen annonser matcher søket")).toBeNull();
    expect(
      screen.getByRole("checkbox", { name: "Gratis" }).props.accessibilityState
        ?.checked,
    ).toBe(false);
  });

  // B-28: Mine listings and Analyse are header icons.
  it("the header opens Mine listings and Analyse", () => {
    render(<MarketplaceScreen />, { wrapper });
    fireEvent.press(screen.getByLabelText("Mine annonser"));
    expect(mockPush).toHaveBeenLastCalledWith("/my-listings");
    fireEvent.press(screen.getByLabelText("Analyse"));
    expect(mockPush).toHaveBeenLastCalledWith("/marketplace/analytics");
  });
});

describe("Mine annonser", () => {
  it("an empty tab has a «Ny listing» button", () => {
    render(<MyListingsScreen />, { wrapper });
    // B-37: an empty tab shows no «(0)».
    expect(screen.queryByText("Utkast (0)")).toBeNull();
    fireEvent.press(screen.getByText("Utkast"));
    expect(screen.getByText("Ingen utkast")).toBeTruthy();
    fireEvent.press(screen.getByText("Ny annonse"));
    expect(mockPush).toHaveBeenLastCalledWith("/my-listings/new");
  });
});
