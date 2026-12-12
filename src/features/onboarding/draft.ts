import { create } from "zustand";

import { INTRO, type StepId } from "./flow";

// The onboarding draft (decision A1, user 2026-12-07): the account comes last,
// so the answers are kept on the phone until the code is confirmed, and a
// person who closes the app halfway comes back to the page they left. This is
// the one exception to "nothing about the account is stored on the device"
// (founder 2026-11-06), for onboarding only. The answers can be sensitive
// (diet, access needs, nationality), so the draft lives in expo-secure-store,
// never AsyncStorage (user 2026-12-08). It is written on every page change and
// when the app goes to the background; Under 18, «Avslutt», Welcome and a
// confirmed code drop it. The password and the code are never in it.

export type Pers = "ja" | "nei";

/** The questions' answers, empty until answered. Option words are the app's own. */
export type OnbAnswers = {
  use: string[]; // 1 Bruk
  dist: number | null; // 6 Avstand: an index into the distance stops
  time: string[]; // 7 Tid
  social: string | null; // 11 Hvor mange
  persona: string | null; // 9 Sosialt
  plan: string | null; // 10 Planlegging
  energy: string | null; // 12 Energi
  spend: string | null; // 13 Forbruk
  alc: string | null; // 14 Alkohol
  photo: boolean; // 15 Bilde
  bio: string; // 16 Om deg
  langs: string[]; // 17 Språk
  diet: string[]; // 18 Mat
  access: string[]; // 19 Tilrettelegging
  gender: string | null; // 20 Kjønn
  nats: string[]; // 21 Nasjonalitet
  pers: Pers | null; // 22 Forslag
};

export type OnbDraft = {
  step: StepId;
  /** Where the draft was left: in the steps, or on the account page. */
  route: "onb" | "reg";
  name: string;
  bday: string; // dd.mm.åååå as typed
  area: string | null; // an area's slug, or none (Hopp over)
  kinds: string[];
  /** Places kept from the stack or «Her er noen steder», by place id. */
  saved: string[];
  /** Places the stack has shown, by place id. */
  seen: string[];
  picks: string[]; // interest ids
  email: string;
  skippedAll: boolean;
  answers: OnbAnswers;
};

export const emptyAnswers = (): OnbAnswers => ({
  use: [],
  dist: null,
  time: [],
  social: null,
  persona: null,
  plan: null,
  energy: null,
  spend: null,
  alc: null,
  photo: false,
  bio: "",
  langs: [],
  diet: [],
  access: [],
  gender: null,
  nats: [],
  pers: null,
});

export const emptyDraft = (): OnbDraft => ({
  step: INTRO,
  route: "onb",
  name: "",
  bday: "",
  area: null,
  kinds: [],
  saved: [],
  seen: [],
  picks: [],
  email: "",
  skippedAll: false,
  answers: emptyAnswers(),
});

/** Whether a question has an answer (an empty one shows «Hopp over»). */
export function answered(n: StepId, a: OnbAnswers): boolean {
  switch (n) {
    case 1:
      return a.use.length > 0;
    case 6:
      return a.dist != null;
    case 7:
      return a.time.length > 0;
    case 9:
      return !!a.persona;
    case 10:
      return !!a.plan;
    case 11:
      return !!a.social;
    case 12:
      return !!a.energy;
    case 13:
      return !!a.spend;
    case 14:
      return !!a.alc;
    case 15:
      return a.photo;
    case 16:
      return !!a.bio.trim();
    case 17:
      return a.langs.length > 0;
    case 18:
      return a.diet.length > 0;
    case 19:
      return a.access.length > 0;
    case 20:
      return !!a.gender;
    case 21:
      return a.nats.length > 0;
    case 22:
      return !!a.pers;
    default:
      return true;
  }
}

type DraftStore = OnbDraft & {
  patch: (p: Partial<OnbDraft>) => void;
  answer: (p: Partial<OnbAnswers>) => void;
  restore: (d: OnbDraft) => void;
  reset: () => void;
};

export const useOnbDraft = create<DraftStore>()((set) => ({
  ...emptyDraft(),
  patch: (p) => set(p),
  answer: (p) => set((s) => ({ answers: { ...s.answers, ...p } })),
  restore: (d) => set(d),
  reset: () => set(emptyDraft()),
}));

/** The draft as stored: data only, no actions. */
export function draftOf(s: OnbDraft): OnbDraft {
  const {
    step,
    route,
    name,
    bday,
    area,
    kinds,
    saved,
    seen,
    picks,
    email,
    skippedAll,
    answers,
  } = s;
  return {
    step,
    route,
    name,
    bday,
    area,
    kinds,
    saved,
    seen,
    picks,
    email,
    skippedAll,
    answers,
  };
}

// ---------- Storage ----------

export const DRAFT_KEY = "tp-onb-draft";
const VERSION = 1;

type Store = {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
};
// Loaded lazily and guarded: in a build without the native module (an older
// dev client, web, tests) nothing is kept and nothing throws.
let secure: Store | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const m = require("expo-secure-store") as Store;
  secure = typeof m?.setItemAsync === "function" ? m : null;
} catch {
  secure = null;
}
/** Tests swap the storage. */
export function setDraftStorage(s: Store | null) {
  secure = s;
}

/** Parse a stored draft; anything malformed or from another version is no draft. */
export function parseDraft(raw: string | null): OnbDraft | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as { v?: number; d?: Partial<OnbDraft> };
    if (v.v !== VERSION || !v.d || typeof v.d.step !== "number") return null;
    const base = emptyDraft();
    return { ...base, ...v.d, answers: { ...base.answers, ...v.d.answers } };
  } catch {
    return null;
  }
}

export async function saveDraft(
  d: OnbDraft = draftOf(useOnbDraft.getState()),
): Promise<void> {
  if (!secure) return;
  try {
    await secure.setItemAsync(
      DRAFT_KEY,
      JSON.stringify({ v: VERSION, d: draftOf(d) }),
    );
  } catch {
    // Nothing kept: the person starts again if the app is closed.
  }
}

export async function loadDraft(): Promise<OnbDraft | null> {
  if (!secure) return null;
  try {
    return parseDraft(await secure.getItemAsync(DRAFT_KEY));
  } catch {
    return null;
  }
}

/**
 * The splash's check (A1): a draft left halfway puts its answers back in
 * memory and says where to reopen, the onboarding on the page it was left on,
 * or the account page once the questions were done. No draft: null (Welcome).
 */
export async function resumeDraft(): Promise<"onb" | "reg" | null> {
  const d = await loadDraft();
  if (!d) return null;
  useOnbDraft.getState().restore(d);
  return d.route;
}

/**
 * Back from an account page the app reopened on (walk 2026-12-12 M2): nothing
 * is behind it in the stack, so the questions open again on the page they were
 * left on, answers kept, instead of Welcome dropping them.
 */
export function reopenQuestions(): void {
  useOnbDraft.getState().patch({ route: "onb" });
  void saveDraft();
}

/** Drop the stored draft and the answers in memory (Under 18, «Avslutt», Welcome, the code). */
export async function dropDraft(): Promise<void> {
  useOnbDraft.getState().reset();
  if (!secure) return;
  try {
    await secure.deleteItemAsync(DRAFT_KEY);
  } catch {
    // Nothing to drop.
  }
}
