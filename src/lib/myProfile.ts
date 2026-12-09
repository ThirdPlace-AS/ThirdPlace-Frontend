import { createStore, useStore } from "zustand";

import { profile } from "@/fixtures";
import type { ImageSourcePropType } from "react-native";

import { libImage, type LibraryKey } from "@/fixtures/images";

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
   *  si»; null when skipped. Nothing shows it yet but «Slik ser andre deg». */
  gender: string | null;
  /** Nasjonalitet from onboarding (v69), as picked; empty when skipped. */
  nationalities: readonly string[];
  /** Whether the age shows with the name (founder 2026-12-07: it can be hidden). */
  showAge: boolean;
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

// Rediger profil does not edit the onboarding's gender, nationalities and
// age switch yet.
export type MyProfileDraft = Omit<
  MyProfile,
  "age" | "gender" | "nationalities" | "showAge"
>;

/** Rediger profil: does the draft differ from what is saved? Interests
 *  compare by content, so ticking one off and on again is no change. */
export function profileDraftChanged(
  saved: MyProfile,
  draft: MyProfileDraft,
): boolean {
  // Order counts: interests can be dragged into a new order (P9).
  const same = (a: readonly string[], b: readonly string[]) =>
    a.length === b.length && a.every((x, i) => b[i] === x);
  return (
    saved.name !== draft.name ||
    saved.bio !== draft.bio ||
    saved.languages !== draft.languages ||
    saved.avatar !== draft.avatar ||
    !same(saved.interests, draft.interests)
  );
}

export function getMyProfile(): MyProfile {
  return store.getState().current;
}

export function useMyProfile(): MyProfile {
  return useStore(store, selectCurrent);
}
