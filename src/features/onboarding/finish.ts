// What onboarding writes once the code is confirmed (v69, spec: the one write
// point). Split in two: `onboardingWrites` (pure, tested) turns the draft into
// the writes, `applyOnboardingWrites` hands them to the stores. The area is
// already the origin (set when it was picked). The ways to use ThirdPlace
// (Bruk) are a Preferanser row like the other answers (0750). Skaper,
// Bedrift and Enterprise are set up after sign-in, so the person leaves
// onboarding as an Utforsker. All in memory, like the other demo stores.
import { saveAll } from "@/components/map/hooks/useMapSaved";
import { interestById } from "@/fixtures/catalog/interests";
import { updateMyProfile, type MyProfile } from "@/lib/myProfile";
import { setPendingPreset, type FilterPreset } from "@/lib/pendingPreset";
import { MULTI_SEP, setPreferences } from "@/lib/preferences";
import { setPrivacyPref } from "@/lib/privacyPrefs";

import { checkBirthday } from "./age";
import { USES } from "./data/uses";
import type { OnbDraft } from "./draft";
import { presetFilters } from "./reveal/revealFacts";

// Avstand's stops as Preferanser words (preferences.ts DISTANCE).
const DIST_LABEL = [
  "1 km",
  "5 km",
  "10 km",
  "25 km",
  "50 km",
  "Uansett avstand",
];

export type OnboardingWrites = {
  profile: Partial<MyProfile>;
  preferences: Record<string, string>;
  preset: FilterPreset;
  saved: string[]; // markerIds («place:id» / «experience:id»)
  personalised: boolean | null; // Forslag; null when skipped
};

export function onboardingWrites(
  d: OnbDraft,
  opts: { today?: Date; showAge?: boolean } = {},
): OnboardingWrites {
  const a = d.answers;
  const age = checkBirthday(d.bday, opts.today);
  const profile: Partial<MyProfile> = {
    name: d.name.trim(),
    // The stores keep labels (Rediger profil's picker, For deg's
    // interestForLabel); the draft keeps catalogue ids («ol» for Øl).
    interests: d.picks.flatMap((id) => {
      const i = interestById(id);
      return i ? [i.label] : [];
    }),
    bio: a.bio.trim(),
    languages: a.langs.join(MULTI_SEP),
    gender: a.gender,
    nationalities: a.nats,
    showAge: opts.showAge ?? true,
    // A new account has no links yet; the fixture account's go.
    socials: {},
  };
  if (age.status === "ok") profile.age = age.age;
  const p = presetFilters(a, 39);
  return {
    profile,
    preferences: {
      // In the page's order, as Preferanser keeps a row with several answers.
      Bruk: USES.filter((u) => a.use.includes(u.key))
        .map((u) => u.title)
        .join(MULTI_SEP),
      Avstand: a.dist != null ? (DIST_LABEL[a.dist] ?? "") : "",
      "Tid på dagen": a.time.join(MULTI_SEP),
      "Sosial komfort": a.social ?? "",
      Personlighet: a.persona ?? "",
      Planleggingsstil: a.plan ?? "",
      Energinivå: a.energy ?? "",
      Forbruksstil: a.spend ?? "",
      Alkohol: a.alc ?? "",
    },
    // The first map pre-sets what guards a need or a language the person
    // lacks: never Tid (a morning answer hid most places at night), and no
    // Språk when Norsk is among the languages (walk 2026-12-12 M3). Tid stays
    // a Preferanser answer.
    preset: {
      timeOfDay: [],
      languages: a.langs.includes("Norsk") ? [] : p.languages,
      accessibility: p.accessibility,
      diet: p.diet,
    },
    saved: d.saved.map((k) => (k.includes(":") ? k : `place:${k}`)),
    personalised: a.pers === null ? null : a.pers === "ja",
  };
}

export function applyOnboardingWrites(w: OnboardingWrites) {
  updateMyProfile(w.profile);
  setPreferences(w.preferences);
  setPendingPreset(w.preset);
  saveAll(w.saved);
  if (w.personalised !== null) setPrivacyPref("personalised", w.personalised);
}
