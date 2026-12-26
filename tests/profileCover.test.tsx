// The profile's cover photo (user 2026-12-18, 0861/0862): picked in Rediger
// profil, a plain band until then, the same on Profil, /people/me and the
// Forhåndsvis; a person with a cover shows it on their page, Følg and
// Melding sit under the bio, and every page has its counts (0870).
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ProfileScreen from "@/features/profile/ProfileScreen";
import { people } from "@/fixtures";
import PersonScreen from "@/features/people/PersonScreen";
import { FollowButton } from "@/components/ui";
import { COVER_BAR_H } from "@/features/people/CoverTopBar";
import { COVER_HEIGHT } from "@/features/people/ProfileCover";
import EditProfileScreen from "@/features/profile/EditProfileScreen";
import { getMyProfile, resetMyProfile, updateMyProfile } from "@/lib/myProfile";

const mockPush = jest.fn();
let mockId = "";
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: jest.fn(),
    replace: jest.fn(),
    navigate: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => ({ id: mockId }),
  useFocusEffect: () => {},
}));
jest.mock("@/lib/photoPicker", () => ({
  pickGalleryPhoto: () =>
    Promise.resolve({ status: "picked", uri: "file:///cover.jpg" }),
  pickProfilePhoto: () => Promise.resolve({ status: "cancelled" }),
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
  act(() => resetMyProfile());
  mockPush.mockClear();
  jest.useRealTimers();
});

describe("profile cover", () => {
  it("is a plain band until one is picked, on Profil and /people/me", () => {
    expect(getMyProfile().cover).toBeNull();
    const tab = render(<ProfileScreen />, { wrapper });
    expect(tab.getByTestId("profile-cover-band")).toBeTruthy();
    expect(tab.queryByTestId("profile-cover-photo")).toBeNull();
    tab.unmount();
    mockId = "me";
    const page = render(<PersonScreen />, { wrapper });
    expect(page.getByTestId("profile-cover-band")).toBeTruthy();
  });

  it("is picked in Rediger profil, previewed, saved and removed", async () => {
    jest.useFakeTimers();
    render(<EditProfileScreen />, { wrapper });
    expect(screen.getByTestId("profile-cover-band")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Legg til bakgrunnsbilde"));
    fireEvent.press(screen.getByText("Velg bilde"));
    await act(async () => {
      await Promise.resolve();
    });
    act(() => jest.advanceTimersByTime(300));
    expect(screen.getAllByTestId("profile-cover-photo").length).toBe(1);
    // Nothing saved yet; Forhåndsvis shows the draft's cover.
    expect(getMyProfile().cover).toBeNull();
    fireEvent.press(screen.getByLabelText("Forhåndsvis"));
    expect(screen.getAllByTestId("profile-cover-photo").length).toBe(2);
    fireEvent.press(screen.getByText("Lagre"));
    expect(getMyProfile().cover).toEqual({ uri: "file:///cover.jpg" });
  });

  it("shows the saved cover on Profil and /people/me, and clears", () => {
    jest.useFakeTimers();
    act(() => updateMyProfile({ cover: { uri: "file:///cover.jpg" } }));
    const tab = render(<ProfileScreen />, { wrapper });
    expect(tab.getByTestId("profile-cover-photo")).toBeTruthy();
    tab.unmount();
    mockId = "me";
    const page = render(<PersonScreen />, { wrapper });
    expect(page.getByTestId("profile-cover-photo")).toBeTruthy();
    page.unmount();

    render(<EditProfileScreen />, { wrapper });
    fireEvent.press(screen.getByLabelText("Bytt bakgrunnsbilde"));
    fireEvent.press(screen.getByText("Fjern bildet"));
    act(() => jest.advanceTimersByTime(300));
    expect(screen.getByTestId("profile-cover-band")).toBeTruthy();
    fireEvent.press(screen.getByText("Lagre"));
    expect(getMyProfile().cover).toBeNull();
  });
});

describe("someone else's page", () => {
  it("shows their cover, Følg and Melding, and their counts", () => {
    const withCover = people.find((p) => p.cover)!;
    mockId = withCover.id;
    const page = render(<PersonScreen />, { wrapper });
    expect(page.getByTestId("profile-cover-photo")).toBeTruthy();
    expect(page.getByText("Melding")).toBeTruthy();
    fireEvent.press(page.getByLabelText(/følgere$/));
    expect(mockPush).toHaveBeenLastCalledWith(
      `/people/${withCover.id}/follows?tab=followers`,
    );
    page.unmount();

    const without = people.find((p) => !p.cover)!;
    mockId = without.id;
    render(<PersonScreen />, { wrapper });
    expect(screen.getByTestId("profile-cover-band")).toBeTruthy();
  });

  it("your Profil has its counts inline, each opening its list", () => {
    render(<ProfileScreen />, { wrapper });
    fireEvent.press(screen.getByLabelText(/følgere$/));
    expect(mockPush).toHaveBeenLastCalledWith("/profile/followers");
    fireEvent.press(screen.getByLabelText(/^Du følger/));
    expect(mockPush).toHaveBeenLastCalledWith(
      "/profile/followers?tab=following",
    );
    fireEvent.press(screen.getByLabelText(/venner$/));
    expect(mockPush).toHaveBeenLastCalledWith("/profile/friends");
  });
});

// The name under the row is hidden from screen readers (the pin says it).
const HIDDEN = { includeHiddenElements: true };

describe("design review fixes (0885)", () => {
  it("draws the band as tall as a photo cover (0887), and your own opens Rediger profil", () => {
    const tab = render(<ProfileScreen />, { wrapper });
    // Profil's cover runs up behind the status bar (24 in these metrics)
    // and a person page's bar row, so both are the same height (0887).
    const ownHeight = tab.getByTestId("profile-cover-band").props.style.height;
    expect(ownHeight).toBe(COVER_HEIGHT + 24 + COVER_BAR_H);
    fireEvent.press(
      tab.getByRole("button", { name: "Legg til bakgrunnsbilde" }),
    );
    expect(mockPush).toHaveBeenLastCalledWith("/profile/edit");
    tab.unmount();
    // Nobody else's band is a button, not even your own page as others see it.
    mockId = "me";
    const page = render(<PersonScreen />, { wrapper });
    expect(page.queryByTestId("profile-cover-add")).toBeNull();
    page.unmount();
    // Someone else's page: its cover (photo or band) is as tall as yours.
    mockId = "u1";
    const other = render(<PersonScreen />, { wrapper });
    const cover =
      other.queryByTestId("profile-cover-photo") ??
      other.getByTestId("profile-cover-band");
    expect(cover.props.style.height).toBe(ownHeight);
  });

  it("names an interest pin for a moment when it is tapped", () => {
    jest.useFakeTimers();
    const label = getMyProfile().interests[0];
    if (!label) throw new Error("the fixture account has no interests");
    render(<ProfileScreen />, { wrapper });
    expect(screen.queryByTestId("profile-interest-name", HIDDEN)).toBeNull();
    // Høydepunkter can share a name with an interest: look in the row.
    const row = screen.getByTestId("profile-interests");
    fireEvent.press(within(row).getByRole("button", { name: label }));
    expect(
      screen.getByTestId("profile-interest-name", HIDDEN),
    ).toHaveTextContent(label);
    act(() => jest.advanceTimersByTime(3000));
    expect(screen.queryByTestId("profile-interest-name", HIDDEN)).toBeNull();
  });

  it("tops the 40 pt Følg up to a 44 pt target", () => {
    render(<FollowButton size="md" following={false} onPress={() => {}} />);
    expect(screen.getByRole("button", { name: "Følg" }).props.hitSlop).toEqual({
      top: 2,
      bottom: 2,
    });
  });
});

describe("smaller socials and interests (0887)", () => {
  it("draws the network logos at 28 px, still a 48 px target", () => {
    render(<ProfileScreen />, { wrapper });
    const logos = screen.getAllByLabelText(
      /^(Instagram|TikTok|X|LinkedIn|Facebook|Snapchat): @/,
    );
    expect(logos.length).toBeGreaterThan(0);
    for (const b of logos) expect(b.props.hitSlop).toBe(10);
  });

  it("draws an interest pin smaller, with its tap margin up to 44 px", () => {
    const label = getMyProfile().interests[0];
    if (!label) throw new Error("the fixture account has no interests");
    render(<ProfileScreen />, { wrapper });
    const row = screen.getByTestId("profile-interests");
    expect(within(row).getByRole("button", { name: label }).props.hitSlop).toBe(
      7,
    );
  });
});

describe("the nationality flag (0889)", () => {
  it("sits on the photo's bottom left, not again under the name", () => {
    mockId = "u1";
    render(<PersonScreen />, { wrapper });
    const flag = screen.getByTestId("profile-flag");
    expect(flag.props.accessibilityLabel).toMatch(/^Nasjonalitet: /);
    expect(
      screen.getAllByLabelText(flag.props.accessibilityLabel),
    ).toHaveLength(1);
  });
});
