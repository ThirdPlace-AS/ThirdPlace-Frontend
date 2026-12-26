import { afterEach, describe, expect, it } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";

import { chats, MOCK_NOTIFICATIONS, profile } from "@/fixtures";
import {
  resetNotificationReads,
  useNotificationReads,
} from "@/hooks/useNotificationReads";
import { followerPeople, resetFollowing, useFollowing } from "@/lib/following";
import { isMember, joinChat, resetJoinedChats } from "@/lib/joinedChats";
import {
  isNewAccount,
  markNewAccount,
  resetNewAccount,
  viewer,
} from "@/lib/newAccount";
import { blockedCount, getBlockedForTest, resetBlocked } from "@/lib/blocked";
import { getMyProfile, publicMeta, resetMyProfile } from "@/lib/myProfile";
import { markAccountCreated, resetSignupProgress } from "@/lib/signupProgress";

// Onboarding review 2026-11-29 (0637): a brand-new account showed the demo
// person's followers, plans, hosted experiences, chats and notices. A new
// account starts empty; Logg inn keeps the demo world.

afterEach(() => {
  resetNewAccount();
  resetFollowing();
  resetNotificationReads();
  resetJoinedChats();
  resetSignupProgress();
  resetMyProfile();
  resetBlocked();
});

describe("new account (0637)", () => {
  it("a returning person keeps the demo world", () => {
    expect(isNewAccount()).toBe(false);
    expect(viewer().plans).toBe(profile.plans);
    expect(followerPeople().length).toBeGreaterThan(0);
  });

  it("creating the account starts it empty", () => {
    markAccountCreated();
    expect(isNewAccount()).toBe(true);
    const v = viewer();
    expect(v.followerIds).toEqual([]);
    expect(v.plans).toEqual([]);
    expect(v.activity).toEqual([]);
    expect(v.visited).toEqual([]);
    expect(v.reviews).toEqual([]);
    expect(followerPeople()).toEqual([]);
    const { result } = renderHook(() => useFollowing());
    expect(result.current.size).toBe(0);
  });

  it("a new account has none of the demo person's photo, handle or blocks (review 2026-12-19)", () => {
    expect(getMyProfile().avatar).not.toBeNull();
    expect(blockedCount(getBlockedForTest())).toBeGreaterThan(0);
    markAccountCreated();
    const me = getMyProfile();
    expect(me.avatar).toBeNull();
    expect(me.cover).toBeNull();
    expect(me.socials).toEqual({});
    expect(publicMeta(me)).toBe("");
    expect(publicMeta()).not.toBe(profile.handle);
    expect(getBlockedForTest()).toEqual([]);
  });

  it("a new account is in no demo chat, only the ones it joins", () => {
    const demoMember = chats.find((c) => c.member !== false)!;
    expect(isMember(demoMember, new Set())).toBe(true);
    act(() => markNewAccount());
    expect(isMember(demoMember, new Set())).toBe(false);
    act(() => joinChat(demoMember.id));
    expect(isMember(demoMember, new Set([demoMember.id]))).toBe(true);
  });

  it("a new account has no notices and no bell count", () => {
    const { result } = renderHook(() => useNotificationReads());
    expect(MOCK_NOTIFICATIONS.length).toBeGreaterThan(0);
    act(() => markNewAccount());
    expect(result.current.items).toEqual([]);
    expect(result.current.unread).toBe(0);
  });
});

describe("a new business has no demo listings (0642)", () => {
  it("Mine listings and the hub's waitlist start empty", () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { myListingEntries } = require("@/fixtures/created");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { hubToday } = require("@/features/workspace/hubToday");
    expect(myListingEntries().length).toBeGreaterThan(0);
    markNewAccount();
    expect(myListingEntries()).toEqual([]);
    expect(hubToday([], new Date()).waiting).toBe(0);
  });
});

describe("a new account has no archived demo chats (0643)", () => {
  it("the demo's archived chat counts only for the returning person", () => {
    const archived = chats.filter((c) => c.status === "archived");
    expect(archived.some((c) => isMember(c, new Set()))).toBe(true);
    markNewAccount();
    expect(archived.some((c) => isMember(c, new Set()))).toBe(false);
  });
});
