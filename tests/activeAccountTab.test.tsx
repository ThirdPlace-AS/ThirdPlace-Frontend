// Business review 2026-12-25. B-08: while a business account is active the
// Profil tab shows the business's picture and renders its Arbeidsflate; back
// on the personal account, your photo and your profile return. B-46: the
// owner of a place sees its page without Lagre and «Skriv en anmeldelse»,
// with a way to its Arbeidsflate; a visitor keeps both.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Image } from "expo-image";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ProfileTab from "../app/(tabs)/profile";
import {
  closeAccountSheet,
  openAccountSheet,
} from "@/components/AccountSwitcher";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { PlacePage } from "@/components/place/PlacePage";
import { ProfileTabIcon } from "@/components/ProfileTabIcon";
import { PageTopBar } from "@/features/entity/PageTopBar";
import { businesses, placeById } from "@/fixtures";
import { coverForPlace, libThumb, smallImage } from "@/fixtures/images";
import {
  getActiveBusinessId,
  resetActiveAccount,
  switchToBusiness,
} from "@/lib/activeAccount";

jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    navigate: jest.fn(),
    canGoBack: () => true,
    canDismiss: () => false,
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

afterEach(() => {
  act(() => {
    closeAccountSheet();
    resetActiveAccount();
  });
  jest.useRealTimers();
});

// The demo person runs b1–b4; b1 is Oslo Kaffebar AS at p1.
const biz = businesses[0]!;
const bizPhoto = smallImage(libThumb(coverForPlace(placeById(biz.placeId)!)));
const hasImage = (source: unknown) =>
  screen.UNSAFE_root.findAll(
    (n) => n.type === Image && n.props.source === source,
  ).length > 0;

describe("Profil tab follows the active account (B-08)", () => {
  it("the tab icon shows the business's picture while it is active", () => {
    render(<ProfileTabIcon color="#222222" focused />, { wrapper });
    expect(hasImage(bizPhoto)).toBe(false);
    act(() => switchToBusiness(biz.id));
    expect(hasImage(bizPhoto)).toBe(true);
    act(() => resetActiveAccount());
    expect(hasImage(bizPhoto)).toBe(false);
  });

  it("a guest keeps the person glyph", () => {
    const result: { current?: ReturnType<typeof useGuestMode> } = {};
    function Probe() {
      result.current = useGuestMode();
      return null;
    }
    render(
      <>
        <Probe />
        <ProfileTabIcon color="#222222" focused />
      </>,
      { wrapper },
    );
    act(() => {
      switchToBusiness(biz.id);
      result.current!.setGuest(true);
    });
    try {
      expect(hasImage(bizPhoto)).toBe(false);
    } finally {
      act(() => result.current!.setGuest(false));
    }
  });

  it("the tab renders Arbeidsflate while the business is active, the profile after", () => {
    jest.useFakeTimers();
    render(<ProfileTab />, { wrapper });
    expect(screen.queryByText("Kalender")).toBeNull();
    act(() => switchToBusiness(biz.id));
    expect(screen.getByText("Kalender")).toBeTruthy();
    expect(screen.getByRole("header", { name: biz.name })).toBeTruthy();
    // The tab's long hold still opens «Bytt konto» over the hub.
    act(() => openAccountSheet());
    expect(screen.getByText("Bytt konto")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: /, Utforsker$/ }));
    act(() => jest.advanceTimersByTime(300));
    expect(getActiveBusinessId()).toBeNull();
    expect(screen.queryByText("Kalender")).toBeNull();
  });
});

describe("Owner view of their own place (B-46)", () => {
  it("the owner gets Arbeidsflate and no «Skriv en anmeldelse»", () => {
    const onNavigate = jest.fn();
    render(<PlacePage place={placeById("p1")!} onNavigate={onNavigate} />, {
      wrapper,
    });
    expect(screen.queryByText("Skriv en anmeldelse")).toBeNull();
    expect(screen.getByText("Dette er din bedrift")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "Arbeidsflate" }));
    expect(getActiveBusinessId()).toBe(biz.id);
    expect(onNavigate).toHaveBeenLastCalledWith("/workspace");
  });

  it("a visitor keeps «Skriv en anmeldelse» and sees no owner card", () => {
    render(<PlacePage place={placeById("p6")!} onNavigate={jest.fn()} />, {
      wrapper,
    });
    expect(screen.getByText("Skriv en anmeldelse")).toBeTruthy();
    expect(screen.queryByText("Dette er din bedrift")).toBeNull();
  });

  it("the page top bar leaves Lagre out on the owner's place only", () => {
    const { rerender } = render(
      <PageTopBar caption="Kafé" shareMessage="" savedKey="place:p1" />,
      { wrapper },
    );
    expect(screen.queryByRole("button", { name: "Lagre" })).toBeNull();
    expect(screen.getByRole("button", { name: "Del" })).toBeTruthy();
    rerender(<PageTopBar caption="Kafé" shareMessage="" savedKey="place:p6" />);
    expect(screen.getByRole("button", { name: "Lagre" })).toBeTruthy();
  });
});
