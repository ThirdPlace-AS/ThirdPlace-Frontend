// Apple-design pass, chat and stories (0911; review 2026-12-19, Chat):
// sends carry your name and the time, «Opprett chat» makes the chat with the
// people picked, nobody reacts where they can't write, a quote names
// «Deg selv», the invite page has no made-up link, the story viewer waits
// for a screen reader and closes after its last story is deleted, and one
// tap on «Del historien» posts once.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ChatThreadScreen from "../app/chat/[id]/index";
import { chatTitle } from "@/features/chat/chatPicture";
import { ChatInviteScreen, membersOf } from "@/features/chat/ChatInfoScreens";
import NewChatScreen from "@/features/chat/NewChatScreen";
import StoryComposerScreen from "@/features/stories/StoryComposerScreen";
import StoryViewerScreen from "@/features/stories/StoryViewerScreen";
import { setGuestMode } from "@/components/map/hooks/useGuestMode";
import { chatById, chats, messagesForChat, people } from "@/fixtures";
import { createChat, resetCreated } from "@/fixtures/created";
import { clockLabel } from "@/lib/format";
import { getMyProfile } from "@/lib/myProfile";
import { resetThreads, sendMessage, useThread } from "@/lib/chatThreads";
import { resetChatReads } from "@/lib/chatReads";
import { resetChatDrafts } from "@/lib/chatDrafts";
import {
  deleteStory,
  getStoriesState,
  ME,
  postStory,
  resetStories,
  storiesForKey,
} from "@/lib/stories";

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockCanGoBack = true;
let mockParams: Record<string, string> = { id: "c1" };
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: () => mockBack(),
    replace: (h: unknown) => mockReplace(h),
    navigate: jest.fn(),
    dismissTo: jest.fn(),
    canGoBack: () => mockCanGoBack,
    canDismiss: () => false,
    dismissAll: jest.fn(),
  },
  useLocalSearchParams: () => mockParams,
  useIsFocused: () => true,
  useFocusEffect: () => {},
  useNavigation: () => ({ dispatch: jest.fn(), addListener: () => () => {} }),
}));

jest.mock("@/lib/clipboard", () => ({
  canCopy: () => true,
  copyText: jest.fn(async () => true),
  copyLink: jest.fn(),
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

afterEach(() => {
  mockPush.mockClear();
  mockBack.mockClear();
  mockReplace.mockClear();
  mockCanGoBack = true;
  mockParams = { id: "c1" };
  act(() => {
    setGuestMode(false);
    resetThreads();
    resetChatReads();
    resetChatDrafts();
    resetStories();
    resetCreated();
  });
  jest.restoreAllMocks();
});

describe("a message you send (Chat #14)", () => {
  it("carries your first name and the time it was sent", () => {
    expect(clockLabel(new Date(2026, 11, 20, 9, 5))).toBe("09.05");
    let sent: ReturnType<typeof useThread>["sent"] = [];
    function Probe() {
      sent = useThread("c1").sent;
      return null;
    }
    render(<Probe />);
    act(() => sendMessage("c1", "Hei"));
    const m = sent[0]!;
    expect(m.author).toBe(getMyProfile().name.split(" ")[0]);
    expect(m.time).toMatch(/^\d{2}\.\d{2}$/);
    expect(m.time).not.toBe("Nå");
  });
});

describe("«Opprett chat» (Chat #3)", () => {
  it("puts the chat on top of the list with the people picked", () => {
    const before = chats.length;
    const id = createChat({
      name: "Løpegjengen",
      access: "closed",
      memberIds: [people[0]!.id],
    });
    expect(chats.length).toBe(before + 1);
    expect(chats[0]!.id).toBe(id);
    const chat = chatById(id)!;
    expect(chat.type).toBe("user_created");
    expect(chat.access).toBe("closed");
    expect(chat.members).toBe(2);
    const listed = membersOf(chat).map((m) => m.person.name);
    expect(listed).toEqual([getMyProfile().name, people[0]!.name]);
  });

  it("the page makes the chat before it goes back", () => {
    jest.useFakeTimers();
    render(<NewChatScreen />, { wrapper });
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Løpegjengen på Løkka»"),
      "Tirsdagsløp",
    );
    fireEvent.press(screen.getByText("Opprett chat"));
    expect(chats[0]!.name).toBe("Tirsdagsløp");
    expect(mockBack).toHaveBeenCalled();
    act(() => jest.runOnlyPendingTimers());
    jest.useRealTimers();
  });
});

describe("the thread", () => {
  const openMenu = (chatId: string) => {
    const first = messagesForChat(chatId).find((m) => !m.mine)!;
    fireEvent(
      screen.getByLabelText(`${first.author}: ${first.text}, ${first.time}`),
      "longPress",
    );
  };

  it("an archived chat offers Kopier but no reactions (Chat #4)", async () => {
    mockParams = { id: "c6" };
    expect(chatById("c6")?.status).toBe("archived");
    render(<ChatThreadScreen />, { wrapper });
    await act(async () => {});
    openMenu("c6");
    expect(screen.getByLabelText("Kopier")).toBeTruthy();
    expect(screen.queryByLabelText("Reager på meldingen")).toBeNull();
    expect(screen.queryByLabelText("Reager med ❤️")).toBeNull();
  });

  it("a guest gets no reactions either", async () => {
    act(() => setGuestMode(true));
    render(<ChatThreadScreen />, { wrapper });
    await act(async () => {});
    openMenu("c1");
    expect(screen.queryByLabelText("Reager med ❤️")).toBeNull();
  });

  it("a member can still react", async () => {
    render(<ChatThreadScreen />, { wrapper });
    await act(async () => {});
    openMenu("c1");
    expect(screen.getByLabelText("Reager med ❤️")).toBeTruthy();
  });

  it("a reply to yourself is quoted as «Deg selv» and read out (#17, #18)", async () => {
    render(<ChatThreadScreen />, { wrapper });
    await act(async () => {});
    act(() =>
      sendMessage("c1", "Ses der", { author: "deg selv", text: "Hei" }),
    );
    expect(screen.getByText("Deg selv")).toBeTruthy();
    expect(
      screen.getByLabelText(/^Du: Ses der, svar til deg selv: Hei, /),
    ).toBeTruthy();
  });

  // Controls review 2026-12-24, item 77: the header is one button.
  it("the header opens the person in a direct message, chat info elsewhere", async () => {
    mockParams = { id: "c2" };
    const dm = chatById("c2")!;
    const view = render(<ChatThreadScreen />, { wrapper });
    await act(async () => {});
    fireEvent.press(screen.getByLabelText(`${chatTitle(dm)}. Se profil`));
    expect(mockPush).toHaveBeenLastCalledWith(`/people/${dm.personId}`);
    view.unmount();
    mockParams = { id: "c1" };
    render(<ChatThreadScreen />, { wrapper });
    await act(async () => {});
    fireEvent.press(
      screen.getByLabelText(`${chatById("c1")!.name}. Åpne chat-info`),
    );
    expect(mockPush).toHaveBeenLastCalledWith("/chat/c1/info");
  });

  it("back from a cold link goes to the chat list (Chat #10)", async () => {
    mockCanGoBack = false;
    render(<ChatThreadScreen />, { wrapper });
    await act(async () => {});
    fireEvent.press(screen.getByLabelText("Tilbake"));
    expect(mockReplace).toHaveBeenCalledWith("/chat");
  });
});

describe("Inviter til chat (Chat #15, #20)", () => {
  it("has no made-up link or QR code, and each button names the person", () => {
    render(<ChatInviteScreen />, { wrapper });
    expect(screen.queryByText("Kopier lenke")).toBeNull();
    expect(screen.queryByText("QR-kode")).toBeNull();
    expect(screen.queryByText(/thirdplace\.app\/join/)).toBeNull();
    const button = screen.getAllByLabelText(/^Inviter /)[0]!;
    const name = String(button.props.accessibilityLabel).replace(
      "Inviter ",
      "",
    );
    fireEvent.press(button);
    expect(screen.getByLabelText(`Invitert ${name}`)).toBeTruthy();
  });

  // Controls review 2026-12-24, item 12.
  it("leaves out members, sends an invite once and says when nobody matches", () => {
    const chat = chatById("c1")!;
    const members = new Set(
      membersOf(chat, getMyProfile()).map((m) => m.person.id),
    );
    render(<ChatInviteScreen />, { wrapper });
    for (const p of people.filter((x) => members.has(x.id)))
      expect(screen.queryByLabelText(`Inviter ${p.name}`)).toBeNull();
    const button = screen.getAllByLabelText(/^Inviter /)[0]!;
    const name = String(button.props.accessibilityLabel).replace(
      "Inviter ",
      "",
    );
    fireEvent.press(button);
    expect(
      screen.getByLabelText(`Invitert ${name}`).props.accessibilityState,
    ).toMatchObject({ disabled: true });
    fireEvent.changeText(screen.getByPlaceholderText("Søk brukere …"), "zzzq");
    expect(screen.getByText("Ingen treff på «zzzq».")).toBeTruthy();
  });
});

describe("story viewer", () => {
  it("waits with a screen reader on, and the button says what it does (#8, #9)", async () => {
    jest
      .spyOn(AccessibilityInfo, "isScreenReaderEnabled")
      .mockResolvedValue(true);
    mockParams = { id: "u1" };
    render(<StoryViewerScreen />, { wrapper });
    await act(async () => {});
    fireEvent.press(screen.getByLabelText("Spill av"));
    expect(screen.getByLabelText("Pause")).toBeTruthy();
  });

  it("deleting your last story closes the viewer (#5)", () => {
    jest.useFakeTimers();
    act(() => {
      for (const s of storiesForKey(getStoriesState(), ME)) deleteStory(s.id);
      postStory({ media: { kind: "photo", source: { uri: "file:///y.jpg" } } });
    });
    mockParams = { id: ME };
    render(<StoryViewerScreen />, { wrapper });
    fireEvent.press(screen.getByLabelText("Mer"));
    fireEvent.press(screen.getByText("Slett historien"));
    act(() => jest.advanceTimersByTime(400));
    const confirm = screen.getAllByText("Slett historien");
    fireEvent.press(confirm[confirm.length - 1]!);
    expect(mockBack).toHaveBeenCalled();
    expect(screen.queryByText("Ingen historier å vise nå")).toBeNull();
    act(() => jest.runOnlyPendingTimers());
    jest.useRealTimers();
  });
});

describe("story composer (#11)", () => {
  it("two quick taps on «Del historien» post one story", async () => {
    jest.useFakeTimers();
    mockParams = {};
    render(<StoryComposerScreen />, { wrapper });
    await act(async () => {
      fireEvent.press(screen.getByLabelText("Velg bilde"));
    });
    const before = getStoriesState().stories.length;
    const post = screen.getByRole("button", { name: "Del historien" });
    fireEvent.press(post);
    fireEvent.press(post);
    expect(getStoriesState().stories.length).toBe(before + 1);
    act(() => jest.runOnlyPendingTimers());
    jest.useRealTimers();
  });
});
