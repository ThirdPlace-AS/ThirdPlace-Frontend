// Phase 12 H4c: chat info, members, invite, archived chats and "Ny chat" are
// pages (were sheets). Links carry no arrows; the info page states no rule.
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ArchivedChatsScreen from "@/features/chat/ArchivedChatsScreen";
import {
  ChatInfoScreen,
  ChatMembersScreen,
  membersOf,
} from "@/features/chat/ChatInfoScreens";
import { usePreventRemove } from "expo-router/react-navigation";

import NewChatScreen from "@/features/chat/NewChatScreen";
import { CHAT_ACCESS_LABEL, chatById, chats, people } from "@/fixtures";
import { createGroup, resetCreated } from "@/fixtures/created";
import { getMyProfile } from "@/lib/myProfile";
import { isMember, resetJoinedChats } from "@/lib/joinedChats";

const mockPush = jest.fn();
const mockNavigate = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    navigate: (h: unknown) => mockNavigate(h),
    back: () => mockBack(),
    replace: (h: unknown) => mockReplace(h),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => ({ id: mockChatId }),
}));
let mockChatId = "c1";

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
  mockNavigate.mockClear();
  mockBack.mockClear();
  mockChatId = "c1";
  resetJoinedChats();
});

describe("chat pages", () => {
  const c1 = chatById("c1")!;

  it("info links to members and invite without arrows", () => {
    render(<ChatInfoScreen />, { wrapper });
    const all = `Se alle (${c1.members ?? membersOf(c1).length})`;
    fireEvent.press(screen.getByText(all));
    expect(mockPush).toHaveBeenCalledWith("/chat/c1/members");
    fireEvent.press(screen.getByRole("button", { name: "Inviter" }));
    expect(mockPush).toHaveBeenCalledWith("/chat/c1/invite");
    expect(screen.queryByText(/→/)).toBeNull();
    expect(screen.queryByText(/arkiveres/)).toBeNull();
  });

  it("leaving asks first, then leaves the chat and returns to the list", () => {
    render(<ChatInfoScreen />, { wrapper });
    fireEvent.press(screen.getByRole("button", { name: "Forlat" }));
    expect(mockNavigate).not.toHaveBeenCalled();
    // The confirm names the chat (review 2026-11-18 CMP-09).
    expect(
      screen.getByText(`Vil du forlate «${chatById("c1")!.name}»?`),
    ).toBeTruthy();
    const buttons = screen.getAllByRole("button", { name: "Forlat" });
    fireEvent.press(buttons[buttons.length - 1]!);
    expect(mockNavigate).toHaveBeenCalledWith("/chat");
    expect(isMember(c1, new Set())).toBe(false);
  });

  it("a direct message has no Inviter", () => {
    const dm = chats.find((c) => c.type === "dm");
    if (!dm) throw new Error("no direct message in the fixtures");
    mockChatId = dm.id;
    render(<ChatInfoScreen />, { wrapper });
    expect(screen.queryByRole("button", { name: "Inviter" })).toBeNull();
    expect(screen.getByRole("button", { name: "Forlat" })).toBeTruthy();
    // Its caption names only what it is; no made-up shared photos
    // (emulator check 2026-12-25).
    expect(screen.getByText("Direktemelding")).toBeTruthy();
    expect(screen.queryByText(/Kun invitasjon/)).toBeNull();
    expect(screen.queryByText("Delte bilder")).toBeNull();
  });

  it("members filter by name", () => {
    render(<ChatMembersScreen />, { wrapper });
    const first = membersOf(c1)[0]!.person.name;
    expect(screen.getByText(first)).toBeTruthy();
    fireEvent.changeText(screen.getByPlaceholderText("Søk medlemmer …"), "zzz");
    expect(screen.queryByText(first)).toBeNull();
    expect(screen.getByText(/Ingen treff/)).toBeTruthy();
  });

  it("archived chats list every archived chat", () => {
    render(<ArchivedChatsScreen />, { wrapper });
    for (const c of chats.filter((x) => x.status === "archived")) {
      expect(screen.getByText(c.name)).toBeTruthy();
    }
  });

  it("Ny chat needs a name, then goes back", () => {
    render(<NewChatScreen />, { wrapper });
    fireEvent.press(screen.getByText("Opprett chat"));
    expect(mockBack).not.toHaveBeenCalled();
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Løpegjengen på Løkka»"),
      "Løpegjengen",
    );
    fireEvent.press(screen.getByText("Opprett chat"));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  // HIG review CREATE-05/06 (0846): a picked member shows as a chip that a
  // tap takes out again, and leaving with input asks first.
  it("Ny chat shows members as chips that remove, and guards its input", () => {
    const preventRemove = jest.mocked(usePreventRemove);
    preventRemove.mockClear();
    const blocked = () => preventRemove.mock.calls.at(-1)?.[0];
    render(<NewChatScreen />, { wrapper });
    expect(blocked()).toBe(false);
    fireEvent.press(screen.getByText("Legg til"));
    const first = people[0]!;
    fireEvent.press(screen.getByText(first.name));
    // Søk brukere takes several before «Ferdig (n)» (controls review
    // 2026-12-24, item 81).
    fireEvent.press(screen.getByText("Ferdig (1)"));
    expect(screen.getByLabelText(`Fjern ${first.name}`)).toBeTruthy();
    expect(blocked()).toBe(true);
    fireEvent.press(screen.getByLabelText(`Fjern ${first.name}`));
    expect(screen.queryByLabelText(`Fjern ${first.name}`)).toBeNull();
    expect(blocked()).toBe(false);
    fireEvent.press(screen.getByText(CHAT_ACCESS_LABEL.closed));
    expect(blocked()).toBe(true);
  });
});

describe("Ny chat to one person (founder 2026-12-25, #78)", () => {
  afterEach(() => resetCreated());

  it("opens the direct message; a second person makes it a group again", () => {
    mockReplace.mockClear();
    render(<NewChatScreen />, { wrapper });
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Løpegjengen på Løkka»"),
      "Løpegjengen",
    );
    fireEvent.press(screen.getByText("Legg til"));
    const [a, b] = [people[0]!, people[1]!];
    fireEvent.press(screen.getByText(a.name));
    fireEvent.press(screen.getByText("Ferdig (1)"));
    // One person: no name or type, the button writes to them.
    expect(
      screen.queryByPlaceholderText("F.eks. «Løpegjengen på Løkka»"),
    ).toBeNull();
    expect(screen.queryByText(CHAT_ACCESS_LABEL.closed)).toBeNull();
    const first = a.name.split(" ")[0]!;
    expect(screen.getByText(`Skriv til ${first}`)).toBeTruthy();
    // A second person brings the group fields back, the name kept.
    fireEvent.press(screen.getByText("Legg til"));
    fireEvent.press(screen.getByText(b.name));
    fireEvent.press(screen.getByText("Ferdig (2)"));
    expect(screen.getByDisplayValue("Løpegjengen")).toBeTruthy();
    expect(screen.getByText("Opprett chat")).toBeTruthy();
    fireEvent.press(screen.getByLabelText(`Fjern ${b.name}`));
    fireEvent.press(screen.getByText(`Skriv til ${first}`));
    const dm = chats.find((c) => c.type === "dm" && c.personId === a.id)!;
    expect(dm).toBeTruthy();
    expect(mockReplace).toHaveBeenCalledWith(`/chat/${dm.id}`);
    expect(mockBack).not.toHaveBeenCalled();
  });
});

describe("a group made in this session (0470)", () => {
  afterEach(() => resetCreated());

  it("lists only its creator and shows no shared photos", () => {
    const { chatId } = createGroup({
      name: "Brettspillkveld",
      about: "",
      interests: [],
      area: "Grünerløkka",
      photos: ["kaffe-1"],
      access: "open",
    });
    const me = getMyProfile();
    const members = membersOf(chatById(chatId)!);
    expect(members).toHaveLength(1);
    expect(members[0]!.person.name).toBe(me.name);
    expect(members[0]!.role).toBe("Vert · Admin");

    mockChatId = chatId;
    render(<ChatInfoScreen />, { wrapper });
    expect(screen.getByText("Se alle (1)")).toBeTruthy();
    expect(screen.getByText(me.name)).toBeTruthy();
    expect(screen.queryByText("Delte bilder")).toBeNull();
  });
});
