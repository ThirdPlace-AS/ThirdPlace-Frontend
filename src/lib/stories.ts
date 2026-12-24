import { createStore, useStore } from "zustand";

import {
  communityById,
  experienceById,
  enterpriseById,
  groupById,
  people,
  personById,
  placeById,
  type MockPerson,
} from "@/fixtures";
import {
  accountLogo,
  coverForPlace,
  libImage,
  libThumb,
} from "@/fixtures/images";
import { onNewAccount, keepWithAccount } from "@/lib/newAccount";

import type { PhotoSource } from "@/fixtures/photoSource";
// Stories (user 2026-12-18): a photo or video with a short line of text and,
// if you want, a place or experience it was taken at. A story shows for 24
// hours, then it is gone unless its owner pinned it to a highlight on their
// profile (user's answer «24 h, highlights keep»). Rings show on person
// pages, on top of the Chat tab (you and the people you follow) and on a
// place's or experience's page (stories tagged there).
// Not only people (user 2026-12-19: «also businesses, organizations,
// communities, groups, enterprises»): a business or an organisation (a
// Forening, Klubb, Lag or Frivillig gruppe, the app's communities) posts as
// its place page, `place.<id>`, a group as itself, `group.<id>`, and an
// enterprise as its own page, `enterprise.<id>` (2026-12-19).
// BLOCKED_CONTRACT_GAP: the spec has no stories entity, no media upload and
// no story feed. Everything here is MOCK and in memory: a story you post is a
// file on your phone that stays on the phone, the fixture stories below are
// bundled photos, and a reload brings the fixtures back.

/** Who a story belongs to: a person id from `people`, ME, a business's or
 *  an organisation's place (`placeOwner`) or a group (`groupOwner`). A dot,
 *  not a colon: a colon in a viewer key means "tagged at". */
export const ME = "me";
export const placeOwner = (placeId: string) => `place.${placeId}`;
export const groupOwner = (groupId: string) => `group.${groupId}`;
export const enterpriseOwner = (enterpriseId: string) =>
  `enterprise.${enterpriseId}`;
/** A community (Fellesskap) posts as its own page (2026-12-19). */
export const communityOwner = (communityId: string) =>
  `community.${communityId}`;

/** Hours a story shows for (the user's rule, 2026-12-18). */
export const STORY_HOURS = 24;
const HOUR = 3_600_000;
const STORY_MS = STORY_HOURS * HOUR;

export type StoryMedia =
  | { kind: "photo"; source: PhotoSource }
  | { kind: "video"; uri: string };

/** What a story was taken at; its chip opens that page. */
export type StoryTag = { kind: "place" | "experience"; id: string };

export type Story = {
  id: string;
  ownerId: string;
  media: StoryMedia;
  text?: string;
  tag?: StoryTag;
  postedAt: number;
  /** Set when you posted it as a page (a business you run or a group
   *  you are in), so you can delete what you put up and nothing else. */
  postedBy?: typeof ME;
};

export type Highlight = {
  id: string;
  ownerId: string;
  title: string;
  storyIds: readonly string[];
};

type StoriesState = {
  stories: readonly Story[];
  highlights: readonly Highlight[];
  seen: ReadonlySet<string>;
};

// MOCK: a few of the hand-written people posted in the last hours, some at
// fixture places and experiences. Ages are hours before the app started.
type Seed = Omit<Story, "postedAt" | "id"> & { hoursAgo: number };
const photo = (key: Parameters<typeof libImage>[0]): StoryMedia => ({
  kind: "photo",
  source: libImage(key),
});
const SEEDS: readonly Seed[] = [
  {
    ownerId: "u1",
    media: photo("kaffe-2"),
    text: "Første kopp i dag",
    tag: { kind: "place", id: "p1" },
    hoursAgo: 2,
  },
  { ownerId: "u1", media: photo("kaffe-4"), hoursAgo: 1 },
  {
    ownerId: "u3",
    media: photo("brettspill-2"),
    text: "Hvem blir med neste gang?",
    tag: { kind: "place", id: "p2" },
    hoursAgo: 5,
  },
  { ownerId: "u4", media: photo("jazz-2"), text: "For en kveld", hoursAgo: 9 },
  {
    ownerId: "u4",
    media: photo("jazz-4"),
    tag: { kind: "experience", id: "e1" },
    hoursAgo: 8,
  },
  {
    ownerId: "u5",
    media: photo("fotografi-3"),
    text: "Lyset i dag!",
    hoursAgo: 3,
  },
  {
    ownerId: "u2",
    media: photo("kaffe-5"),
    tag: { kind: "place", id: "p1" },
    hoursAgo: 6,
  },
  {
    ownerId: "u6",
    media: photo("kunst-2"),
    text: "Ny utstilling",
    hoursAgo: 12,
  },
  // A business (Oslo Kaffebar), an organisation (Akerselva Vandring, a
  // Forening) and two groups posting as themselves.
  {
    ownerId: placeOwner("p1"),
    media: photo("bakst-2"),
    text: "Rett fra ovnen",
    tag: { kind: "place", id: "p1" },
    hoursAgo: 4,
  },
  { ownerId: placeOwner("p1"), media: photo("kaffe-6"), hoursAgo: 2 },
  {
    ownerId: placeOwner("p5"),
    media: photo("friluftsliv-2"),
    text: "Søndagstur langs elva",
    tag: { kind: "place", id: "p5" },
    hoursAgo: 7,
  },
  {
    ownerId: communityOwner("cm1"),
    media: photo("kaffe-2"),
    text: "Nabokaffe på lørdag",
    hoursAgo: 4,
  },
  {
    ownerId: enterpriseOwner("en1"),
    media: photo("kaffe-3"),
    text: "Fire steder, én gjeng",
    hoursAgo: 5,
  },
  {
    ownerId: groupOwner("g1"),
    media: photo("kaffe-1"),
    text: "Dagens kopp",
    hoursAgo: 3,
  },
  {
    ownerId: groupOwner("g2"),
    media: photo("litteratur-2"),
    text: "Ny bok på bordet",
    hoursAgo: 10,
  },
];

// MOCK highlights: stories kept past their 24 hours.
type OldSeed = Omit<Story, "postedAt" | "id"> & { daysAgo: number };
const OLD: readonly (OldSeed & { highlight: string })[] = [
  {
    ownerId: "u1",
    media: photo("kaffe-1"),
    text: "Favorittstedet",
    daysAgo: 12,
    highlight: "Kaffe",
  },
  { ownerId: "u1", media: photo("kaffe-3"), daysAgo: 20, highlight: "Kaffe" },
  {
    ownerId: "u1",
    media: photo("bading-2"),
    text: "Morgenbad",
    daysAgo: 40,
    highlight: "Sommer",
  },
  {
    ownerId: "u3",
    media: photo("brettspill-4"),
    daysAgo: 30,
    highlight: "Spillkvelder",
  },
  // The fixture account's own (user 2026-12-19: Profil shows its
  // highlights too); a new account starts without them (onNewAccount).
  {
    ownerId: ME,
    media: photo("fotografi-1"),
    text: "Fotowalk",
    daysAgo: 9,
    highlight: "Fotowalk",
  },
  {
    ownerId: ME,
    media: photo("fotografi-5"),
    daysAgo: 16,
    highlight: "Fotowalk",
  },
  { ownerId: ME, media: photo("kaffe-5"), daysAgo: 25, highlight: "Kaffe" },
];

let counter = 0;
const nextId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${++counter}`;

function seed(start = Date.now()): StoriesState {
  const stories: Story[] = SEEDS.map(({ hoursAgo, ...s }, i) => ({
    ...s,
    id: `s-seed-${i}`,
    postedAt: start - hoursAgo * HOUR,
  }));
  const highlights = new Map<string, Highlight>();
  OLD.forEach(({ daysAgo, highlight, ...s }, i) => {
    const id = `s-old-${i}`;
    stories.push({ ...s, id, postedAt: start - daysAgo * 24 * HOUR });
    const key = `${s.ownerId}:${highlight}`;
    const h = highlights.get(key);
    highlights.set(key, {
      id: h?.id ?? `h-${s.ownerId}-${highlights.size}`,
      ownerId: s.ownerId,
      title: highlight,
      storyIds: [...(h?.storyIds ?? []), id],
    });
  });
  return { stories, highlights: [...highlights.values()], seen: new Set() };
}

// Only the fixture people's stories; your own start empty.
const store = createStore<StoriesState>(() => seed());
// A new account has posted nothing and seen nothing (0637); the people it
// follows still have theirs.
onNewAccount(() =>
  store.setState(({ stories, highlights }) => ({
    stories: stories.filter((s) => s.ownerId !== ME),
    highlights: highlights.filter((h) => h.ownerId !== ME),
    seen: new Set(),
  })),
);
keepWithAccount(
  "stories",
  () => store.getState(),
  (s) => store.setState(s, true),
);

/** Logout and tests: back to the fixture stories. `start` fixes the clock. */
export function resetStories(start?: number) {
  store.setState(seed(start), true);
}

/** Whether a story is still within its 24 hours. */
export function isLive(story: Pick<Story, "postedAt">, now = Date.now()) {
  return now - story.postedAt < STORY_MS;
}

/** «2 t», «35 min», «nå»: how long ago, short, as the viewer's header says it. */
export function postedAgo(postedAt: number, now = Date.now()): string {
  const min = Math.max(0, Math.floor((now - postedAt) / 60_000));
  if (min < 1) return "nå";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} t`;
  const d = Math.floor(h / 24);
  return d === 1 ? "1 dag" : `${d} dager`;
}

/** How long your own story still shows: «Vises i 21 t til». */
export function timeLeft(postedAt: number, now = Date.now()): string {
  const left = Math.max(0, postedAt + STORY_MS - now);
  const h = Math.floor(left / HOUR);
  if (h >= 1) return `Vises i ${h} t til`;
  return `Vises i ${Math.max(1, Math.ceil(left / 60_000))} min til`;
}

// ── Reading ────────────────────────────────────────────────────────────

const selectState = (s: StoriesState) => s;
export function useStoriesState(): StoriesState {
  return useStore(store, selectState);
}

/** An owner's live stories (a person's, a place's or a group's), oldest
 *  first (the order they play in). */
export function liveStoriesOf(
  state: StoriesState,
  ownerId: string,
  now = Date.now(),
): Story[] {
  return state.stories
    .filter((s) => s.ownerId === ownerId && isLive(s, now))
    .sort((a, b) => a.postedAt - b.postedAt);
}

/** Live stories tagged at a place or an experience, oldest first. */
export function liveStoriesAt(
  state: StoriesState,
  tag: StoryTag,
  now = Date.now(),
): Story[] {
  return state.stories
    .filter(
      (s) => s.tag?.kind === tag.kind && s.tag.id === tag.id && isLive(s, now),
    )
    .sort((a, b) => a.postedAt - b.postedAt);
}

export function highlightsOf(
  state: StoriesState,
  ownerId: string,
): Highlight[] {
  return state.highlights.filter((h) => h.ownerId === ownerId);
}

export function storiesOfHighlight(
  state: StoriesState,
  highlightId: string,
): Story[] {
  const h = state.highlights.find((x) => x.id === highlightId);
  if (!h) return [];
  const byId = new Map(state.stories.map((s) => [s.id, s]));
  return h.storyIds.flatMap((id) => byId.get(id) ?? []);
}

/** The ring's state: none (no live story), new (one not seen yet) or seen. */
export type RingState = "none" | "new" | "seen";
export function ringOf(
  stories: readonly Story[],
  seen: ReadonlySet<string>,
): RingState {
  if (stories.length === 0) return "none";
  return stories.some((s) => !seen.has(s.id)) ? "new" : "seen";
}

/** The Chat tab's row: the people you follow with a live story, unseen
 *  first, then the rest; each in `people` order. */
export function storyRowPeople(
  state: StoriesState,
  following: ReadonlySet<string>,
  now = Date.now(),
): { person: MockPerson; ring: RingState }[] {
  const rows = people
    .filter((p) => following.has(p.id))
    .map((person) => ({
      person,
      ring: ringOf(liveStoriesOf(state, person.id, now), state.seen),
    }))
    .filter((r) => r.ring !== "none");
  return [
    ...rows.filter((r) => r.ring === "new"),
    ...rows.filter((r) => r.ring === "seen"),
  ];
}

/** The name a story's chip shows for its tag, or null when it is unknown. */
export function tagLabel(tag: StoryTag): string | null {
  return tag.kind === "place"
    ? (placeById(tag.id)?.name ?? null)
    : (experienceById(tag.id)?.title ?? null);
}

/** Who posted, for the viewer's header and the rings: a person, a place
 *  (a business or an organisation) or a group, with its name, small photo
 *  and page. ME is resolved by the caller from the profile store. */
export type StoryOwnerInfo = {
  kind: "person" | "place" | "group" | "enterprise" | "community";
  id: string;
  name: string;
  photo?: PhotoSource;
  href: string;
};
export function storyOwner(ownerId: string): StoryOwnerInfo | undefined {
  if (ownerId === ME) return undefined;
  if (ownerId.startsWith("place.")) {
    const place = placeById(ownerId.slice(6));
    return place
      ? {
          kind: "place",
          id: place.id,
          name: place.name,
          photo: libThumb(coverForPlace(place)),
          href: `/place/${place.id}`,
        }
      : undefined;
  }
  if (ownerId.startsWith("group.")) {
    const group = groupById(ownerId.slice(6));
    return group
      ? {
          kind: "group",
          id: group.id,
          name: group.name,
          photo: libThumb(group.cover),
          href: `/group/${group.id}`,
        }
      : undefined;
  }
  if (ownerId.startsWith("enterprise.")) {
    const ent = enterpriseById(ownerId.slice(11));
    // Its own logo (2026-12-19); without one, the initials (Avatar).
    return ent
      ? {
          kind: "enterprise",
          id: ent.id,
          name: ent.name,
          photo: accountLogo(ent.id),
          href: `/enterprise/${ent.id}`,
        }
      : undefined;
  }
  if (ownerId.startsWith("community.")) {
    const com = communityById(ownerId.slice(10));
    return com
      ? {
          kind: "community",
          id: com.id,
          name: com.name,
          photo: accountLogo(com.id),
          href: `/community/${com.id}`,
        }
      : undefined;
  }
  const person = personById(ownerId);
  return person
    ? {
        kind: "person",
        id: person.id,
        name: person.name,
        photo: libThumb(person.avatar),
        href: `/people/${person.id}`,
      }
    : undefined;
}

/** Groups you are in that have a story up, for the Chat tab's row after
 *  the people you follow; unseen first, each in the given order. */
export function storyRowGroups(
  state: StoriesState,
  groupIds: readonly string[],
  now = Date.now(),
): { ownerId: string; ring: RingState }[] {
  const rows = groupIds
    .map((id) => groupOwner(id))
    .map((ownerId) => ({
      ownerId,
      ring: ringOf(liveStoriesOf(state, ownerId, now), state.seen),
    }))
    .filter((r) => r.ring !== "none");
  return [
    ...rows.filter((r) => r.ring === "new"),
    ...rows.filter((r) => r.ring === "seen"),
  ];
}

// ── Writing ────────────────────────────────────────────────────────────

export function markSeen(id: string) {
  const { seen } = store.getState();
  if (seen.has(id)) return;
  store.setState({ seen: new Set(seen).add(id) });
}

/** Del: your story goes up now. Returns its id. */
export function postStory(input: {
  media: StoryMedia;
  text?: string;
  tag?: StoryTag;
  /** Who posts it: you (ME), or a page you run (`placeOwner` /
   *  `groupOwner`, checked by the composer's «Del som»). */
  ownerId?: string;
}): string {
  const text = input.text?.trim();
  const story: Story = {
    id: nextId("s"),
    ownerId: input.ownerId ?? ME,
    ...(input.ownerId && input.ownerId !== ME ? { postedBy: ME } : {}),
    media: input.media,
    text: text ? text : undefined,
    tag: input.tag,
    postedAt: Date.now(),
  };
  store.setState(({ stories, seen }) => ({
    stories: [...stories, story],
    // You have seen your own story.
    seen: new Set(seen).add(story.id),
  }));
  return story.id;
}

/** Slett: the story goes, and out of any highlight it was pinned to. */
export function deleteStory(id: string) {
  store.setState(({ stories, highlights }) => ({
    stories: stories.filter((s) => s.id !== id),
    highlights: highlights
      .map((h) => ({ ...h, storyIds: h.storyIds.filter((x) => x !== id) }))
      .filter((h) => h.storyIds.length > 0),
  }));
}

/** Fest til høydepunkt: keep the story on your profile past its 24 hours,
 *  in an existing highlight (by id) or a new one (by title). */
export function pinToHighlight(
  storyId: string,
  target: { highlightId: string } | { title: string },
): string {
  const { highlights } = store.getState();
  if ("highlightId" in target) {
    store.setState({
      highlights: highlights.map((h) =>
        h.id === target.highlightId && !h.storyIds.includes(storyId)
          ? { ...h, storyIds: [...h.storyIds, storyId] }
          : h,
      ),
    });
    return target.highlightId;
  }
  const h: Highlight = {
    id: nextId("h"),
    ownerId: ME,
    title: target.title.trim(),
    storyIds: [storyId],
  };
  store.setState({ highlights: [...highlights, h] });
  return h.id;
}

/** Fjern fra høydepunkt (controls review 2026-12-24, item 59): the story
 *  leaves every highlight it was pinned to; a highlight left empty goes.
 *  The story itself stays while its 24 hours last. */
export function unpinFromHighlights(storyId: string): void {
  store.setState(({ highlights }) => ({
    highlights: highlights
      .map((h) =>
        h.storyIds.includes(storyId)
          ? { ...h, storyIds: h.storyIds.filter((x) => x !== storyId) }
          : h,
      )
      .filter((h) => h.storyIds.length > 0),
  }));
}

/** Whether one of your stories is pinned to any highlight. */
export function isPinned(state: StoriesState, storyId: string): boolean {
  return state.highlights.some((h) => h.storyIds.includes(storyId));
}

export function getStoriesState(): StoriesState {
  return store.getState();
}

/** What the viewer plays for a route key: an owner's (a person, ME,
 *  `place.<id>`, `group.<id>`) live stories, `place:<id>` / `experience:<id>` for stories tagged there, or
 *  `highlight:<id>` for a kept highlight. */
export function storiesForKey(
  state: StoriesState,
  key: string,
  now = Date.now(),
): Story[] {
  const at = key.indexOf(":");
  const kind = at < 0 ? "person" : key.slice(0, at);
  const id = at < 0 ? key : key.slice(at + 1);
  if (kind === "highlight") return storiesOfHighlight(state, id);
  if (kind === "place" || kind === "experience")
    return liveStoriesAt(state, { kind, id }, now);
  return liveStoriesOf(state, id, now);
}

/** Where the viewer starts: the first story not seen yet, else the first
 *  (a highlight always from the start). */
export function startIndex(
  stories: readonly Story[],
  seen: ReadonlySet<string>,
  key: string,
): number {
  if (key.startsWith("highlight:")) return 0;
  const i = stories.findIndex((s) => !seen.has(s.id));
  return i < 0 ? 0 : i;
}
