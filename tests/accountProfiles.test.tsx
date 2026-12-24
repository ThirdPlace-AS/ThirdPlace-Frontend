// Account profiles (2026-12-19: «Businesses, organization and community's
// should also have their profiles», the user's pick «A new kind of
// account» for communities): a community (Fellesskap) is a story owner with
// its own page; the community you run posts as it; a group links to the
// communities it is part of; a business's or an organisation's place page
// opens with the account header (a city space keeps its title block); the
// enterprise page uses the same header.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { GroupContent } from "@/components/map/content/GroupContent";
import { PlacePage } from "@/components/place/PlacePage";
import CommunityScreen from "@/features/community/CommunityScreen";
import EnterpriseScreen from "@/features/enterprise/EnterpriseScreen";
import {
  communities,
  communitiesForGroup,
  groupById,
  placeById,
} from "@/fixtures";
import { accountLogo } from "@/fixtures/images";
import { resetCreated } from "@/fixtures/created";
import { markNewAccount, resetNewAccount } from "@/lib/newAccount";
import { canPostAs, useStoryAccounts } from "@/lib/storyAccounts";
import {
  communityOwner,
  getStoriesState,
  liveStoriesOf,
  placeOwner,
  resetStories,
  storyOwner,
} from "@/lib/stories";

const mockPush = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    navigate: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    dismissTo: jest.fn(),
    canGoBack: () => true,
    canDismiss: () => false,
  },
  useLocalSearchParams: () => mockParams,
  useIsFocused: () => true,
  useFocusEffect: () => {},
  useNavigation: () => ({ dispatch: jest.fn(), addListener: () => () => {} }),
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
  mockParams = {};
  act(() => {
    resetStories();
    resetCreated();
    resetNewAccount();
  });
});

describe("communities (Fellesskap)", () => {
  it("each names groups and places that exist", () => {
    expect(communities.length).toBeGreaterThan(0);
    for (const c of communities) {
      for (const g of c.groupIds) expect(groupById(g)).toBeDefined();
      for (const p of c.placeIds) expect(placeById(p)).toBeDefined();
      expect(accountLogo(c.id)).toBeDefined();
    }
  });

  it("a community is a story owner with its own page and logo", () => {
    const info = storyOwner(communityOwner("cm1"))!;
    expect(info.kind).toBe("community");
    expect(info.name).toBe("Grünerløkka Nabolag");
    expect(info.href).toBe("/community/cm1");
    expect(info.photo).toBe(accountLogo("cm1"));
    expect(liveStoriesOf(getStoriesState(), communityOwner("cm1")).length).toBe(
      1,
    );
    expect(storyOwner(communityOwner("nope"))).toBeUndefined();
  });

  it("the community you run posts as itself, as Fellesskap; a new account runs none", () => {
    expect(canPostAs(communityOwner("cm1"))).toBe(true);
    expect(canPostAs(communityOwner("cm2"))).toBe(false);
    const { result } = renderHook(() => useStoryAccounts());
    const mine = result.current.find(
      (a) => a.ownerId === communityOwner("cm1"),
    );
    expect(mine?.kind).toBe("Fellesskap");
    act(() => markNewAccount());
    expect(canPostAs(communityOwner("cm1"))).toBe(false);
  });

  it("its page: header, stories, groups and where they meet", () => {
    mockParams = { id: "cm1" };
    render(<CommunityScreen />, { wrapper });
    expect(
      screen.getAllByRole("header", { name: "Grünerløkka Nabolag" }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText("Fellesskap · 212 medlemmer")).toBeTruthy();
    expect(screen.getByText("Historier")).toBeTruthy();
    // Its story up: the logo plays it.
    fireEvent.press(
      screen.getByRole("button", {
        name: "Se nye historier fra Grünerløkka Nabolag",
      }),
    );
    expect(mockPush).toHaveBeenLastCalledWith(
      `/stories/${encodeURIComponent(communityOwner("cm1"))}`,
    );
    expect(screen.getByText("Grupper")).toBeTruthy();
    fireEvent.press(screen.getByText("Løkka Lesesirkel"));
    expect(mockPush).toHaveBeenLastCalledWith("/group/g2");
    expect(screen.getByText("Møtes på")).toBeTruthy();
    fireEvent.press(screen.getByText("Oslo Kaffebar"));
    expect(mockPush).toHaveBeenLastCalledWith("/place/p1");
  });

  it("an unknown id says so", () => {
    mockParams = { id: "nope" };
    render(<CommunityScreen />, { wrapper });
    expect(screen.getByText("Fant ikke fellesskapet")).toBeTruthy();
  });

  it("a group links to the communities it is part of", () => {
    const g1 = groupById("g1")!;
    const of = communitiesForGroup("g1");
    expect(of.map((c) => c.id)).toEqual(["cm1", "cm2"]);
    render(<GroupContent id={g1.id} />, { wrapper });
    fireEvent.press(screen.getByText("Del av Nye i Oslo"));
    expect(mockPush).toHaveBeenLastCalledWith("/community/cm2");
  });
});

describe("the account header on place pages", () => {
  it("a business's place page opens with its header", () => {
    const p1 = placeById("p1")!;
    render(<PlacePage place={p1} onNavigate={jest.fn()} />, { wrapper });
    expect(screen.getByTestId("account-header")).toBeTruthy();
    // The top bar says the category; the line says what kind it is.
    expect(screen.getByTestId("account-line").props.children).toBe("Bedrift");
    // Its story up (MOCK): the photo plays it.
    expect(
      liveStoriesOf(getStoriesState(), placeOwner("p1")).length,
    ).toBeGreaterThan(0);
    fireEvent.press(
      screen.getByRole("button", { name: `Se nye historier fra ${p1.name}` }),
    );
    expect(mockPush).toHaveBeenLastCalledWith(
      `/stories/${encodeURIComponent(placeOwner("p1"))}`,
    );
  });

  it("an organisation's too; a city space keeps its title block", () => {
    const org = placeById("p5")!;
    const { unmount } = render(
      <PlacePage place={org} onNavigate={jest.fn()} />,
      { wrapper },
    );
    // The top bar says «Organisasjon»; the line says its category.
    expect(screen.getByTestId("account-line").props.children).toBe(
      org.category,
    );
    unmount();
    render(
      <PlacePage place={placeById("p-klatring-r")!} onNavigate={jest.fn()} />,
      { wrapper },
    );
    expect(screen.queryByTestId("account-header")).toBeNull();
  });

  it("the enterprise page uses the same header", () => {
    mockParams = { id: "en1" };
    render(<EnterpriseScreen />, { wrapper });
    expect(screen.getByTestId("account-line").props.children).toBe(
      "Enterprise · 4 steder",
    );
  });
});
