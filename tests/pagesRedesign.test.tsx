// Mine planer, Lagret, Innstillinger and Rediger profil after the profile
// redesign (user 2026-12-18, 0862–0865): plan cards with button actions and
// the list/month switch as one icon, saved things as photo tiles, an account
// card on top of Innstillinger, the cover and photo edited in place.
import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import PlansScreen from "@/features/saved/PlansScreen";
import SavedScreen from "@/features/saved/SavedScreen";
import EditProfileScreen from "@/features/profile/EditProfileScreen";
import SettingsScreen from "@/features/settings/SettingsScreen";
import { useMapSaved } from "@/components/map/hooks/useMapSaved";
import { experienceById, profile } from "@/fixtures";
import { getMyProfile } from "@/lib/myProfile";
import { renderHook, act } from "@testing-library/react-native";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: jest.fn(),
    navigate: jest.fn(),
    replace: jest.fn(),
    canGoBack: () => true,
  },
  useFocusEffect: () => {},
  useLocalSearchParams: () => ({}),
  useNavigation: () => ({ addListener: () => () => {}, dispatch: jest.fn() }),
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

// Saturday 7 November 2026, 12:00 (as planCountdown.test).
const NOW = new Date(2026, 10, 7, 12, 0);

describe("Mine planer", () => {
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  it("upcoming plans keep Til samtalen / Kalender / Få hjelp in their ⋯ menu", () => {
    render(<PlansScreen />, { wrapper });
    const upcoming = profile.plans.filter((p) => p.state === "upcoming");
    // One main tap per card, no row of buttons (walk 4 2026-12-25 #35).
    expect(screen.queryByRole("button", { name: "Få hjelp" })).toBeNull();
    for (const p of upcoming) {
      const exp = experienceById(p.experienceId)!;
      fireEvent.press(
        screen.getByRole("button", { name: `Flere valg for ${exp.title}` }),
      );
      expect(screen.getByText("Legg til i kalender")).toBeTruthy();
      expect(screen.getByText("Få hjelp")).toBeTruthy();
      fireEvent.press(screen.getByText("Få hjelp"));
      act(() => {
        jest.runOnlyPendingTimers();
      });
      expect(mockPush).toHaveBeenLastCalledWith({
        pathname: "/settings/support",
        params: { about: exp.id },
      });
    }
  });

  it("switches list and month with one icon beside the title", () => {
    render(<PlansScreen />, { wrapper });
    fireEvent.press(screen.getByRole("button", { name: "Vis som kalender" }));
    expect(screen.getByRole("button", { name: "Vis som liste" })).toBeTruthy();
    // The calendar: a week strip, a day's heading with ‹ ›, the tabs kept.
    // Nothing is planned today, so it opens on the next day with a plan
    // (walk 4 2026-12-25 #36).
    expect(screen.getAllByRole("tab")).toHaveLength(7);
    expect(screen.getByRole("header", { name: /^I morgen, / })).toBeTruthy();
    expect(screen.queryByText("Ingen planer denne dagen.")).toBeNull();
    expect(screen.getByRole("radio", { name: "Kommende" })).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "Vis som liste" }));
    expect(
      screen.getByRole("button", { name: "Vis som kalender" }),
    ).toBeTruthy();
  });
});

describe("Lagret", () => {
  it("shows a saved thing as a tile that opens its page and unsaves", () => {
    const { result } = renderHook(() => useMapSaved());
    const wasSaved = result.current.isSaved("place:p1");
    if (!wasSaved) act(() => result.current.toggle("place:p1"));
    render(<SavedScreen />, { wrapper });
    const tile = screen.getAllByRole("link")[0]!;
    fireEvent.press(tile);
    expect(mockPush).toHaveBeenCalled();
    expect(
      screen.getAllByRole("button", { name: /^Fjern .* fra lagret$/ }).length,
    ).toBeGreaterThan(0);
    if (!wasSaved) act(() => result.current.toggle("place:p1"));
  });
});

describe("Innstillinger", () => {
  it("opens Kontoinformasjon from the account card on top", () => {
    render(<SettingsScreen />, { wrapper });
    const me = getMyProfile();
    fireEvent.press(screen.getByText(me.name));
    expect(mockPush).toHaveBeenCalledWith("/settings/account");
  });
});

describe("Rediger profil", () => {
  it("edits the cover and the photo where they show", () => {
    render(<EditProfileScreen />, { wrapper });
    fireEvent.press(screen.getByRole("button", { name: /bakgrunnsbilde$/ }));
    expect(screen.getByText("Bakgrunnsbilde")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /^(Bytt|Legg til) bilde$/ }),
    ).toBeTruthy();
  });
});
