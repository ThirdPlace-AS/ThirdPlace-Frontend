// Phone review 2026-12-15 fixes (0781–0786): plans, chat joins, the parked
// new account, a new account's chat history and the start-time helpers.
import { afterEach, describe, expect, it } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";

import {
  resetExperienceJoins,
  useExperienceJoin,
} from "@/components/map/hooks/useExperienceJoin";
import {
  formatClock,
  nextQuarter,
  parseClock,
} from "@/components/pickers/TimeSteppers";
import { messagesForChat, people, profile } from "@/fixtures";
import { chatMessagesFor, resetThreads } from "@/lib/chatThreads";
import {
  isMember,
  joinChat,
  resetJoinedChats,
  useJoinedChats,
} from "@/lib/joinedChats";
import { getMyProfile, resetMyProfile, updateMyProfile } from "@/lib/myProfile";
import {
  HOSTING_NOTE,
  JOINED_NOTE,
  mergePlans,
  useMyPlans,
  WAITLIST_NOTE,
} from "@/lib/myPlans";
import {
  isNewAccount,
  parkNewAccount,
  resetNewAccount,
  resetParkedAccounts,
  restoreParkedAccount,
} from "@/lib/newAccount";
import { markAccountCreated, resetSignupProgress } from "@/lib/signupProgress";

afterEach(() => {
  resetNewAccount();
  resetParkedAccounts();
  resetExperienceJoins();
  resetJoinedChats();
  resetThreads();
  resetMyProfile();
  resetSignupProgress();
});

describe("J1: Mine planer (0782)", () => {
  it("lays session joins over the account's plans, hosted first", () => {
    const merged = mergePlans(
      [
        { experienceId: "a", state: "upcoming", note: "x" },
        { experienceId: "b", state: "past", note: "y" },
        { experienceId: "c", state: "upcoming", note: "z" },
      ],
      { a: "waitlisted", b: "joined", c: "none", d: "joined" },
      ["h"],
    );
    expect(merged).toEqual([
      { experienceId: "h", state: "upcoming", note: HOSTING_NOTE },
      { experienceId: "a", state: "waitlisted", note: WAITLIST_NOTE },
      // History stays as it was; a left plan goes.
      { experienceId: "b", state: "past", note: "y" },
      { experienceId: "d", state: "upcoming", note: JOINED_NOTE },
    ]);
  });

  it("a new account's «Bli med» shows up in its plans", () => {
    markAccountCreated();
    const join = renderHook(() => useExperienceJoin("e1", "none"));
    const plans = renderHook(() => useMyPlans());
    expect(plans.result.current).toEqual([]);
    act(() => join.result.current[1]("joined"));
    expect(plans.result.current).toEqual([
      { experienceId: "e1", state: "upcoming", note: JOINED_NOTE },
    ]);
  });

  it("the demo person keeps their own plans", () => {
    const plans = renderHook(() => useMyPlans());
    expect(plans.result.current.length).toBe(profile.plans.length);
  });
});

describe("R1: a new account comes back on Logg inn (0781)", () => {
  it("parks on Logg ut and restores for the same e-mail", () => {
    markAccountCreated();
    updateMyProfile({ name: "Testperson" });
    joinChat("c1");
    parkNewAccount("Ny@Example.test");

    // Logg ut resets the stores.
    resetNewAccount();
    resetMyProfile();
    resetJoinedChats();
    expect(isNewAccount()).toBe(false);

    expect(restoreParkedAccount("someone-else@example.test")).toBe(false);
    expect(isNewAccount()).toBe(false);

    expect(restoreParkedAccount(" ny@example.test ")).toBe(true);
    expect(isNewAccount()).toBe(true);
    expect(getMyProfile().name).toBe("Testperson");
    const joined = renderHook(() => useJoinedChats()).result.current;
    expect(isMember({ id: "c1" }, joined)).toBe(true);
  });

  it("parks nothing for the demo person", () => {
    parkNewAccount("demo@example.test");
    expect(restoreParkedAccount("demo@example.test")).toBe(false);
  });
});

describe("C2: a new account's chat history (0786)", () => {
  it("never shows the demo person's lines as its own", () => {
    expect(chatMessagesFor("c1").some((m) => m.mine)).toBe(true);
    markAccountCreated();
    const seen = chatMessagesFor("c1");
    expect(seen).toHaveLength(messagesForChat("c1").length);
    expect(seen.some((m) => m.mine)).toBe(false);
    const others = new Set(
      messagesForChat("c1")
        .filter((m) => !m.mine)
        .map((m) => m.author),
    );
    const moved = seen.filter(
      (m, i) => messagesForChat("c1")[i]!.mine && !m.mine,
    );
    expect(moved.length).toBeGreaterThan(0);
    // One made-up name, not a member already in the chat.
    const author = moved[0]!.author;
    expect(moved.every((m) => m.author === author)).toBe(true);
    expect(others.has(author)).toBe(false);
    expect(people.some((p) => p.name.split(" ")[0] === author)).toBe(false);
  });
});

describe("A2: start time in 15-minute steps (0785)", () => {
  it("parses, formats and wraps", () => {
    expect(parseClock("18:45")).toBe(18 * 60 + 45);
    expect(formatClock(-15)).toBe("23:45");
    expect(formatClock(24 * 60 + 30)).toBe("00:30");
    expect(nextQuarter("18:00")).toBe("18:15");
    expect(nextQuarter("18:10")).toBe("18:15");
    expect(nextQuarter(null)).toBe("19:15");
  });
});
