// Things the viewer creates this session: groups, their group chats and
// published experiences from Legg til (Phase 12 H5b), and direct messages
// started from a person's page (Phase 13). They are registered into the
// in-memory fixture lists, so every existing lookup (groupById, chatById,
// experienceById, sessionsFor, the map adapter) finds them without a
// store-aware variant; `useCreatedVersion()` lets lists re-render when
// something is added. A reload clears them — persistence and publishing are
// contract-blocked (BLOCKED_CONTRACT_GAP); nothing is sent anywhere.
import { createStore, useStore } from "zustand";

import { media } from "@/theme/media";

import { interestForLabel, type InterestId } from "./catalog/interests";
import type { PhotoRef } from "./images";
import {
  businesses,
  chats,
  experiences,
  groups,
  invalidateFixtureIndexes,
  listings,
  myListingStates,
  AREAS,
  areaNameLabel,
  places,
  type CancellationOption,
  type DurationOption,
  type EnergyLevel,
  type ExperienceAccess,
  type ExperienceCategory,
  type ExperienceVibe,
  type MockChat,
  type MockChatAccess,
  type MockExperience,
  type MockGroup,
  type MockListing,
  type MockListingType,
  type RepeatOption,
  type TimeWindow,
} from "./index";
import { getMyProfile } from "@/lib/myProfile";
import { clockLabel } from "@/lib/format";
import { showClock } from "@/lib/dates";
import { isNewAccount, keepWithAccount, viewer } from "@/lib/newAccount";

import type { PhotoSource } from "@/fixtures/photoSource";
const viewerActivity = () => viewer().activity;

const store = createStore(() => ({ version: 0 }));
const selectVersion = (s: { version: number }) => s.version;
const createdIds = {
  businesses: new Set<string>(),
  groups: new Set<string>(),
  chats: new Set<string>(),
  experiences: new Set<string>(),
  listings: new Set<string>(),
};
let seq = 0;
// Places sent in from Legg til, newest first: Innleveringer lists them as
// Ventende (0464: the success screen pointed there, but the list was fixed).
const submittedPlaceNames: string[] = [];
// What each one said, in the same order (Add review 2026-12-15: only the
// name and area were kept, so the category, text, photos and details the
// person entered were dropped).
const submittedPlaceDetails: SubmittedPlace[] = [];

export type PlaceDetails = {
  category: string | null;
  about: string;
  photos: PhotoSource[];
  features: string[];
  season: string;
  /** The street address as typed, or "" (no geocoding). */
  street?: string;
};
export type SubmittedPlace = PlaceDetails & {
  name: string;
  area: string | null;
};

function bump() {
  invalidateFixtureIndexes();
  store.setState({ version: store.getState().version + 1 });
}

/** Changes whenever something is created (use it as a memo dependency). */
export function useCreatedVersion(): number {
  return useStore(store, selectVersion);
}

/** The experiences the viewer hosts: what they published this session
 *  (newest first), then Profil's "Arrangert" list. For "Start fra en
 *  tidligere opplevelse" in Legg til (Phase 16). */
export function hostedExperiences(): MockExperience[] {
  const ids = [
    ...[...createdIds.experiences].reverse(),
    ...viewerActivity()
      .filter((a) => a.role === "Arrangert")
      .map((a) => a.experienceId),
  ];
  return [...new Set(ids)]
    .map((id) => experiences.find((e) => e.id === id))
    .filter((e): e is MockExperience => !!e);
}

/** Whether the viewer hosts this experience: one they published in this
 *  session. Only the host sees Administrer (0464: it was on every page, and
 *  the creator saw Bli med on their own experience). Profil's "Arrangert"
 *  fixture rows are not counted: their pages name another host. */
export function isHostedByMe(id: string): boolean {
  return createdIds.experiences.has(id);
}

/** Whether this chat was started in this session (a new group, experience or
 *  direct message): only its creator is in it so far, nothing shared (0470). */
export function isCreatedChat(id: string): boolean {
  return createdIds.chats.has(id);
}

/** The signed-in person's Marketplace listings and their state. A new
 *  account has only what it published this session; the demo person's
 *  listings belong to the returning account (onboarding walk 2026-11-30,
 *  0642: a new business showed «6 på venteliste»). */
export function myListingEntries(): [string, string][] {
  const all = Object.entries(myListingStates) as [string, string][];
  return isNewAccount()
    ? all.filter(([id]) => createdIds.listings.has(id))
    : all;
}

/** Forget everything created this session (tests, and Logg ut: the next
 *  account starts without the last one's groups and experiences). */
export function resetCreated() {
  const drop = <T extends { id: string }>(list: T[], ids: Set<string>) => {
    for (let i = list.length - 1; i >= 0; i -= 1)
      if (ids.has(list[i]!.id)) list.splice(i, 1);
    ids.clear();
  };
  drop(groups, createdIds.groups);
  drop(chats, createdIds.chats);
  createdChatMembers.clear();
  for (const id of createdIds.listings) delete myListingStates[id];
  listingOwnPhotos.clear();
  drop(listings, createdIds.listings);
  drop(experiences, createdIds.experiences);
  drop(businesses, createdIds.businesses);
  businessExtras.clear();
  organization = null;
  submittedPlaceNames.length = 0;
  submittedPlaceDetails.length = 0;
  seq = 0;
  bump();
}

// A new account's groups, experiences, chats and listings come back with it
// on a later Logg inn (R1, src/lib/newAccount.ts): Logg ut parks them before
// resetCreated takes them out of the fixture lists.
keepWithAccount(
  "created",
  () => {
    const pick = <T extends { id: string }>(list: T[], ids: Set<string>) =>
      list.filter((x) => ids.has(x.id));
    return {
      businesses: pick(businesses, createdIds.businesses),
      groups: pick(groups, createdIds.groups),
      chats: pick(chats, createdIds.chats),
      experiences: pick(experiences, createdIds.experiences),
      listings: pick(listings, createdIds.listings),
      listingStates: Object.fromEntries(
        [...createdIds.listings].map((id) => [id, myListingStates[id]]),
      ),
      listingPhotos: Object.fromEntries(listingOwnPhotos),
      businessExtras: Object.fromEntries(businessExtras),
      organization,
      submitted: [...submittedPlaceNames],
      submittedDetails: [...submittedPlaceDetails],
      seq,
    };
  },
  (s) => {
    resetCreated();
    const put = <T extends { id: string }>(
      list: T[],
      items: T[],
      ids: Set<string>,
    ) => {
      for (const item of items) {
        list.push(item);
        ids.add(item.id);
      }
    };
    put(businesses, s.businesses, createdIds.businesses);
    put(groups, s.groups, createdIds.groups);
    put(chats, s.chats, createdIds.chats);
    put(experiences, s.experiences, createdIds.experiences);
    put(listings, s.listings, createdIds.listings);
    Object.assign(myListingStates, s.listingStates);
    for (const [id, uris] of Object.entries(s.listingPhotos ?? {}))
      listingOwnPhotos.set(id, uris);
    for (const [id, extras] of Object.entries(s.businessExtras ?? {}))
      businessExtras.set(id, extras);
    organization = s.organization;
    submittedPlaceNames.push(...s.submitted);
    submittedPlaceDetails.push(...s.submittedDetails);
    seq = s.seq;
    bump();
  },
);

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "TP";

/** The viewer as a host label: "Ola Nordmann" → "Ola N.". */
const hostLabel = (name: string) => {
  const [first, last] = name.trim().split(/\s+/);
  return last ? `${first} ${last[0]}.` : (first ?? name);
};

/** Sends a place in for review from Legg til: "Navn, Område". It is not on
 *  the map; Innleveringer shows it as Ventende. */
export function submitPlace(
  name: string,
  area: string | null,
  details?: PlaceDetails,
) {
  const title = name.trim();
  submittedPlaceNames.unshift(area ? `${title}, ${area}` : title);
  submittedPlaceDetails.unshift({
    name: title,
    area,
    category: details?.category ?? null,
    about: details?.about.trim() ?? "",
    photos: details?.photos ?? [],
    features: details?.features ?? [],
    season: details?.season ?? "",
    street: details?.street?.trim() ?? "",
  });
  bump();
}

// The business (or organisation's locations) set up in business onboarding
// and Lokasjoner's «Legg til lokasjon» (onboarding review 2026-11-29, 0638).
// Registered into `businesses` so Arbeidsflate, Lokasjoner and Verifisering
// find it, but run no place: it is not on the map or in search until a
// business contract exists (BLOCKED_CONTRACT_GAP). Waiting on verification.
let organization: string | null = null;

/** What business onboarding's later steps asked (contact, links, goals,
 *  tags; controls review 2026-12-24, item 3: they were asked, then dropped).
 *  Kept for the session beside the business record; nothing is sent. */
export type BusinessExtras = {
  web?: string;
  phone?: string;
  contactEmail?: string;
  instagram?: string;
  facebook?: string;
  menuUrl?: string;
  goals?: string[];
  tags?: string[];
};

const businessExtras = new Map<string, BusinessExtras>();

export type NewBusinessInput = {
  name: string;
  category: string | null;
  about: string;
  street: string;
  area: string | null;
} & BusinessExtras;

/** The extras a business set up this session was given, if any. */
export function businessExtrasFor(id: string): BusinessExtras | undefined {
  return businessExtras.get(id);
}

/** Only the extras that hold something (blank text and empty lists out). */
export function filledExtras(input: BusinessExtras): BusinessExtras {
  const out: BusinessExtras = {};
  for (const key of [
    "web",
    "phone",
    "contactEmail",
    "instagram",
    "facebook",
    "menuUrl",
  ] as const) {
    const v = input[key]?.trim();
    if (v) out[key] = v;
  }
  if (input.goals?.length) out.goals = [...input.goals];
  if (input.tags?.length) out.tags = [...input.tags];
  return out;
}

export function createOwnBusiness(input: NewBusinessInput): string {
  seq += 1;
  const id = `b-own-${seq}`;
  const extras = filledExtras(input);
  if (Object.keys(extras).length > 0) businessExtras.set(id, extras);
  businesses.push({
    id,
    name: input.name.trim(),
    category: input.category ?? "",
    verified: false,
    about: input.about.trim(),
    address: [input.street.trim(), input.area].filter(Boolean).join(", "),
    hours: "",
    placeId: "",
  });
  createdIds.businesses.add(id);
  bump();
  return id;
}

/** Businesses set up this session, in the order they were added. */
export function createdBusinessIds(): readonly string[] {
  return [...createdIds.businesses];
}

export function isCreatedBusiness(id: string): boolean {
  return createdIds.businesses.has(id);
}

/** Enterprise: the organisation's name, set in its onboarding. */
export function setOrganization(name: string | null) {
  organization = name?.trim() || null;
  bump();
}

export function organizationName(): string | null {
  return organization;
}

/** The places sent in this session, newest first. */
export function submittedPlaces(): readonly string[] {
  return submittedPlaceNames;
}

/** Everything each sent-in place said, newest first (same order). */
export function submittedPlaceList(): readonly SubmittedPlace[] {
  return submittedPlaceDetails;
}

export type ListingDraft = {
  title: string;
  type: MockListingType;
  about: string;
  /** Photos picked from the phone, in order, the first the cover (file
   *  uris; they stay on the phone, BLOCKED_CONTRACT_GAP: no upload). */
  photos?: string[];
};

// A created listing's own photos (controls review 2026-12-24, item 2: a new
// listing showed the photos of the first listing of its type). Kept beside
// the record because MockListing's photos are library keys.
const listingOwnPhotos = new Map<string, string[]>();

/** A listing's photos as drawn: a created listing's own (maybe none), else
 *  the fixture's library photos. */
export function listingPhotos(l: MockListing): PhotoRef[] {
  if (createdIds.listings.has(l.id))
    return (listingOwnPhotos.get(l.id) ?? []).map((uri) => ({ uri }));
  return l.photos;
}

/** The card's photo, or null for a created listing without photos (the
 *  card then draws a neutral placeholder). */
export function listingCover(l: MockListing): PhotoRef | null {
  if (createdIds.listings.has(l.id)) return listingPhotos(l)[0] ?? null;
  return l.cover;
}

/** Whether a listing is one of the viewer's drafts: it stays out of
 *  Marketplace until it is published. */
export function isListingDraft(id: string): boolean {
  return myListingStates[id] === "Utkast";
}

/** Publishes a listing from Ny listing (review 2026-11-18 H-04: Publiser
 *  only showed a toast), or keeps it as a draft («Lagre utkast», controls
 *  review, item 25: Utkast had nothing in it). Published, it goes first in
 *  Marketplace and under Aktive in Mine listings; a draft only under Utkast.
 *  Its photos are the ones picked, or none; no price, details or tags are
 *  made up, so the listing page shows only what was written. Returns its
 *  id. */
export function createListing(
  draft: ListingDraft,
  state: "Aktive" | "Utkast" = "Aktive",
): string {
  seq += 1;
  const id = `l-new-${seq}`;
  const listing: MockListing = {
    id,
    title: draft.title.trim(),
    type: draft.type,
    terms: "",
    // MockListing needs a library key here; a created listing's cover is
    // never drawn from it (listingCover reads its own photos).
    cover: listings[0]!.cover,
    photos: [],
    owner: getMyProfile().name,
    ownerMeta: "",
    tags: [],
    details: [],
    description: draft.about.trim(),
  };
  listings.unshift(listing);
  listingOwnPhotos.set(id, [...(draft.photos ?? [])]);
  myListingStates[id] = state;
  createdIds.listings.add(id);
  bump();
  return id;
}

/** Saves Rediger listing's title, type, description and (for a listing
 *  made here) photos onto the listing; `publish` moves a draft to Aktive. */
export function updateListing(
  id: string,
  draft: ListingDraft,
  publish = false,
) {
  const l = listings.find((x) => x.id === id);
  if (!l) return;
  l.title = draft.title.trim();
  l.type = draft.type;
  l.description = draft.about.trim();
  if (createdIds.listings.has(id) && draft.photos)
    listingOwnPhotos.set(id, [...draft.photos]);
  if (publish && myListingStates[id] === "Utkast")
    myListingStates[id] = "Aktive";
  bump();
}

/** Whether a listing was made this session (its photos are the viewer's). */
export function isCreatedListing(id: string): boolean {
  return createdIds.listings.has(id);
}

/** The photos picked for a listing made here, for Rediger listing. */
export function listingOwnPhotoUris(id: string): string[] {
  return [...(listingOwnPhotos.get(id) ?? [])];
}

export type NewGroupInput = {
  name: string;
  about: string;
  interests: string[];
  area: string;
  photos: PhotoRef[];
  access: MockChatAccess;
  /** Optional, the creator's own words (Phase 18). */
  rules?: string;
  /** The signed-in viewer's name (Rediger profil can change it; 0464). */
  hostName?: string;
};

/** The groups made in Legg til this session, newest first («Start fra en
 *  tidligere gruppe»). Fixture groups with `mine` are ones the viewer is
 *  in, not ones they made, so they are left out. */
export function createdGroups(): MockGroup[] {
  return groups.filter((g) => createdIds.groups.has(g.id)).reverse();
}

/** Creates a group and its group chat; returns both ids. */
export function createGroup(input: NewGroupInput): {
  groupId: string;
  chatId: string;
} {
  seq += 1;
  const groupId = `gx${seq}`;
  const chatId = `cx${seq}`;
  // The picked interests as catalogue ids (Phase 19 S5): the first is the
  // group's interest, so its page shows them and search finds the group.
  const interests = [
    ...new Set(
      input.interests.flatMap((l) => {
        const i = interestForLabel(l);
        return i ? [i.id as InterestId] : [];
      }),
    ),
  ];
  const group: MockGroup = {
    id: groupId,
    name: input.name.trim(),
    about: input.about.trim() || `En gruppe på ${input.area}.`,
    memberCount: 1,
    members: [initialsOf(input.hostName ?? getMyProfile().name)],
    cover: input.photos[0]!,
    photos: input.photos,
    mine: true,
    ...(interests[0] ? { interestId: interests[0] } : {}),
    interests,
    chatId,
    ...(input.rules?.trim() ? { rules: input.rules.trim() } : {}),
  };
  const chat: MockChat = {
    id: chatId,
    name: group.name,
    last: "Gruppen er opprettet",
    time: "Nå",
    unread: 0,
    type: "user_created",
    access: input.access,
    status: "active",
    members: 1,
    initials: initialsOf(group.name),
  };
  groups.push(group);
  chats.unshift(chat);
  createdIds.groups.add(groupId);
  createdIds.chats.add(chatId);
  bump();
  return { groupId, chatId };
}

const createdChatMembers = new Map<string, string[]>();
/** Who was picked when a chat was made this session (none for others). */
export function createdChatMemberIds(chatId: string): readonly string[] {
  return createdChatMembers.get(chatId) ?? [];
}

/**
 * «Opprett chat» (PDF p10): a group chat at the top of the chat list, with
 * you and the people picked. Returns the chat id. BLOCKED_CONTRACT_GAP: no
 * chat creation contract; in memory for the session like the rest here.
 */
export function createChat(input: {
  name: string;
  access: MockChatAccess;
  /** The people picked (`people` ids), listed under Medlemmer. */
  memberIds: readonly string[];
}): string {
  seq += 1;
  const chatId = `cx${seq}`;
  chats.unshift({
    id: chatId,
    name: input.name.trim(),
    last: "Chatten er opprettet",
    time: clockLabel(),
    unread: 0,
    type: "user_created",
    access: input.access,
    status: "active",
    members: 1 + input.memberIds.length,
    initials: initialsOf(input.name),
  });
  createdChatMembers.set(chatId, [...input.memberIds]);
  createdIds.chats.add(chatId);
  bump();
  return chatId;
}

/** "Maria Movik" → "Maria M." (how the chat list names a direct message). */
const shortName = (name: string) => {
  const [first, last] = name.trim().split(/\s+/);
  return last ? `${first} ${last[0]}.` : (first ?? name);
};

/**
 * Melding on a person's page (PDF p13): the direct message with that person,
 * or a new empty one at the top of the chat list. Returns the chat id.
 */
export function directChatFor(person: { id: string; name: string }): string {
  const existing = chats.find(
    (c) => c.type === "dm" && c.personId === person.id,
  );
  if (existing) return existing.id;
  seq += 1;
  const chatId = `dx${seq}`;
  chats.unshift({
    id: chatId,
    name: shortName(person.name),
    last: "Ingen meldinger ennå",
    time: "Nå",
    unread: 0,
    type: "dm",
    access: "invite_only",
    status: "active",
    initials: initialsOf(person.name),
    personId: person.id,
  });
  createdIds.chats.add(chatId);
  bump();
  return chatId;
}

export type NewExperienceInput = {
  title: string;
  about: string;
  category: string;
  /** A place name, or an Oslo area for "Annet sted". */
  area: string;
  meetingPoint: string;
  photos: PhotoSource[];
  date: string; // ISO yyyy-mm-dd
  startTime: string; // HH:MM
  duration: string;
  repeat: string;
  capacity: number;
  priceNok: number;
  access: string;
  cancellation: string;
  vibes: string[];
  energy: string | null;
  languages: string[];
  included: string[];
  steps: string[];
  /** What happens in each step, by the steps' index (optional). */
  stepTexts?: string[];
  /** Each step's own photo, by the steps' index (else the photos in turn). */
  stepPhotos?: (PhotoSource | undefined)[];
  /** The group it belongs to (optional; one the creator is in). */
  groupId?: string;
  /** Tilgjengelighet at an area (a place keeps its own facts). */
  accessibility?: string[];
  /** The interest it is for, a catalogue label (optional; else the
   *  category's interest when it has one). Its pin and For deg use it. */
  interest?: string;
  /** The signed-in viewer's name, shown as the host (0464: it was always
   *  the fixture profile's). */
  hostName?: string;
};

const WEEKDAY_SHORT = ["Søn", "Man", "Tir", "Ons", "Tor", "Fre", "Lør"];

/** "2 timer" → 120, "Hele dagen" → 480. */
export function durationMinutes(label: string): number {
  const m = /^(\d+)\s+time/.exec(label);
  return m ? Number(m[1]) * 60 : 480;
}

/** The "Når" filter window for a date (MOCK, like the fixtures' `day`). */
export function windowFor(
  date: Date,
  now: Date = new Date(),
): TimeWindow | null {
  const day = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((day(date) - day(now)) / 86_400_000);
  if (diff <= 0) return "I dag";
  if (diff === 1) return "I morgen";
  // Past the coming week it is in none of Når's windows (review
  // 2026-12-19, Legg til #4: any later weekday read «Denne uka»).
  if (diff > 6) return null;
  if (date.getDay() === 0 || date.getDay() === 6) return "Helg";
  return "Denne uka";
}

/** The id Legg til's preview gives the experience it builds (review PR-07,
 *  0525); never registered, so nothing else can open it. */
export const PREVIEW_EXPERIENCE_ID = "ex-preview";

/** The experience an Add draft makes, without registering it: Legg til's
 *  last step shows it as the real page, and publishing saves this same
 *  object (review PR-07, 0525). */
export function buildExperience(
  input: NewExperienceInput,
  id: string = PREVIEW_EXPERIENCE_ID,
): MockExperience {
  const [y, mo, d] = input.date.split("-").map(Number);
  const date = new Date(y ?? 2026, (mo ?? 1) - 1, d ?? 1);
  const place = places.find((p) => p.name === input.area);
  const areaCoord =
    AREAS.find((a) => a.name === input.area)?.coord ?? AREAS[0]!.coord;
  const exp: MockExperience = {
    id,
    title: input.title.trim(),
    host: hostLabel(input.hostName ?? getMyProfile().name),
    when: `${WEEKDAY_SHORT[date.getDay()]} ${showClock(input.startTime)}`,
    firstDate: input.date,
    placeId: place?.id,
    groupId: input.groupId ?? "",
    status: "open",
    capacity: input.capacity,
    going: 0,
    priceNok: input.priceNok > 0 ? input.priceNok : undefined,
    day: windowFor(date),
    tags: [input.category],
    about: input.about.trim(),
    photos: input.photos,
    // No sampled tint for picked photos: the media base keeps text legible.
    scrims: input.photos.map(() => media.base),
    category: input.category as ExperienceCategory,
    interestId:
      (interestForLabel(input.interest ?? "")?.id as InterestId | undefined) ??
      (interestForLabel(input.category)?.id as InterestId | undefined),
    duration: input.duration as DurationOption,
    durationMin: durationMinutes(input.duration),
    languages: input.languages,
    included: input.included,
    vibes: input.vibes as ExperienceVibe[],
    energy: (input.energy ?? "Middels") as EnergyLevel,
    ...(input.energy ? {} : { energyUnset: true }),
    // A place's facts come from the place; at an area, what the host
    // ticked, else nothing is known.
    ...(place
      ? {}
      : input.accessibility?.length
        ? { accessibility: [...input.accessibility] }
        : { accessUnknown: true }),
    access: input.access as ExperienceAccess,
    cancellation: input.cancellation as CancellationOption,
    repeat: input.repeat as RepeatOption,
    types: [],
    audiences: [],
    meetingPoint: {
      name: input.meetingPoint.trim() || place?.name || input.area,
      // The picked area only (0464: ", Oslo" was added to areas outside it).
      address: place?.address ?? areaNameLabel(input.area),
      coord: place?.coord ?? areaCoord,
    },
    itinerary: input.steps
      .map((s, i) => ({
        title: s.trim(),
        text: (input.stepTexts?.[i] ?? "").trim(),
        own: input.stepPhotos?.[i],
      }))
      .filter((s) => s.title)
      .map(({ own, ...s }, i) => ({
        ...s,
        photo: own ?? input.photos[i % input.photos.length]!,
      })),
  };
  return exp;
}

/** Saves Legg til's «Lagre endringer» on an experience (Add review
 *  2026-12-15: the success screen said «Endringene er lagret», but nothing
 *  changed). Only what the form owns is replaced; who is going, its host,
 *  status and the rest stay. In place, so every lookup sees the change. */
export function updateExperience(id: string, input: NewExperienceInput) {
  const existing = experiences.find((e) => e.id === id);
  if (!existing) return;
  const next = buildExperience(input, id);
  Object.assign(existing, {
    title: next.title,
    when: next.when,
    firstDate: next.firstDate,
    placeId: next.placeId,
    capacity: next.capacity,
    priceNok: next.priceNok,
    day: next.day,
    tags: next.tags,
    about: next.about,
    photos: next.photos,
    scrims: next.scrims,
    category: next.category,
    interestId: next.interestId,
    duration: next.duration,
    durationMin: next.durationMin,
    languages: next.languages,
    included: next.included,
    vibes: next.vibes,
    energy: next.energy,
    access: next.access,
    cancellation: next.cancellation,
    repeat: next.repeat,
    meetingPoint: next.meetingPoint,
    itinerary: next.itinerary,
    groupId: next.groupId,
    accessibility: next.accessibility,
    accessUnknown: next.accessUnknown,
  } satisfies Partial<MockExperience>);
  for (const c of chats)
    if (c.pinnedExperienceId === id && createdIds.chats.has(c.id)) {
      c.name = next.title;
      c.initials = initialsOf(next.title);
    }
  bump();
}

/** Publishes an experience from the Add flow; returns its id. */
export function createExperience(input: NewExperienceInput): string {
  seq += 1;
  const id = `ex${seq}`;
  const exp = buildExperience(input, id);
  // Every experience has a chat (founder 2026-11-06); the host is in it.
  const chat: MockChat = {
    id: `cx${seq}`,
    name: exp.title,
    last: "Opplevelsen er publisert",
    time: "Nå",
    unread: 0,
    type: "experience",
    access: "open",
    status: "active",
    pinnedExperienceId: id,
    members: 1,
    initials: initialsOf(exp.title),
  };
  experiences.push(exp);
  chats.unshift(chat);
  createdIds.experiences.add(id);
  createdIds.chats.add(chat.id);
  bump();
  return id;
}
