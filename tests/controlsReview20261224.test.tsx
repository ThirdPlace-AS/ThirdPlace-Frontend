// Controls review 2026-12-24 (docs/reviews/CONTROLS_REVIEW_2026-12-24.md):
// one star control, tappable links in messages, a direct message's two
// people, Rapporter with a target and «Annet», several picks in Søk brukere,
// a muted chat and a draft in the chat list, blocking shown on a person page.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { RateSheet, ReportSheet } from "@/components/actions/ActionSheets";
import { PlacePicker, UserSearch } from "@/components/pickers/Pickers";
import { StarInput, starLabel } from "@/components/ui";
import { membersOf } from "@/features/chat/ChatInfoScreens";
import { ChatRow } from "@/features/chat/ChatRow";
import {
  inAppPath,
  messageLinks,
  messageParts,
  openMessageLink,
} from "@/features/chat/messageLinks";
import PersonScreen from "@/features/people/PersonScreen";
import { chatById, people, places, type MockPerson } from "@/fixtures";
import { blockPerson, resetBlocked } from "@/lib/blocked";
import { resetChatDrafts, setChatDraft } from "@/lib/chatDrafts";
import { resetFollowing } from "@/lib/following";
import { resetMutedChats, toggleMutedChat } from "@/lib/mutedChats";

const mockPush = jest.fn();
let mockParams: Record<string, string> = { id: "u1" };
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
  mockPush.mockClear();
  mockParams = { id: "u1" };
  act(() => {
    resetBlocked();
    resetChatDrafts();
    resetMutedChats();
    resetFollowing();
  });
  jest.useRealTimers();
});

describe("StarInput (item 113)", () => {
  function Harness() {
    const [v, setV] = useState(0);
    return <StarInput value={v} onChange={setV} label="Hvordan var det?" />;
  }

  it("is one radio group of five stars, «n av 5 stjerner»", () => {
    render(<Harness />);
    const group = screen.getByLabelText("Hvordan var det?");
    expect(group.props.accessibilityRole).toBe("radiogroup");
    const stars = screen.getAllByRole("radio");
    expect(stars.map((s) => s.props.accessibilityLabel)).toEqual(
      [1, 2, 3, 4, 5].map(starLabel),
    );
    fireEvent.press(screen.getByLabelText("3 av 5 stjerner"));
    expect(
      screen
        .getAllByRole("radio", { checked: true })
        .map((s) => s.props.accessibilityLabel),
    ).toEqual(["3 av 5 stjerner"]);
  });

  it("RateSheet uses it, and its praise chips are many-of", () => {
    render(<RateSheet title="Morgenkaffe" onClose={() => {}} />, { wrapper });
    expect(screen.getByLabelText("5 av 5 stjerner")).toBeTruthy();
    fireEvent.press(screen.getByText("Verten"));
    fireEvent.press(screen.getByText("Stedet"));
    expect(
      screen
        .getAllByRole("checkbox", { checked: true })
        .map((c) => c.props.accessibilityLabel),
    ).toEqual(["Verten", "Stedet"]);
  });
});

describe("links in messages (item 79)", () => {
  it("splits a message into text and links, without trailing punctuation", () => {
    const text = "Se thirdplace.app/e/e1. Eller https://example.com/x!";
    expect(messageLinks(text)).toEqual([
      "thirdplace.app/e/e1",
      "https://example.com/x",
    ]);
    expect(
      messageParts(text)
        .map((p) => p.text)
        .join(""),
    ).toBe(text);
    expect(messageParts("Ingen lenke her")).toEqual([
      { text: "Ingen lenke her" },
    ]);
  });

  it("a ThirdPlace link opens its page in the app", () => {
    expect(inAppPath("thirdplace.app/e/e1")).toBe("/e/e1");
    expect(inAppPath("https://www.thirdplace.app/place/p1")).toBe("/place/p1");
    expect(inAppPath("https://example.com/x")).toBeNull();
    openMessageLink("thirdplace.app/e/e1");
    expect(mockPush).toHaveBeenLastCalledWith("/e/e1");
  });
});

describe("a direct message's members (item 1)", () => {
  it("are the person it is with, then you, with no roles", () => {
    const dm = chatById("c2")!;
    const members = membersOf(dm, { name: "Ola Nordmann", avatar: null });
    expect(members.map((m) => m.person.id)).toEqual([dm.personId, "me"]);
    expect(members.every((m) => m.role === undefined)).toBe(true);
  });
});

describe("Rapporter (items 27, 30)", () => {
  it("names what is reported, and «Annet» asks for an optional line", () => {
    render(<ReportSheet target="meldingen fra Anna" onClose={() => {}} />, {
      wrapper,
    });
    expect(screen.getByText("Rapporter meldingen fra Anna")).toBeTruthy();
    expect(screen.queryByText("Fortell oss mer (valgfritt)")).toBeNull();
    fireEvent.press(screen.getByText("Annet"));
    expect(screen.getByText("Fortell oss mer (valgfritt)")).toBeTruthy();
    expect(screen.getAllByRole("radio", { checked: true }).length).toBe(1);
  });
});

describe("Søk brukere (item 81)", () => {
  it("keeps several picks and hands them back with «Ferdig (n)»", () => {
    const onDone = jest.fn<(picked: MockPerson[]) => void>();
    render(
      <UserSearch onDone={onDone} onClose={() => {}} title="Søk brukere" />,
      { wrapper },
    );
    const [a, b] = people;
    fireEvent.changeText(
      screen.getByPlaceholderText("Navn eller brukernavn …"),
      a!.name,
    );
    fireEvent.press(screen.getByLabelText(`${a!.name}, ${a!.handle}`));
    fireEvent.changeText(
      screen.getByPlaceholderText("Navn eller brukernavn …"),
      b!.name,
    );
    fireEvent.press(screen.getByLabelText(`${b!.name}, ${b!.handle}`));
    expect(screen.getByLabelText(`Fjern ${a!.name}`)).toBeTruthy();
    expect(onDone).not.toHaveBeenCalled();
    fireEvent.press(screen.getByText("Ferdig (2)"));
    expect(onDone.mock.calls[0]![0].map((p) => p.id)).toEqual([a!.id, b!.id]);
  });
});

describe("Velg sted (item 22)", () => {
  it("marks the place picked before, and finds more than eight", () => {
    const place = places[0]!;
    render(
      <PlacePicker value={place.id} onPick={() => {}} onClose={() => {}} />,
      { wrapper },
    );
    // Unfiltered, the list shows past the old cut at eight.
    expect(screen.getAllByRole("radio").length).toBeGreaterThan(8);
    fireEvent.changeText(
      screen.getByPlaceholderText("Søk etter sted …"),
      place.name,
    );
    const checked = screen.getAllByRole("radio", { checked: true });
    expect(checked).toHaveLength(1);
  });
});

describe("the chat list row (items 82, 83)", () => {
  it("says when a chat is muted and shows a draft as «Utkast: …»", () => {
    const chat = chatById("c1")!;
    act(() => {
      toggleMutedChat(chat.id);
      setChatDraft(chat.id, "Ses kl. 18");
    });
    render(<ChatRow chat={chat} onPress={() => {}} />, { wrapper });
    expect(screen.getByText("Utkast: Ses kl. 18")).toBeTruthy();
    expect(
      screen.getByLabelText(
        new RegExp(`^${chat.name}, Utkast: Ses kl\\. 18, .*, dempet$`),
      ),
    ).toBeTruthy();
  });
});

describe("a blocked person's page (item 20)", () => {
  it("says Blokkert and offers «Opphev blokkering» in place of Følg", () => {
    jest.useFakeTimers();
    const maria = people.find((p) => p.id === "u1")!;
    act(() => {
      blockPerson("u1", maria.name);
    });
    render(<PersonScreen />, { wrapper });
    expect(screen.getByText("Blokkert")).toBeTruthy();
    expect(screen.queryByText("Melding")).toBeNull();
    fireEvent.press(screen.getByText("Opphev blokkering"));
    act(() => {
      jest.runAllTimers();
    });
    expect(screen.queryByText("Blokkert")).toBeNull();
    expect(screen.getByText("Melding")).toBeTruthy();
  });
});
