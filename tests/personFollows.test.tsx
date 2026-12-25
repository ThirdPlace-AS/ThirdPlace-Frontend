// People see each other's Følgere / Følger / Venner (user 2026-12-18, 0870):
// the MOCK graph, the counts beside every photo (you included when you
// follow them or they follow you), the person's list page, gender and
// nationality as icons only, and Profil's one menu button.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { Linking } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ProfileScreen from "@/features/profile/ProfileScreen";
import { experiencesHostedBy, people } from "@/fixtures";
import { interestForLabel } from "@/fixtures/catalog/interests";
import PersonFollowsScreen from "@/features/people/PersonFollowsScreen";
import {
  MAX_SHOWN,
  PersonProfileBody,
} from "@/features/people/PersonProfileBody";
import PersonScreen from "@/features/people/PersonScreen";
import SettingsScreen from "@/features/settings/SettingsScreen";
import { cleanHandle, socialEntries } from "@/lib/socialLinks";
import { graphFollowers, graphFollowing } from "@/lib/followGraph";
import { COUNTRY_CODES } from "@/lib/countryCodes.generated";
import { flagOf } from "@/lib/profileVitals";
import { personFollows, resetFollowing, toggleFollow } from "@/lib/following";

const mockPush = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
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
  act(() => resetFollowing());
  mockPush.mockClear();
  jest.useRealTimers();
});

const ids = (list: { id: string }[]) => list.map((p) => p.id);

describe("follow graph (MOCK)", () => {
  it("keeps the hand-written follows both ways", () => {
    expect(ids(graphFollowing("u8"))).toContain("u1");
    expect(ids(graphFollowers("u1"))).toContain("u8");
  });

  it("has everyone follow the hosts of their interests", () => {
    const host = people.find((p) => experiencesHostedBy(p.id).length > 0)!;
    const interest = experiencesHostedBy(host.id)[0]!.interestId;
    const fan = people.find(
      (p) =>
        p.id !== host.id &&
        p.interests.some((l) => interestForLabel(l)?.id === interest),
    );
    if (fan) expect(ids(graphFollowers(host.id))).toContain(fan.id);
  });

  it("never has anyone follow themselves", () => {
    for (const p of people)
      expect(ids(graphFollowing(p.id))).not.toContain(p.id);
  });
});

describe("someone's counts", () => {
  it("count you among their followers once you follow them", () => {
    // u8 is someone the viewer does not follow yet (fixture lists).
    expect(personFollows("u8", new Set()).youFollow).toBe(false);
    mockParams = { id: "u8" };
    render(<PersonScreen />, { wrapper });
    const n = graphFollowers("u8").length;
    expect(screen.getByLabelText(`${n} følgere`)).toBeTruthy();
    act(() => toggleFollow("u8"));
    expect(screen.getByLabelText(`${n + 1} følgere`)).toBeTruthy();
  });
});

describe("person page", () => {
  it("has the handle on top, gender and nationality as icons only", () => {
    const maria = people.find((p) => p.id === "u1")!;
    mockParams = { id: "u1" };
    render(<PersonScreen />, { wrapper });
    expect(screen.getByText(maria.handle)).toBeTruthy();
    expect(screen.getByLabelText("Kjønn: Kvinne")).toBeTruthy();
    expect(screen.getByLabelText("Nasjonalitet: Norge")).toBeTruthy();
    expect(screen.queryByText("Kvinne")).toBeNull();
    expect(screen.queryByText("Norge")).toBeNull();
    // The area keeps its words.
    expect(screen.getByText(maria.area)).toBeTruthy();
  });

  it("opens their lists from the counts", () => {
    mockParams = { id: "u1" };
    render(<PersonScreen />, { wrapper });
    fireEvent.press(screen.getByLabelText(/^Maria følger/));
    expect(mockPush).toHaveBeenLastCalledWith(
      "/people/u1/follows?tab=following",
    );
    fireEvent.press(screen.getByLabelText(/venner$/));
    expect(mockPush).toHaveBeenLastCalledWith("/people/u1/follows?tab=friends");
  });
});

describe("their list page", () => {
  it("lists their followers with you in it, matching the count", () => {
    act(() => toggleFollow("u8"));
    mockParams = { id: "u8", tab: "followers" };
    render(<PersonFollowsScreen />, { wrapper });
    const n = graphFollowers("u8").length + 1;
    expect(screen.getByRole("tab", { name: `Følgere (${n})` })).toBeTruthy();
    expect(screen.getByText("Deg")).toBeTruthy();
    for (const p of graphFollowers("u8"))
      expect(screen.getByText(p.name)).toBeTruthy();
  });

  it("switches to Følger", () => {
    mockParams = { id: "u1" };
    render(<PersonFollowsScreen />, { wrapper });
    fireEvent.press(screen.getByRole("tab", { name: /^Følger \(/ }));
    for (const p of graphFollowing("u1"))
      expect(screen.getByText(p.name)).toBeTruthy();
  });
});

describe("Profil's top button", () => {
  // User 2026-12-18 (0870): Rediger profil, Mine planer and Lagret moved
  // into Innstillinger; Profil keeps one menu button that opens it.
  it("is one menu button to Innstillinger, which holds the three pages", () => {
    const profil = render(<ProfileScreen />, { wrapper });
    for (const gone of ["Rediger profil", "Mine planer", "Lagret"])
      expect(profil.queryByLabelText(gone)).toBeNull();
    fireEvent.press(profil.getByLabelText("Innstillinger"));
    expect(mockPush).toHaveBeenLastCalledWith("/settings");
    profil.unmount();

    render(<SettingsScreen />, { wrapper });
    fireEvent.press(screen.getByText("Rediger profil"));
    expect(mockPush).toHaveBeenLastCalledWith("/profile/edit");
    fireEvent.press(screen.getByText("Mine planer"));
    expect(mockPush).toHaveBeenLastCalledWith("/plans");
    fireEvent.press(screen.getByText("Lagret"));
    expect(mockPush).toHaveBeenLastCalledWith("/saved");
  });
});

describe("other profiles' links", () => {
  it("show as pills that open the profile", () => {
    const open = jest
      .spyOn(Linking, "openURL")
      .mockResolvedValue(undefined as never);
    mockParams = { id: "u1" };
    render(<PersonScreen />, { wrapper });
    fireEvent.press(screen.getByLabelText("Instagram: @maria.movik.tp"));
    expect(open).toHaveBeenCalledWith(
      "https://www.instagram.com/maria.movik.tp",
    );
    expect(screen.getByLabelText("TikTok: @maria.movik.tp")).toBeTruthy();
    open.mockRestore();
  });

  it("clean a typed username or a pasted link", () => {
    expect(cleanHandle(" @ola.n ")).toBe("ola.n");
    expect(cleanHandle("https://www.instagram.com/ola.n/?hl=nb")).toBe("ola.n");
    expect(cleanHandle("https://www.tiktok.com/@ola.n")).toBe("ola.n");
    expect(cleanHandle("https://x.com")).toBe("");
    expect(socialEntries({ x: "  ", youtube: "ola" })).toEqual([
      expect.objectContaining({ key: "youtube", handle: "ola" }),
    ]);
  });
});

// Named chips (user 2026-12-25, walk 4 item 26), over the pins-only row.
describe("interests on a profile", () => {
  it("show as named chips, the shared ones first and read as «felles»", () => {
    mockParams = { id: "u1" };
    render(<PersonScreen />, { wrapper });
    const list = people.find((p) => p.id === "u1")?.interests ?? [];
    expect(list.length).toBe(3);
    const row = screen.getByTestId("profile-interests");
    for (const i of list) {
      expect(
        within(row).getByText(i, { includeHiddenElements: true }),
      ).toBeTruthy();
    }
    // A few interests: all show, no «+N».
    expect(screen.queryByTestId("profile-interest-more")).toBeNull();
    const first = screen.getByTestId("profile-interest-0");
    const labels = list.map((_, k) =>
      String(
        screen.getByTestId(`profile-interest-${k}`).props.accessibilityLabel,
      ),
    );
    // Shared ones lead.
    const sharedAt = labels.map((l) => l.endsWith(", felles"));
    expect(sharedAt).toEqual(
      [...sharedAt].sort((a, b) => Number(b) - Number(a)),
    );
    expect(first.props.accessible).toBe(true);
  });

  it(`show ${MAX_SHOWN}, then «+N» for the rest, which shows them all`, () => {
    const many = Array.from({ length: MAX_SHOWN + 3 }, (_, k) => `Ting ${k}`);
    render(
      <PersonProfileBody name="Test" bio="" interests={many} hosted={[]} />,
      { wrapper },
    );
    const row = screen.getByTestId("profile-interests");
    expect(within(row).queryByLabelText(`Ting ${MAX_SHOWN}`)).toBeNull();
    const more = screen.getByTestId("profile-interest-more");
    expect(more.props.accessibilityLabel).toBe("3 interesser til");
    fireEvent.press(more);
    expect(screen.queryByTestId("profile-interest-more")).toBeNull();
    expect(within(row).getByLabelText(`Ting ${MAX_SHOWN + 2}`)).toBeTruthy();
  });
});

describe("nationality flags", () => {
  it("match the country (no retired codes such as East Germany's DD)", () => {
    expect(flagOf("Tyskland")).toBe("🇩🇪");
    expect(flagOf("Serbia")).toBe("🇷🇸");
    expect(flagOf("Vietnam")).toBe("🇻🇳");
    expect(flagOf("Jemen")).toBe("🇾🇪");
    expect(flagOf("Norge")).toBe("🇳🇴");
    const retired = ["AN", "BU", "CS", "DD", "DY", "FX", "HV", "NH", "RH"];
    retired.push("SU", "TP", "UK", "VD", "YD", "YU", "ZR");
    for (const code of Object.values(COUNTRY_CODES))
      expect(retired).not.toContain(code);
  });
});
