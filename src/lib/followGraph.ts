import { experiences, people, type MockPerson } from "@/fixtures";
import { interestForLabel } from "@/fixtures/catalog/interests";

// Who follows whom among the fixture people (user 2026-12-18: «The users
// should be able to see each others followers and following»). MOCK, like
// the rest of the social graph (BLOCKED_CONTRACT_GAP: no follow backend):
// a few hand-written follows between the eight hand-written people, and
// everyone follows the hosts of the interests they picked. The viewer's own
// follows are not in here: src/lib/following.ts adds them from its store.

/** MOCK hand-written follows: who each of u1–u8 follows. */
const HAND_WRITTEN: Readonly<Record<string, readonly string[]>> = {
  u1: ["u2", "u4", "u8"],
  u2: ["u1", "u5"],
  u3: ["u4", "u6", "u7"],
  u4: ["u3", "u6"],
  u5: ["u2", "u7"],
  u6: ["u3", "u4", "u7"],
  u7: ["u5", "u6"],
  u8: ["u1"],
};

type Graph = {
  following: Map<string, Set<string>>;
  followers: Map<string, Set<string>>;
};

let cache: { size: number; graph: Graph } | null = null;

function build(): Graph {
  // Who hosts something in each interest.
  const hostsOf = new Map<string, Set<string>>();
  for (const e of experiences) {
    const { hostId, interestId } = e;
    if (!hostId || !interestId) continue;
    const set = hostsOf.get(interestId) ?? new Set<string>();
    set.add(hostId);
    hostsOf.set(interestId, set);
  }
  const known = new Set(people.map((p) => p.id));
  const following = new Map<string, Set<string>>();
  const followers = new Map<string, Set<string>>();
  const add = (from: string, to: string) => {
    if (from === to || !known.has(to)) return;
    if (!following.has(from)) following.set(from, new Set());
    if (!followers.has(to)) followers.set(to, new Set());
    following.get(from)!.add(to);
    followers.get(to)!.add(from);
  };
  for (const p of people) {
    for (const to of HAND_WRITTEN[p.id] ?? []) add(p.id, to);
    for (const label of p.interests) {
      const id = interestForLabel(label)?.id;
      for (const host of (id && hostsOf.get(id)) || []) add(p.id, host);
    }
  }
  return { following, followers };
}

function graph(): Graph {
  const size = people.length + experiences.length;
  if (!cache || cache.size !== size) cache = { size, graph: build() };
  return cache.graph;
}

const inPeopleOrder = (ids: ReadonlySet<string> | undefined): MockPerson[] =>
  ids ? people.filter((p) => ids.has(p.id)) : [];

/** The fixture people who follow `id`. */
export function graphFollowers(id: string): MockPerson[] {
  return inPeopleOrder(graph().followers.get(id));
}

/** The fixture people `id` follows. */
export function graphFollowing(id: string): MockPerson[] {
  return inPeopleOrder(graph().following.get(id));
}
