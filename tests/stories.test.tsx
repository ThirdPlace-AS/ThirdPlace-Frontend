// Stories (user 2026-12-18): Instagram/Snapchat-style stories that show
// for 24 hours, kept longer when pinned to a highlight; rings on photos, a
// row on top of Chat, moments on place and experience pages, and the
// viewer and composer pages. Also the profile's vitals (gender and
// nationality pills with flags).
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import {
  ChatStoryRow,
  HighlightsRow,
  MomentsRow,
} from "@/components/stories/StoryRows";
import EnterpriseScreen from "@/features/enterprise/EnterpriseScreen";
import StoryComposerScreen from "@/features/stories/StoryComposerScreen";
import StoryViewerScreen from "@/features/stories/StoryViewerScreen";
import { StoryCircle } from "@/components/stories/StoryRing";
import { people } from "@/fixtures";
import { createGroup, resetCreated } from "@/fixtures/created";
import { accountLogo } from "@/fixtures/images";
import {
  joinGroup,
  leaveGroup,
  resetGroupMembership,
} from "@/lib/groupMembership";
import { markNewAccount, resetNewAccount } from "@/lib/newAccount";
import { canDeleteStory, canPostAs } from "@/lib/storyAccounts";
import { COUNTRY_CODES } from "@/lib/countryCodes.generated";
import { flagOf, profileVitals } from "@/lib/profileVitals";
import {
  deleteStory,
  enterpriseOwner,
  getStoriesState,
  groupOwner,
  highlightsOf,
  isLive,
  isPinned,
  liveStoriesAt,
  liveStoriesOf,
  markSeen,
  ME,
  pinToHighlight,
  placeOwner,
  postedAgo,
  postStory,
  resetStories,
  ringOf,
  startIndex,
  storiesForKey,
  storyOwner,
  storyRowPeople,
  timeLeft,
  unpinFromHighlights,
} from "@/lib/stories";
import { COUNTRIES } from "@/features/onboarding/data/countries";

const mockPush = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: jest.fn(),
    replace: jest.fn(),
    navigate: jest.fn(),
    dismissTo: jest.fn(),
    canGoBack: () => true,
    canDismiss: () => false,
    dismissAll: jest.fn(),
  },
  useLocalSearchParams: () => mockParams,
  useIsFocused: () => true,
  useFocusEffect: () => {},
  useNavigation: () => ({ dispatch: jest.fn(), addListener: () => () => {} }),
}));

jest.mock("@/lib/photoPicker", () => ({
  ...jest.requireActual<object>("@/lib/photoPicker"),
  canPlayVideo: () => false,
  pickStoryMedia: () =>
    Promise.resolve({ status: "picked", kind: "photo", uri: "file:///x.jpg" }),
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

const HOUR = 3_600_000;
const T0 = Date.UTC(2026, 11, 18, 12);

afterEach(() => {
  mockPush.mockClear();
  mockParams = {};
  act(() => resetStories());
  act(() => resetGroupMembership());
  act(() => resetCreated());
});

function makeGroup() {
  let id = "";
  act(() => {
    id = createGroup({
      name: "Tirsdagsløp",
      about: "Vi løper sammen.",
      interests: [],
      area: "Grünerløkka",
      photos: ["group-coffee"],
      access: "open",
    }).groupId;
  });
  return id;
}

describe("stories store", () => {
  it("a story shows for 24 hours", () => {
    expect(isLive({ postedAt: T0 }, T0 + 23 * HOUR)).toBe(true);
    expect(isLive({ postedAt: T0 }, T0 + 24 * HOUR)).toBe(false);
    expect(timeLeft(T0, T0 + 20 * HOUR)).toBe("Vises i 4 t til");
    expect(timeLeft(T0, T0 + 23.5 * HOUR)).toBe("Vises i 30 min til");
    expect(postedAgo(T0, T0 + 3 * HOUR)).toBe("3 t");
  });

  it("orders a person's live stories oldest first and drops expired ones", () => {
    act(() => resetStories(T0));
    const s = getStoriesState();
    const maria = liveStoriesOf(s, "u1", T0);
    expect(maria.length).toBe(2);
    expect(maria[0]!.postedAt).toBeLessThan(maria[1]!.postedAt);
    expect(liveStoriesOf(s, "u1", T0 + 30 * HOUR)).toEqual([]);
  });

  it("rings: new until every story is seen, none without a live one", () => {
    act(() => resetStories(T0));
    const maria = liveStoriesOf(getStoriesState(), "u1", T0);
    expect(ringOf(maria, getStoriesState().seen)).toBe("new");
    act(() => maria.forEach((m) => markSeen(m.id)));
    expect(ringOf(maria, getStoriesState().seen)).toBe("seen");
    expect(ringOf([], getStoriesState().seen)).toBe("none");
  });

  it("the Chat row lists people you follow with a story, unseen first", () => {
    act(() => resetStories(T0));
    const following = new Set(["u3", "u4", "u5", "u8"]);
    const first = storyRowPeople(getStoriesState(), following, T0);
    expect(first.map((r) => r.person.id)).toEqual(["u3", "u4", "u5"]);
    act(() =>
      liveStoriesOf(getStoriesState(), "u3", T0).forEach((s) => markSeen(s.id)),
    );
    const after = storyRowPeople(getStoriesState(), following, T0);
    expect(after.map((r) => r.person.id)).toEqual(["u4", "u5", "u3"]);
    expect(after.at(-1)!.ring).toBe("seen");
  });

  it("starts at the first story not seen yet", () => {
    act(() => resetStories(T0));
    const maria = liveStoriesOf(getStoriesState(), "u1", T0);
    act(() => markSeen(maria[0]!.id));
    expect(startIndex(maria, getStoriesState().seen, "u1")).toBe(1);
  });

  it("posting puts your story up, seen by you; deleting removes it everywhere", () => {
    let id = "";
    act(() => {
      id = postStory({
        media: { kind: "photo", source: { uri: "file:///x.jpg" } },
        text: "  Hei  ",
        tag: { kind: "place", id: "p1" },
      });
    });
    const s = getStoriesState();
    const mine = liveStoriesOf(s, ME);
    expect(mine.map((x) => x.id)).toContain(id);
    expect(mine.find((x) => x.id === id)!.text).toBe("Hei");
    expect(s.seen.has(id)).toBe(true);
    expect(
      liveStoriesAt(s, { kind: "place", id: "p1" }).map((x) => x.id),
    ).toContain(id);
    // The fixture account starts with two highlights of its own (MOCK).
    const titles = () =>
      highlightsOf(getStoriesState(), ME).map((h) => h.title);
    expect(titles()).toEqual(["Fotowalk", "Kaffe"]);
    act(() => pinToHighlight(id, { title: "Turer" }));
    expect(isPinned(getStoriesState(), id)).toBe(true);
    expect(titles()).toEqual(["Fotowalk", "Kaffe", "Turer"]);
    act(() => deleteStory(id));
    expect(liveStoriesOf(getStoriesState(), ME)).toEqual([]);
    // The emptied highlight goes too.
    expect(titles()).toEqual(["Fotowalk", "Kaffe"]);
  });

  it("a pinned story outlives its 24 hours in its highlight", () => {
    act(() => resetStories(T0));
    const h = highlightsOf(getStoriesState(), "u1");
    expect(h.map((x) => x.title)).toEqual(["Kaffe", "Sommer"]);
    const kaffe = storiesForKey(getStoriesState(), `highlight:${h[0]!.id}`, T0);
    expect(kaffe.length).toBe(2);
    expect(kaffe.every((x) => !isLive(x, T0))).toBe(true);
  });

  it("keys: a person, a place, an experience", () => {
    act(() => resetStories(T0));
    const s = getStoriesState();
    expect(storiesForKey(s, "u4", T0).length).toBe(2);
    // Maria's, Jonas's and the café's own story tagged there.
    expect(storiesForKey(s, "place:p1", T0).length).toBe(3);
    expect(storiesForKey(s, "experience:e1", T0).length).toBe(1);
  });

  it("businesses, organisations and groups post as themselves (2026-12-19)", () => {
    act(() => resetStories(T0));
    const s = getStoriesState();
    // A business (Oslo Kaffebar), an organisation (Akerselva Vandring, a
    // Forening) and a group, each with its own key.
    expect(storiesForKey(s, placeOwner("p1"), T0).length).toBe(2);
    expect(storiesForKey(s, placeOwner("p5"), T0).length).toBe(1);
    expect(storiesForKey(s, groupOwner("g1"), T0).length).toBe(1);
    expect(storyOwner(placeOwner("p1"))).toMatchObject({
      kind: "place",
      name: "Oslo Kaffebar",
      href: "/place/p1",
    });
    expect(storyOwner(placeOwner("p5"))?.name).toBe("Akerselva Vandring");
    expect(storyOwner(groupOwner("g1"))).toMatchObject({
      kind: "group",
      name: "Morgenkaffe-gjengen",
      href: "/group/g1",
    });
    expect(storyOwner("u1")).toMatchObject({
      kind: "person",
      href: "/people/u1",
    });
    expect(storyOwner(ME)).toBeUndefined();
    expect(storyOwner(placeOwner("p-nowhere"))).toBeUndefined();
  });
});

describe("profile vitals", () => {
  it("every country Nasjonalitet offers has a code", () => {
    for (const c of COUNTRIES) expect(COUNTRY_CODES[c]).toMatch(/^[A-Z]{2}$/);
  });

  it("draws flags from the code", () => {
    expect(flagOf("Norge")).toBe("🇳🇴");
    expect(flagOf("Storbritannia")).toBe("🇬🇧");
    expect(flagOf("Atlantis")).toBeNull();
  });

  it("gender with its sign, nationalities with flags, «Vil ikke si» hidden", () => {
    const v = profileVitals({
      gender: "Mann",
      nationalities: ["Norge", "Pakistan"],
      area: "Grønland",
    });
    expect(v.map((x) => x.spoken)).toEqual([
      "Kjønn: Mann",
      "Nasjonalitet: Norge",
      "Nasjonalitet: Pakistan",
      "Område: Grønland",
    ]);
    expect(v[0]!.icon).toBe("male");
    expect(v[1]!.flag).toBe("🇳🇴");
    expect(profileVitals({ gender: "Vil ikke si", nationalities: [] })).toEqual(
      [],
    );
  });

  it("the hand-written people have a gender and nationalities (MOCK)", () => {
    for (const p of people.slice(0, 8)) {
      expect(p.gender).toBeTruthy();
      expect(Array.isArray(p.nationalities)).toBe(true);
    }
  });
});

describe("story rows", () => {
  it("a name of one word wider than the circle ends in «…» on one line", () => {
    // It broke mid-word on a second line (emulator check 2026-12-25:
    // «Morgenkaff / e-gjengen»).
    render(
      <StoryCircle
        name="Morgenkaffe-gjengen"
        ring="new"
        label="Morgenkaffe-gjengen"
        onPress={() => {}}
      />,
      { wrapper },
    );
    const long = screen.getByText("Morgenkaffe-gjengen", {
      includeHiddenElements: true,
    });
    expect(long.props.numberOfLines).toBe(1);
  });

  it("Chat's row: your circle first, then people you follow", () => {
    render(<ChatStoryRow />, { wrapper });
    // At larger text the name takes a second line rather than being cut
    // (phone walk 2026-12-20: «Din hist…» at 1.3), at the same size as
    // every other circle's name (walk 2026-12-25: shrunk to fit, a group's
    // name drew far smaller).
    const mine = screen.getByText("Din historie", {
      includeHiddenElements: true,
    });
    expect(mine.props.numberOfLines).toBe(2);
    expect(mine.props.adjustsFontSizeToFit).toBeFalsy();
    // The circle's button says the name; the caption is not a second stop
    // for a screen reader (TalkBack walk 2026-12-24).
    expect(screen.queryByText("Din historie")).toBeNull();
    expect(screen.getByRole("button", { name: "Din historie" })).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Ny historie"));
    expect(mockPush).toHaveBeenCalledWith("/stories/new");
    // The fixture viewer follows Åse, Sofie and Erik, who all have one up.
    fireEvent.press(screen.getByLabelText("Åse, ny historie"));
    expect(mockPush).toHaveBeenLastCalledWith("/stories/u3?queue=u3%2Cu4%2Cu5");
  });

  it("highlights open from the start", () => {
    render(<HighlightsRow ownerId="u1" />, { wrapper });
    expect(screen.getByText("Høydepunkter")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Kaffe, historie"));
    expect(String(mockPush.mock.calls[0]![0])).toMatch(
      /^\/stories\/highlight%3A/,
    );
  });

  it("a place shows its moments only while there are some", () => {
    const { unmount } = render(
      <MomentsRow tag={{ kind: "place", id: "p1" }} />,
      { wrapper },
    );
    expect(screen.getByText("Øyeblikk herfra")).toBeTruthy();
    unmount();
    render(<MomentsRow tag={{ kind: "place", id: "p-nowhere" }} />, {
      wrapper,
    });
    expect(screen.queryByText("Øyeblikk herfra")).toBeNull();
  });

  it("a business's own circle comes first and plays all its stories", () => {
    render(
      <MomentsRow
        tag={{ kind: "place", id: "p1" }}
        ownerId={placeOwner("p1")}
      />,
      { wrapper },
    );
    const circles = screen.getAllByLabelText(/, (ny )?historie$/);
    expect(circles[0]!.props.accessibilityLabel).toBe(
      "Oslo Kaffebar, ny historie",
    );
    fireEvent.press(circles[0]!);
    expect(mockPush).toHaveBeenLastCalledWith("/stories/place.p1");
  });

  it("a group's page shows its stories under «Historier», none without", () => {
    const { unmount } = render(
      <MomentsRow
        ownerId={groupOwner("g1")}
        title="Historier"
        divider={false}
      />,
      { wrapper },
    );
    expect(screen.getByText("Historier")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Morgenkaffe-gjengen, ny historie"));
    expect(mockPush).toHaveBeenLastCalledWith("/stories/group.g1");
    unmount();
    render(<MomentsRow ownerId={groupOwner("g3")} title="Historier" />, {
      wrapper,
    });
    expect(screen.queryByText("Historier")).toBeNull();
  });

  it("Chat's row adds the groups you are in, after the people", () => {
    act(() => joinGroup("g1"));
    render(<ChatStoryRow />, { wrapper });
    fireEvent.press(screen.getByLabelText("Morgenkaffe-gjengen, ny historie"));
    expect(mockPush).toHaveBeenLastCalledWith(
      "/stories/group.g1?queue=u3%2Cu4%2Cu5%2Cgroup.g1",
    );
  });
});

describe("viewer", () => {
  it("plays a person's stories with bars, the line and the place chip", () => {
    mockParams = { id: "u1" };
    render(<StoryViewerScreen />, { wrapper });
    expect(screen.getByLabelText("Historie 1 av 2")).toBeTruthy();
    expect(screen.getByText("Første kopp i dag")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Oslo Kaffebar, åpne siden"));
    expect(mockPush).toHaveBeenCalledWith("/place/p1");
    fireEvent.press(screen.getByLabelText("Neste historie"));
    expect(screen.getByLabelText("Historie 2 av 2")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Forrige historie"));
    expect(screen.getByLabelText("Historie 1 av 2")).toBeTruthy();
    // Watching marks it seen.
    const first = liveStoriesOf(getStoriesState(), "u1")[0]!;
    expect(getStoriesState().seen.has(first.id)).toBe(true);
  });

  it("a business's story names it, and its name opens its page", () => {
    mockParams = { id: placeOwner("p1") };
    render(<StoryViewerScreen />, { wrapper });
    expect(screen.getByLabelText("Historie 1 av 2")).toBeTruthy();
    expect(screen.getByText("Rett fra ovnen")).toBeTruthy();
    fireEvent.press(
      screen.getByRole("link", { name: /^Oslo Kaffebar, \d+ t$/ }),
    );
    expect(mockPush).toHaveBeenLastCalledWith("/place/p1");
  });

  it("your own story says how long it shows and offers Mer", () => {
    act(() => {
      postStory({ media: { kind: "photo", source: { uri: "file:///y.jpg" } } });
    });
    mockParams = { id: ME };
    render(<StoryViewerScreen />, { wrapper });
    expect(screen.getByText("Din historie")).toBeTruthy();
    expect(screen.getByText(/^Vises i /)).toBeTruthy();
    expect(screen.getByLabelText("Mer")).toBeTruthy();
  });
});

describe("viewer controls (controls review 2026-12-24)", () => {
  it("back on someone's first story opens the person before at their last", () => {
    act(() => resetStories());
    mockParams = { id: "u4", queue: "u3,u4" };
    render(<StoryViewerScreen />, { wrapper });
    const theirs = storiesForKey(getStoriesState(), "u3");
    const last = theirs[theirs.length - 1]!;
    expect(getStoriesState().seen.has(last.id)).toBe(false);
    fireEvent.press(screen.getByLabelText("Forrige historie"));
    expect(
      screen.getByLabelText(`Historie ${theirs.length} av ${theirs.length}`),
    ).toBeTruthy();
    expect(getStoriesState().seen.has(last.id)).toBe(true);
  });

  it("a person's story offers Rapporter and Blokker in Mer", () => {
    mockParams = { id: "u1" };
    render(<StoryViewerScreen />, { wrapper });
    fireEvent.press(screen.getByLabelText("Mer"));
    expect(screen.getByText("Rapporter")).toBeTruthy();
    expect(screen.getByText(/^Blokker /)).toBeTruthy();
    expect(screen.queryByText("Slett historien")).toBeNull();
  });

  it("a pinned story of yours can leave its highlight", () => {
    let id = "";
    act(() => {
      id = postStory({
        media: { kind: "photo", source: { uri: "file:///z.jpg" } },
      });
    });
    act(() => pinToHighlight(id, { title: "Turer" }));
    expect(isPinned(getStoriesState(), id)).toBe(true);
    act(() => unpinFromHighlights(id));
    expect(isPinned(getStoriesState(), id)).toBe(false);
    // The emptied highlight goes; the story stays while it lasts.
    expect(
      highlightsOf(getStoriesState(), ME).map((h) => h.title),
    ).not.toContain("Turer");
    expect(liveStoriesOf(getStoriesState(), ME).map((x) => x.id)).toContain(id);
  });

  it("Mer on a pinned story says Fjern fra høydepunkt", () => {
    let id = "";
    act(() => {
      id = postStory({
        media: { kind: "photo", source: { uri: "file:///w.jpg" } },
      });
      pinToHighlight(id, { title: "Turer" });
    });
    mockParams = { id: ME };
    render(<StoryViewerScreen />, { wrapper });
    fireEvent.press(screen.getByLabelText("Mer"));
    expect(screen.queryByText("Fest til høydepunkt")).toBeNull();
    fireEvent.press(screen.getByText("Fjern fra høydepunkt"));
    expect(isPinned(getStoriesState(), id)).toBe(false);
  });
});

describe("posting as a page (2026-12-19)", () => {
  it("you post as the businesses you run and the groups you are in, nothing else", () => {
    expect(canPostAs(ME)).toBe(true);
    // The demo person runs Oslo Kaffebar (b1 → p1).
    expect(canPostAs(placeOwner("p1"))).toBe(true);
    // The organisation they run (MOCK o1 → p5, «Let organisations post
    // stories too»); a business they do not run (b5 → p6) stays theirs.
    expect(canPostAs(placeOwner("p5"))).toBe(true);
    expect(canPostAs(placeOwner("p6"))).toBe(false);
    // A group: its members post as it (user «Let members post»).
    expect(canPostAs(groupOwner("g1"))).toBe(false);
    act(() => joinGroup("g1"));
    expect(canPostAs(groupOwner("g1"))).toBe(true);
    act(() => leaveGroup("g1"));
    expect(canPostAs(groupOwner("g1"))).toBe(false);
    expect(canPostAs("u1")).toBe(false);
    const id = makeGroup();
    expect(canPostAs(groupOwner(id))).toBe(true);
  });

  it("«Del som» starts on the page that opened it and posts as it", async () => {
    // Posting shows a toast that closes on a timer.
    jest.useFakeTimers();
    mockParams = { as: placeOwner("p1") };
    render(<StoryComposerScreen />, { wrapper });
    expect(screen.getByText("Del som")).toBeTruthy();
    expect(
      screen.getByRole("radio", { name: "Oslo Kaffebar, Bedrift" }).props
        .accessibilityState?.checked,
    ).toBe(true);
    await act(async () => {
      fireEvent.press(screen.getByLabelText("Velg bilde"));
    });
    fireEvent.press(screen.getByRole("button", { name: "Del historien" }));
    const posted = getStoriesState().stories.at(-1)!;
    expect(posted.ownerId).toBe(placeOwner("p1"));
    act(() => jest.runOnlyPendingTimers());
    jest.useRealTimers();
  });

  it("you can switch «Del som» back to yourself", async () => {
    // Posting shows a toast that closes on a timer.
    jest.useFakeTimers();
    mockParams = { as: placeOwner("p1") };
    render(<StoryComposerScreen />, { wrapper });
    fireEvent.press(screen.getByRole("radio", { name: /, Deg$/ }));
    await act(async () => {
      fireEvent.press(screen.getByLabelText("Velg bilde"));
    });
    fireEvent.press(screen.getByRole("button", { name: "Del historien" }));
    expect(getStoriesState().stories.at(-1)!.ownerId).toBe(ME);
    act(() => jest.runOnlyPendingTimers());
    jest.useRealTimers();
  });

  it("a group you made shows its + before it has a story", () => {
    const id = makeGroup();
    render(
      <MomentsRow ownerId={groupOwner(id)} title="Historier" divider={false} />,
      { wrapper },
    );
    expect(screen.getByText("Historier")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "Ny historie" }));
    expect(mockPush).toHaveBeenLastCalledWith(`/stories/new?as=group.${id}`);
  });

  it("no + on a page you do not run", () => {
    render(
      <MomentsRow
        tag={{ kind: "place", id: "p6" }}
        ownerId={placeOwner("p6")}
      />,
      { wrapper },
    );
    expect(screen.queryByRole("button", { name: "Ny historie" })).toBeNull();
  });

  it("the business's runner can delete its story; highlights stay personal", () => {
    mockParams = { id: placeOwner("p1") };
    render(<StoryViewerScreen />, { wrapper });
    fireEvent.press(screen.getByLabelText("Mer"));
    expect(screen.queryByText("Fest til høydepunkt")).toBeNull();
    expect(screen.getByText("Slett historien")).toBeTruthy();
  });

  it("a member deletes only what they posted as the group", async () => {
    act(() => joinGroup("g1"));
    const theirs = liveStoriesOf(getStoriesState(), groupOwner("g1"))[0]!;
    expect(canDeleteStory(theirs)).toBe(false);
    let id = "";
    act(() => {
      id = postStory({
        media: { kind: "photo", source: { uri: "file:///x.jpg" } },
        ownerId: groupOwner("g1"),
      });
    });
    const mine = getStoriesState().stories.find((s) => s.id === id)!;
    expect(mine.postedBy).toBe(ME);
    expect(canDeleteStory(mine)).toBe(true);
    // The viewer: Slett on yours, only Rapporter on the group's other
    // stories (Mer is always there: controls review 2026-12-24, item 26).
    mockParams = { id: groupOwner("g1") };
    render(<StoryViewerScreen />, { wrapper });
    fireEvent.press(screen.getByLabelText("Mer"));
    expect(screen.queryByText("Slett historien")).toBeNull();
    expect(screen.getByText("Rapporter")).toBeTruthy();
    // The open menu follows the story on show.
    fireEvent.press(screen.getByLabelText("Neste historie"));
    expect(screen.getByText("Slett historien")).toBeTruthy();
  });

  it("the «Del som» list adds a group once you join it", () => {
    act(() => joinGroup("g2"));
    mockParams = {};
    render(<StoryComposerScreen />, { wrapper });
    expect(
      screen.getByRole("radio", { name: "Løkka Lesesirkel, Gruppe" }),
    ).toBeTruthy();
  });

  it("the organisation's runner posts as it from «Del som»", () => {
    mockParams = { as: placeOwner("p5") };
    render(<StoryComposerScreen />, { wrapper });
    expect(
      screen.getByRole("radio", {
        name: "Akerselva Vandring, Organisasjon",
      }).props.accessibilityState?.checked,
    ).toBe(true);
  });

  it("a new account runs no organisation", () => {
    act(() => markNewAccount());
    expect(canPostAs(placeOwner("p5"))).toBe(false);
    act(() => resetNewAccount());
  });

  it("someone else's page story reports, never deletes or blocks", () => {
    mockParams = { id: groupOwner("g1") };
    render(<StoryViewerScreen />, { wrapper });
    fireEvent.press(screen.getByLabelText("Mer"));
    expect(screen.getByText("Rapporter")).toBeTruthy();
    expect(screen.queryByText("Slett historien")).toBeNull();
    expect(screen.queryByText(/^Blokker/)).toBeNull();
  });
});

describe("enterprise page (2026-12-19)", () => {
  it("an enterprise is a story owner with its own page", () => {
    const info = storyOwner(enterpriseOwner("en1"))!;
    expect(info.kind).toBe("enterprise");
    expect(info.name).toBe("Løkka-gruppen AS");
    expect(info.href).toBe("/enterprise/en1");
    // Its own logo, not a location's photo.
    expect(info.photo).toBeDefined();
    expect(info.photo).toBe(accountLogo("en1"));
    expect(info.photo).not.toBe(storyOwner(placeOwner("p1"))!.photo);
    expect(
      liveStoriesOf(getStoriesState(), enterpriseOwner("en1")).length,
    ).toBe(1);
  });

  it("the enterprise you run posts as itself; a new account runs none", () => {
    expect(canPostAs(enterpriseOwner("en1"))).toBe(true);
    act(() => markNewAccount());
    expect(canPostAs(enterpriseOwner("en1"))).toBe(false);
    act(() => resetNewAccount());
  });

  it("its page shows its stories with a +, then its locations", () => {
    mockParams = { id: "en1" };
    render(<EnterpriseScreen />, { wrapper });
    expect(
      screen.getByText("Selskapet bak fire steder på Grünerløkka."),
    ).toBeTruthy();
    expect(screen.getByText("Enterprise · 4 steder")).toBeTruthy();
    expect(screen.getByText("Historier")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Løkka-gruppen AS, ny historie" }),
    ).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "Ny historie" }));
    expect(mockPush).toHaveBeenLastCalledWith(
      `/stories/new?as=${encodeURIComponent(enterpriseOwner("en1"))}`,
    );
    expect(screen.getByText("Steder")).toBeTruthy();
    fireEvent.press(screen.getByText("Oslo Kaffebar"));
    expect(mockPush).toHaveBeenLastCalledWith("/place/p1");
  });

  it("an unknown id says so", () => {
    mockParams = { id: "nope" };
    render(<EnterpriseScreen />, { wrapper });
    expect(screen.getByText("Fant ikke selskapet")).toBeTruthy();
  });

  it("«Del som» lists it as Enterprise", () => {
    mockParams = { as: enterpriseOwner("en1") };
    render(<StoryComposerScreen />, { wrapper });
    expect(
      screen.getByRole("radio", { name: "Løkka-gruppen AS, Enterprise" }).props
        .accessibilityState?.checked,
    ).toBe(true);
  });
});

describe("composer", () => {
  it("Del waits for a photo; the 24-hour line is shown", () => {
    render(<StoryComposerScreen />, { wrapper });
    expect(screen.getByText(/Historien vises i 24 timer/)).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Del historien" }).props
        .accessibilityState?.disabled,
    ).toBe(true);
    expect(screen.getByLabelText("Velg bilde")).toBeTruthy();
  });
});
