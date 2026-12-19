// HIG review Low findings, chat and Legg til (0855): Ny chat says what is
// missing, a message can be copied, members open their page, the steps of an
// experience move up and down, chat rows have a swipe, and the thread's Send
// stays readable while there is nothing to send.
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StyleSheet } from "react-native";

import ChatThreadScreen from "../app/chat/[id]/index";
import { ChatMembersScreen, membersOf } from "@/features/chat/ChatInfoScreens";
import NewChatScreen from "@/features/chat/NewChatScreen";
import { ChatSwipe } from "@/features/chat/ChatRow";
import { moveStep } from "@/features/add/AddWizard";
import { StepTimeline } from "@/features/add/controls";
import { IconButton, Text } from "@/components/ui";
import { chatById, messagesForChat } from "@/fixtures";
import { resetThreads } from "@/lib/chatThreads";
import { resetChatReads } from "@/lib/chatReads";
import { resetChatDrafts } from "@/lib/chatDrafts";

const mockPush = jest.fn();
const mockBack = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: () => mockBack(),
    navigate: jest.fn(),
    replace: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => ({ id: "c1" }),
  useFocusEffect: () => {},
}));

const mockCopy = jest.fn(async (_t: string) => true);
jest.mock("@/lib/clipboard", () => ({
  canCopy: () => true,
  copyText: (t: string) => mockCopy(t),
  copyLink: jest.fn(),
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
  mockCopy.mockClear();
  resetThreads();
  resetChatReads();
  resetChatDrafts();
});

describe("Ny chat (CREATE-07)", () => {
  it("says a name is missing, then marks the field when pressed", () => {
    render(<NewChatScreen />, { wrapper });
    expect(screen.getByText("Gi chatten et navn.")).toBeTruthy();
    fireEvent.press(screen.getByText("Opprett chat"));
    expect(mockBack).not.toHaveBeenCalled();
    // The hint moves from under the button to the field.
    expect(screen.getAllByText("Gi chatten et navn.")).toHaveLength(1);
    fireEvent.changeText(
      screen.getByPlaceholderText("F.eks. «Løpegjengen på Løkka»"),
      "Løpegjengen",
    );
    expect(screen.queryByText("Gi chatten et navn.")).toBeNull();
  });
});

describe("chat thread (CREATE-17, PHONE-21)", () => {
  it("copies a message from the long-press bar", async () => {
    render(<ChatThreadScreen />, { wrapper });
    await act(async () => {});
    const first = messagesForChat("c1")[0];
    if (!first) throw new Error("no fixture messages");
    fireEvent(
      screen.getByLabelText(`${first.author}: ${first.text}, ${first.time}`),
      "longPress",
    );
    await act(async () => {
      fireEvent.press(screen.getByLabelText("Kopier"));
    });
    expect(mockCopy).toHaveBeenCalledWith(first.text);
    // The bar closes after the copy.
    expect(screen.queryByLabelText("Kopier")).toBeNull();
  });

  it("Send is not faded while there is nothing to send", async () => {
    render(<ChatThreadScreen />, { wrapper });
    await act(async () => {});
    const send = screen.getByLabelText("Send");
    expect(send.props.accessibilityState?.disabled).toBe(true);
    // The fade sits on the press's animated layer, the button's first child.
    const layer = send.children[0];
    if (!layer || typeof layer === "string") throw new Error("no layer");
    expect(StyleSheet.flatten(layer.props.style)?.opacity).not.toBe(0.4);
  });

  it("an IconButton still fades by default when disabled", () => {
    render(<IconButton icon="send" label="X" disabled onPress={() => {}} />);
    const layer = screen.getByLabelText("X").children[0];
    if (!layer || typeof layer === "string") throw new Error("no layer");
    expect(StyleSheet.flatten(layer.props.style)?.opacity).toBe(0.4);
  });
});

describe("members (CREATE-22)", () => {
  it("a member row opens the person's page", () => {
    const chat = chatById("c1");
    if (!chat) throw new Error("no chat c1");
    const first = membersOf(chat)[0];
    if (!first) throw new Error("no members");
    render(<ChatMembersScreen />, { wrapper });
    fireEvent.press(screen.getByText(first.person.name));
    expect(mockPush).toHaveBeenCalledWith(`/people/${first.person.id}`);
  });
});

describe("experience steps (CREATE-10)", () => {
  it("moveStep carries the step's text and photo with it", () => {
    const d = {
      steps: ["A", "B", "C"],
      stepTexts: ["a", "b"],
      stepPhotos: [1, null, 3],
    } as unknown as Parameters<typeof moveStep>[0];
    const out = moveStep(d, 0, 2);
    expect(out.steps).toEqual(["B", "C", "A"]);
    expect(out.stepTexts).toEqual(["b", "", "a"]);
    expect(out.stepPhotos).toEqual([null, 3, 1]);
    expect(moveStep(d, 0, 0)).toEqual({});
    expect(moveStep(d, 2, 3)).toEqual({});
  });

  it("each step has up and down arrows, the ends disabled", () => {
    const onMove = jest.fn();
    render(
      <StepTimeline
        steps={["A", "B"]}
        max={5}
        onChange={() => {}}
        onMove={onMove}
        renderField={(i) => <Text>{`felt ${i}`}</Text>}
      />,
    );
    const up1 = screen.getByLabelText("Flytt steg 1 opp");
    expect(up1.props.accessibilityState?.disabled).toBe(true);
    const down2 = screen.getByLabelText("Flytt steg 2 ned");
    expect(down2.props.accessibilityState?.disabled).toBe(true);
    fireEvent.press(screen.getByLabelText("Flytt steg 1 ned"));
    expect(onMove).toHaveBeenCalledWith(0, 1);
    fireEvent.press(screen.getByLabelText("Flytt steg 2 opp"));
    expect(onMove).toHaveBeenCalledWith(1, 0);
  });
});

describe("chat row swipe (CREATE-19)", () => {
  it("renders the row inside the swipe", () => {
    render(
      <ChatSwipe
        onOpen={() => {}}
        actions={[
          {
            label: "Fest øverst",
            short: "Fest",
            icon: "pin-outline",
            onPress: () => {},
          },
        ]}
      >
        <Text>Rad</Text>
      </ChatSwipe>,
    );
    expect(screen.getByText("Rad")).toBeTruthy();
  });
});
