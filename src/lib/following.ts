import { createStore, useStore } from "zustand";

import { people, type MockPerson } from "@/fixtures";
import { graphFollowers, graphFollowing } from "@/lib/followGraph";
import { onNewAccount, viewer, keepWithAccount } from "@/lib/newAccount";

// Who the viewer follows (Oppdag folk, the person page, Følgere / Følger and
// Venner share it). It starts from the fixture list `profile.followingIds`
// and keeps the follows made this session. In memory like the other demo
// stores: the social graph is contract-blocked (BLOCKED_CONTRACT_GAP), a
// reload restores the fixture list.
// Followers the viewer removed (Varsler's «…» Fjern følger, user 2026-11-27)
// drop out of `profile.followerIds` for the session.
type FollowState = {
  following: ReadonlySet<string>;
  removed: ReadonlySet<string>;
};
const seed = (): FollowState => ({
  following: new Set(viewer().followingIds),
  removed: new Set(),
});

const store = createStore<FollowState>(() => seed());
// A new account follows no one and has no followers (0637).
onNewAccount(() => store.setState(seed()));
const selectFollowing = (s: FollowState) => s.following;
const selectRemoved = (s: FollowState) => s.removed;

export function toggleFollow(id: string) {
  const next = new Set(store.getState().following);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  store.setState({ following: next });
}

/** Fjern følger: the person no longer follows the viewer. */
export function removeFollower(id: string) {
  const next = new Set(store.getState().removed);
  next.add(id);
  store.setState({ removed: next });
}

/** Logout and tests: back to the fixture list. */
export function resetFollowing() {
  store.setState(seed());
}

export function useFollowing(): ReadonlySet<string> {
  return useStore(store, selectFollowing);
}

/** Re-renders when a follower is removed. */
export function useRemovedFollowers(): ReadonlySet<string> {
  return useStore(store, selectRemoved);
}

/** Whether the person follows the viewer now. */
export function isFollower(id: string): boolean {
  return viewer().followerIds.includes(id) && !store.getState().removed.has(id);
}

const inPeopleOrder = (ids: (id: string) => boolean): MockPerson[] =>
  people.filter((p) => ids(p.id));

/** People who follow the viewer (fixture list, less those removed). */
export function followerPeople(): MockPerson[] {
  return inPeopleOrder(isFollower);
}

/** People the viewer follows now. */
export function followedPeople(set: ReadonlySet<string>): MockPerson[] {
  return inPeopleOrder((id) => set.has(id));
}

/** Venner: following each other. */
export function friendPeople(set: ReadonlySet<string>): MockPerson[] {
  return inPeopleOrder((id) => set.has(id) && isFollower(id));
}

/** Profil's Følgere / Følger / Venner, counted from the lists. */
export function useProfileCounts(): {
  followers: number;
  following: number;
  friends: number;
} {
  const set = useFollowing();
  useRemovedFollowers();
  return {
    followers: followerPeople().length,
    following: followedPeople(set).length,
    friends: friendPeople(set).length,
  };
}

/** Someone else's Følgere / Følger / Venner (user 2026-12-18: people see
 *  each other's): the fixture graph (src/lib/followGraph.ts) plus you, when
 *  you follow them or they follow you. */
export type PersonFollows = {
  followers: MockPerson[];
  following: MockPerson[];
  friends: MockPerson[];
  /** You follow them (you are in their Følgere). */
  youFollow: boolean;
  /** They follow you (you are in their Følger). */
  followsYou: boolean;
};

export function personFollows(
  id: string,
  set: ReadonlySet<string>,
): PersonFollows {
  const followers = graphFollowers(id);
  const following = graphFollowing(id);
  const back = new Set(followers.map((p) => p.id));
  return {
    followers,
    following,
    friends: following.filter((p) => back.has(p.id)),
    youFollow: set.has(id),
    followsYou: isFollower(id),
  };
}

/** The counts on someone's page, you included. */
export function usePersonCounts(id: string): {
  followers: number;
  following: number;
  friends: number;
} {
  const set = useFollowing();
  useRemovedFollowers();
  const f = personFollows(id, set);
  const you = (on: boolean) => (on ? 1 : 0);
  return {
    followers: f.followers.length + you(f.youFollow),
    following: f.following.length + you(f.followsYou),
    friends: f.friends.length + you(f.youFollow && f.followsYou),
  };
}

// Kept with a new account across Logg ut (R1, src/lib/newAccount.ts).
keepWithAccount(
  "following",
  () => store.getState(),
  (s) => store.setState(s, true),
);
