import { createStore, useStore } from "zustand";

import { keepWithAccount, onNewAccount } from "@/lib/newAccount";

import { profile } from "@/fixtures";
import type { ImageSourcePropType } from "react-native";

import { libImage, type LibraryKey } from "@/fixtures/images";
import { sameSocials, type SocialLinks } from "@/lib/socialLinks";

// The signed-in user's own profile (PDF p12–p13): onboarding fills it,
// Rediger profil edits it, and Profil, Kontoinformasjon, the account switcher
// and the business hub show it. In memory like the other demo stores: a
// reload or logout brings back the fixture profile. BLOCKED_CONTRACT_GAP: no
// profile backend and no media upload: the demo person's photo is a bundled
// portrait, a photo the person picks is a file on the phone (0639).

/** A bundled portrait (the demo person), a photo picked on the phone, or
 *  none (initials). */
export type ProfilePhoto = LibraryKey | { uri: string } | null;

/** The image source for a profile photo, or undefined for initials. */
export function photoSource(
  photo: ProfilePhoto | undefined,
): ImageSourcePropType | undefined {
  if (!photo) return undefined;
  return typeof photo === "string" ? libImage(photo) : { uri: photo.uri };
}

export type MyProfile = {
  name: string;
  age: number;
  bio: string;
  languages: string;
  interests: readonly string[];
  avatar: ProfilePhoto;
  /** Kjønn from onboarding (v69): «Kvinne», «Mann», «Ikke-binær», «Vil ikke
   *  si»; null when skipped. Profil shows it under the name (not «Vil ikke
   *  si»), as the onboarding's «Slik ser andre deg» does. */
  gender: string | null;
  /** Nasjonalitet from onboarding (v69), as picked; empty when skipped. */
  nationalities: readonly string[];
  /** Whether the age shows with the name (founder 2026-12-07: it can be hidden). */
  showAge: boolean;
  /** The photo across the top of the profile (user 2026-12-18, 0861): one
   *  picked in Rediger profil, or none (a plain band). Same kinds as the
   *  avatar; BLOCKED_CONTRACT_GAP: no media upload, a file on the phone. */
  cover: ProfilePhoto;
  /** Usernames on other networks (0870), shown as link pills. */
  socials: SocialLinks;
  /** The @handle under the name; "" for a new account, which has not
   *  picked one (whole-app review 2026-12-19, Profil #1). */
  handle: string;
};

const SEED: MyProfile = {
  name: profile.name,
  age: profile.age,
  bio: profile.bio,
  languages: "Norsk, Engelsk",
  interests: profile.interests,
  avatar: profile.avatar,
  gender: null,
  nationalities: [],
  showAge: true,
  cover: null,
  // MOCK: the fixture account's own links, so Profil shows them as a person
  // page does (user 2026-12-19). A new account starts without any
  // (onboarding's writes).
  socials: { instagram: "ola.nordmann.tp", tiktok: "ola.nordmann.tp" },
  handle: profile.handle,
};

// A new account starts with nothing of the demo person's: no photo, cover,
// bio, links or handle (whole-app review 2026-12-19, Profil #1). Onboarding's
// writes (name, age, interests, a picked photo) come after this.
const NEW_ACCOUNT: Partial<MyProfile> = {
  avatar: null,
  cover: null,
  bio: "",
  socials: {},
  handle: "",
};

const store = createStore(() => ({ current: SEED }));
const selectCurrent = (s: { current: MyProfile }) => s.current;

export function updateMyProfile(patch: Partial<MyProfile>) {
  store.setState(({ current }) => ({ current: { ...current, ...patch } }));
}

/** Logout and tests: back to the fixture profile. */
export function resetMyProfile() {
  store.setState({ current: SEED });
}

// Rediger profil edits everything but the age, which comes from the
// birthday (onboarding); whether it shows is the draft's showAge.
export type MyProfileDraft = Omit<MyProfile, "age" | "handle">;

/** Rediger profil: does the draft differ from what is saved? Interests
 *  compare by content, so ticking one off and on again is no change; text
 *  compares trimmed, so a trailing space is no change either (whole-app
 *  review 2026-12-19, Profil #16). */
export function profileDraftChanged(
  saved: MyProfile,
  draft: MyProfileDraft,
): boolean {
  // Order counts: interests can be dragged into a new order (P9).
  const same = (a: readonly string[], b: readonly string[]) =>
    a.length === b.length && a.every((x, i) => b[i] === x);
  const text = (a: string, b: string) => a.trim() !== b.trim();
  return (
    text(saved.name, draft.name) ||
    text(saved.bio, draft.bio) ||
    text(saved.languages, draft.languages) ||
    saved.avatar !== draft.avatar ||
    saved.cover !== draft.cover ||
    saved.gender !== draft.gender ||
    saved.showAge !== draft.showAge ||
    !sameSocials(saved.socials, draft.socials) ||
    !same(saved.nationalities, draft.nationalities) ||
    !same(saved.interests, draft.interests)
  );
}

/** Kjønn's answers, as onboarding asks them (v69 question 20). */
export const GENDER_OPTIONS: readonly string[] = [
  "Kvinne",
  "Mann",
  "Ikke-binær",
  "Vil ikke si",
];
const GENDER_UNSAID = "Vil ikke si";

/** The line under the name (Profil, «Slik ser andre deg»): gender, not «Vil
 *  ikke si», then nationalities; "" when neither was answered. */
export function profileSubline(
  p: Pick<MyProfile, "gender" | "nationalities">,
): string {
  return [
    p.gender && p.gender !== GENDER_UNSAID ? p.gender : "",
    p.nationalities.join(", "),
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Your name as every profile view shows it (Profil, «Slik ser andre deg»,
 *  Rediger profil's preview): with the age only when it shows (founder
 *  2026-12-07). One answer, so you see what others see (user 2026-12-18). */
export function publicName(
  p: Pick<MyProfile, "name" | "age" | "showAge">,
): string {
  return p.showAge ? `${p.name}, ${p.age}` : p.name;
}

/** The line under your name in every profile view: the handle. Gender and
 *  nationalities show as pills under it (`profileVitals`, user 2026-12-18),
 *  as on everyone else's page. */
export function publicMeta(p?: Pick<MyProfile, "handle">): string {
  return (p ?? store.getState().current).handle;
}

export function getMyProfile(): MyProfile {
  return store.getState().current;
}

export function useMyProfile(): MyProfile {
  return useStore(store, selectCurrent);
}

onNewAccount(() =>
  store.setState(({ current }) => ({
    current: { ...current, ...NEW_ACCOUNT },
  })),
);

// Kept with a new account across Logg ut (R1, src/lib/newAccount.ts).
keepWithAccount(
  "myProfile",
  () => store.getState(),
  (s) => store.setState(s, true),
);
