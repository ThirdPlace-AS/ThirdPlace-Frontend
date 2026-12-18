import { beforeEach, describe, expect, it } from "@jest/globals";

import {
  answered,
  draftOf,
  DRAFT_KEY,
  dropDraft,
  emptyAnswers,
  emptyDraft,
  loadDraft,
  parseDraft,
  reopenQuestions,
  resumeDraft,
  saveDraft,
  setDraftStorage,
  useOnbDraft,
} from "@/features/onboarding/draft";
import {
  AGE,
  AREA,
  barFill,
  CHAPTERS,
  districtOf,
  FIRST,
  flowOf,
  INTRO,
  isReveal,
  nextOf,
  ORDER,
  panKind,
  PB,
  prevOf,
  skipRestOf,
  STACK,
} from "@/features/onboarding/flow";

const all = () => true;
const none = () => false;

describe("onboarding route (v69)", () => {
  it("gives before it asks: the first part, the pause, then the parts with their reveals", () => {
    expect(FIRST).toEqual([INTRO, 2, AGE, AREA, 3, STACK, 4, 5]);
    expect(ORDER.slice(0, 9)).toEqual([...FIRST, PB]);
    expect(ORDER.slice(9)).toEqual([
      1, 20, 21, 17, 15, 16, 36, 6, 7, 37, 11, 9, 10, 12, 38, 13, 14, 18, 19,
      39, 22,
    ]);
    // every question in a part appears once
    const qs = CHAPTERS.flatMap(([, ids]) => ids);
    expect(new Set(qs).size).toBe(qs.length);
    expect(ORDER.filter((n) => qs.includes(n))).toEqual(qs);
  });

  it("a reveal with nothing true to show leaves the route", () => {
    expect(flowOf(none).some(isReveal)).toBe(false);
    expect(nextOf(16, none)).toBe(6);
    expect(nextOf(16, all)).toBe(36);
    expect(prevOf(6, none)).toBe(16);
    expect(prevOf(6, all)).toBe(36);
    expect(nextOf(22, all)).toBeUndefined();
    expect(prevOf(INTRO, all)).toBeUndefined();
  });

  it("«Hopp over resten av delen» only on a part's first question (M4)", () => {
    // Om deg → its reveal if it has one, else Din rytme.
    expect(skipRestOf(1, all)).toEqual({ to: 36 });
    expect(skipRestOf(1, none)).toEqual({ to: 6 });
    expect(skipRestOf(6, none)).toEqual({ to: 11 });
    expect(skipRestOf(11, all)).toEqual({ to: 38 });
    expect(skipRestOf(13, none)).toEqual({ to: 22 });
    // Til slutt has one question; later questions and other pages have none.
    expect(skipRestOf(22, all)).toBeNull();
    expect(skipRestOf(20, all)).toBeNull();
    expect(skipRestOf(PB, all)).toBeNull();
    expect(skipRestOf(36, all)).toBeNull();
  });

  it("districts and step changes", () => {
    expect(districtOf(INTRO)).toBe("start");
    expect(districtOf(AGE)).toBe("start");
    expect(districtOf(AREA)).toBe("find");
    expect(districtOf(PB)).toBe("pause");
    expect(districtOf(9)).toBe("Deg og andre");
    expect(districtOf(38)).toBe("Deg og andre");
    expect(panKind(null, 2)).toBe("cut");
    expect(panKind(2, AGE)).toBe("push");
    expect(panKind(AGE, 2, { back: true })).toBe("back");
    expect(panKind(AGE, AREA)).toBe("walk");
    expect(panKind(STACK, 4)).toBe("rise");
    expect(panKind(5, PB)).toBe("rise");
    expect(panKind(9, 10, { reduced: true })).toBe("fade");
    expect(panKind(STACK, 4, { reduced: true })).toBe("fade");
  });

  it("the bar starts a little filled, only grows, and the code fills it", () => {
    const route = [...flowOf(all), "reg" as const, "code" as const];
    const fills = route.map((at) => barFill(at, { revealHas: all }));
    expect(fills[0]).toBeGreaterThan(0.08);
    expect(fills[0]).toBeLessThan(0.2);
    for (let i = 1; i < fills.length; i++)
      expect(fills[i]).toBeGreaterThan(fills[i - 1]!);
    expect(fills[fills.length - 1]).toBeCloseTo(1, 5);
    // a little under half at the pause (round 48 said 46 %, before Område and the reveals)
    const atPause = barFill(PB, { revealHas: all });
    expect(atPause).toBeGreaterThan(0.35);
    expect(atPause).toBeLessThan(0.55);
  });

  it("«Hopp over alle» leaves the account and the code as the last part", () => {
    const reg = barFill("reg", { skippedAll: true, revealHas: all });
    expect(reg).toBeGreaterThan(barFill(PB, { revealHas: all }));
    expect(barFill("code", { skippedAll: true, revealHas: all })).toBeCloseTo(
      1,
      5,
    );
  });
});

describe("onboarding draft (A1)", () => {
  let mem: Map<string, string>;
  beforeEach(() => {
    mem = new Map();
    setDraftStorage({
      getItemAsync: async (k) => mem.get(k) ?? null,
      setItemAsync: async (k, v) => {
        mem.set(k, v);
      },
      deleteItemAsync: async (k) => {
        mem.delete(k);
      },
    });
    useOnbDraft.getState().reset();
  });

  it("an empty question is not answered; Uansett avstand (index 5) is", () => {
    const a = emptyAnswers();
    for (const n of [
      1, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22,
    ])
      expect(answered(n, a)).toBe(false);
    expect(answered(6, { ...a, dist: 5 })).toBe(true);
    expect(answered(16, { ...a, bio: "   " })).toBe(false);
    expect(answered(PB, a)).toBe(true);
  });

  it("saves, loads and drops the draft; keeps nothing but the answers", async () => {
    const s = useOnbDraft.getState();
    s.patch({
      step: 9,
      name: "Kari Nordmann",
      email: "kari@epost.no",
      picks: ["kaffe"],
    });
    s.answer({ diet: ["Vegansk"], persona: "Introvert" });
    await saveDraft();
    const raw = mem.get(DRAFT_KEY)!;
    expect(raw).toBeTruthy();
    expect(Object.keys(JSON.parse(raw).d).sort()).toEqual(
      Object.keys(emptyDraft()).sort(),
    );
    expect(raw).not.toMatch(/password|passord|code/i);

    useOnbDraft.getState().reset();
    const back = await loadDraft();
    expect(back?.step).toBe(9);
    expect(back?.answers.diet).toEqual(["Vegansk"]);
    expect(back?.answers.persona).toBe("Introvert");

    await dropDraft();
    expect(mem.has(DRAFT_KEY)).toBe(false);
    expect(await loadDraft()).toBeNull();
    expect(draftOf(useOnbDraft.getState())).toEqual(emptyDraft());
  });

  it("back from a reopened account page keeps the answers and reopens the questions (M2)", async () => {
    const s = useOnbDraft.getState();
    s.patch({ step: 22, route: "reg", name: "Kari" });
    s.answer({ langs: ["Norsk"] });
    await saveDraft();
    useOnbDraft.getState().reset();
    expect(await resumeDraft()).toBe("reg");

    reopenQuestions();
    await Promise.resolve();
    const back = await loadDraft();
    expect(back?.route).toBe("onb");
    expect(back?.step).toBe(22);
    expect(back?.answers.langs).toEqual(["Norsk"]);
    expect(useOnbDraft.getState().name).toBe("Kari");
  });

  it("a malformed or older draft is no draft; missing answers are filled empty", () => {
    expect(parseDraft("{")).toBeNull();
    expect(parseDraft(JSON.stringify({ v: 0, d: { step: 2 } }))).toBeNull();
    const d = parseDraft(
      JSON.stringify({ v: 1, d: { step: 2, answers: { alc: "Ofte" } } }),
    );
    expect(d?.answers.alc).toBe("Ofte");
    expect(d?.answers.langs).toEqual([]);
    expect(d?.picks).toEqual([]);
  });

  it("without the native store nothing is kept and nothing throws", async () => {
    setDraftStorage(null);
    await expect(saveDraft()).resolves.toBeUndefined();
    await expect(loadDraft()).resolves.toBeNull();
    await expect(dropDraft()).resolves.toBeUndefined();
  });
});
