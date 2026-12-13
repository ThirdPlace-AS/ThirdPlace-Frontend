/* R6: what onboarding writes at its end (src/features/onboarding/finish.ts),
   Filtre's Mat field, and the map's one-time pre-set. */
import { describe, expect, it, beforeEach } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";

import { useMapFilters } from "@/components/map/hooks/useMapFilters";
import { useMapSaved } from "@/components/map/hooks/useMapSaved";
import {
  applyFilters,
  DEFAULT_FILTERS,
  menuLabelsOf,
} from "@/components/map/services/mapFilters";
import { places } from "@/fixtures";
import { isMenuVenue } from "@/fixtures/menus";
import { emptyDraft, type OnbDraft } from "@/features/onboarding/draft";
import { receiptOf } from "@/features/onboarding/receipt";
import {
  applyOnboardingWrites,
  onboardingWrites,
} from "@/features/onboarding/finish";
import { DIET_OPTIONS } from "@/lib/diet";
import { getMyProfile, resetMyProfile } from "@/lib/myProfile";
import {
  clearPendingPreset,
  peekPendingPreset,
  setPendingPreset,
} from "@/lib/pendingPreset";
import {
  getPreferences,
  PREFERENCE_ROWS,
  resetPreferences,
} from "@/lib/preferences";
import { getPrivacyPrefs, resetPrivacyPrefs } from "@/lib/privacyPrefs";

const TODAY = new Date(2026, 11, 9);

function draft(): OnbDraft {
  const d = emptyDraft();
  return {
    ...d,
    name: " Kari ",
    bday: "01.02.1990",
    picks: ["kaffe", "jazz"],
    saved: ["p1", "experience:e1"],
    answers: {
      ...d.answers,
      dist: 2,
      time: ["Morgen", "Kveld"],
      social: "Stor",
      persona: "Introvert",
      plan: "Spontan",
      energy: "Høy",
      spend: "Moderat",
      alc: "Ofte",
      bio: " Ny i byen ",
      langs: ["Norsk", "Engelsk"],
      diet: ["Ingen"],
      access: ["Heis", "Stillerom"],
      gender: "Kvinne",
      nats: ["Norge"],
      pers: "nei",
    },
  };
}

beforeEach(() => {
  resetMyProfile();
  resetPreferences();
  resetPrivacyPrefs();
  clearPendingPreset();
});

describe("onboarding writes", () => {
  it("turns the answers into the profile, nine-row preferences and pre-sets", () => {
    const w = onboardingWrites(draft(), { today: TODAY });
    expect(w.profile).toMatchObject({
      name: "Kari",
      age: 36,
      bio: "Ny i byen",
      languages: "Norsk, Engelsk",
      interests: ["Kaffe", "Jazz"],
      gender: "Kvinne",
      nationalities: ["Norge"],
      showAge: true,
    });
    expect(w.preferences).toMatchObject({
      Avstand: "10 km",
      "Tid på dagen": "Morgen, Kveld",
      Personlighet: "Introvert",
      Planleggingsstil: "Spontan",
      Alkohol: "Ofte",
    });
    const rows = PREFERENCE_ROWS.map((r) => r.label);
    for (const k of Object.keys(w.preferences)) expect(rows).toContain(k);
    // «Ingen» is no diet; Stillerom has no fact on any place yet.
    // Never Tid, and no Språk with Norsk among the languages (M3).
    expect(w.preset).toEqual({
      timeOfDay: [],
      languages: [],
      accessibility: ["Heis"],
      diet: [],
    });
    expect(w.saved).toEqual(["place:p1", "experience:e1"]);
    expect(w.personalised).toBe(false);
  });

  it("keeps Språk for someone without Norsk; Tid stays a preference (M3)", () => {
    const d = draft();
    const w = onboardingWrites(
      { ...d, answers: { ...d.answers, langs: ["Engelsk"] } },
      { today: TODAY },
    );
    expect(w.preset.languages).toEqual(["engelsk"]);
    expect(w.preset.timeOfDay).toEqual([]);
    expect(w.preferences["Tid på dagen"]).toBe("Morgen, Kveld");
  });

  it("writes them to the stores", () => {
    const { result } = renderHook(() => useMapSaved());
    act(() =>
      applyOnboardingWrites(onboardingWrites(draft(), { today: TODAY })),
    );
    expect(getMyProfile()).toMatchObject({ name: "Kari", gender: "Kvinne" });
    expect(getPreferences()["Gruppestørrelse"]).toBeUndefined();
    expect(getPreferences()["Sosial komfort"]).toBe("Stor");
    expect(getPrivacyPrefs().personalised).toBe(false);
    expect(peekPendingPreset()?.accessibility).toEqual(["Heis"]);
    expect(result.current.savedIds).toEqual(
      expect.arrayContaining(["place:p1", "experience:e1"]),
    );
  });

  it("an empty pre-set leaves nothing pending", () => {
    setPendingPreset({
      timeOfDay: [],
      languages: [],
      accessibility: [],
      diet: [],
    });
    expect(peekPendingPreset()).toBeNull();
  });
});

describe("«Du er inne»", () => {
  it("lists what went on the profile and names the parts answered (S5)", () => {
    const rows = receiptOf(draft()).rows;
    const row = (l: string) => rows.find((r) => r.label === l);
    expect(row("Profilen din")?.tags).toEqual([
      "Om deg",
      "Språk",
      "Kjønn",
      "Nasjonalitet",
    ]);
    expect(row("Spørsmål")?.tags).toEqual([
      "Din rytme",
      "Deg og andre",
      "Smak og behov",
    ]);
    const d = draft();
    const only = receiptOf({
      ...d,
      answers: { ...d.answers, dist: null, time: [], spend: null, alc: null },
    }).rows;
    expect(only.find((r) => r.label === "Spørsmål")?.tags).toEqual([
      "Deg og andre",
    ]);
  });
});

describe("Filtre's Mat", () => {
  it("lists the 24 answers", () => {
    expect(DIET_OPTIONS).toHaveLength(24);
    expect(new Set(DIET_OPTIONS).size).toBe(24);
  });

  it("narrows menu venues by their own labels and leaves the rest", () => {
    const vegan = applyFilters(places, "", {
      ...DEFAULT_FILTERS,
      diet: ["Vegansk"],
    });
    const ids = new Set(vegan.map((p) => p.id));
    for (const p of places) {
      const keep = !isMenuVenue(p) || menuLabelsOf(p.id).has("Vegansk");
      expect(ids.has(p.id)).toBe(keep);
    }
    expect(vegan.length).toBeLessThan(places.length);
    // An answer no menu label speaks for narrows nothing.
    expect(
      applyFilters(places, "", { ...DEFAULT_FILTERS, diet: ["Halal"] }),
    ).toHaveLength(places.length);
  });
});

describe("the map's one-time pre-set", () => {
  it("starts the map's filters with it once, then plain", () => {
    setPendingPreset({
      timeOfDay: ["kveld"],
      languages: [],
      accessibility: ["Trinnfri inngang"],
      diet: ["Vegansk"],
    });
    const first = renderHook(() => useMapFilters());
    expect(first.result.current.filters).toMatchObject({
      timeOfDay: ["kveld"],
      accessibility: ["Trinnfri inngang"],
      diet: ["Vegansk"],
    });
    expect(peekPendingPreset()).toBeNull();
    first.unmount();
    const second = renderHook(() => useMapFilters());
    expect(second.result.current.filters.timeOfDay).toEqual([]);
  });
});

describe("onboarding interests", () => {
  it("writes catalogue labels, not ids, and drops unknown ids", () => {
    const d = { ...draft(), picks: ["ol", "kaffe", "finnes-ikke"] };
    expect(onboardingWrites(d, { today: TODAY }).profile.interests).toEqual([
      "Øl",
      "Kaffe",
    ]);
  });
});
