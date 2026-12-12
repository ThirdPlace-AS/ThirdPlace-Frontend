// «Du er inne» (v69, round 27, user 2026-12-06: «Full page, then first
// place»): once the code is accepted, the answers are written (finish.ts) and
// the page lists what was really set up. Each row is there only when
// something stands behind it, and a line under a value only where the app
// does something with it today (the prototype's doneRows). Nothing is said
// for an answer that changes nothing. Kept in memory for the one page; the
// draft is dropped as the answers are written.
import { placeById } from "@/fixtures";
import { interestById } from "@/fixtures/catalog/interests";
import { updateMyProfile } from "@/lib/myProfile";

import { checkBirthday } from "./age";
import { draftOf, dropDraft, useOnbDraft, type OnbDraft } from "./draft";
import { applyOnboardingWrites, onboardingWrites } from "./finish";
import { areaBySlug } from "./steps/area";
import { clearOnboardingPhoto, onboardingPhoto } from "./steps/profileSteps";

/** One receipt row. `text`: the value is a line of bold text (Område), not
 *  chips. `max`: chips shown before «+N» (the prototype's doneRows: Lagret
 *  3, Interesser 5, Filtre 4; Profilen din 5 and Spørsmål 3 since S5). */
export type ReceiptRow = {
  label: string;
  tags: string[];
  note?: string;
  text?: boolean;
  max?: number;
};
export type Receipt = {
  firstName: string;
  hasArea: boolean;
  rows: ReceiptRow[];
  /** Where «Utforsk …» opens the map: the first place kept, if any. */
  focus: string | null;
};

const PRESET_NAMES: [
  keyof ReturnType<typeof onboardingWrites>["preset"],
  string,
][] = [
  ["timeOfDay", "Tid på dagen"],
  ["languages", "Språk som tilbys"],
  ["accessibility", "Tilgjengelighetsfunksjoner"],
  ["diet", "Mat"],
];

/** Which part each Preferanser answer comes from (finish.ts's rows). */
const PREF_PARTS: [string, string[]][] = [
  ["Din rytme", ["Avstand", "Tid på dagen"]],
  [
    "Deg og andre",
    ["Sosial komfort", "Personlighet", "Planleggingsstil", "Energinivå"],
  ],
  ["Smak og behov", ["Forbruksstil", "Alkohol"]],
];

/** The receipt for a draft (pure; tests read it). */
export function receiptOf(d: OnbDraft): Receipt {
  const a = d.answers;
  const w = onboardingWrites(d);
  const rows: ReceiptRow[] = [];
  const area = areaBySlug(d.area);
  if (area)
    rows.push({
      label: "Område",
      tags: [area.name],
      text: true,
      note: "Avstander regnes herfra.", // [F]
    });
  const kept = w.saved
    .filter((k) => k.startsWith("place:"))
    .map((k) => placeById(k.slice(6))?.name)
    .filter((t): t is string => !!t);
  if (kept.length)
    rows.push({
      label: "Lagret",
      tags: kept,
      max: 3,
      note:
        kept.length === 1
          ? "Du finner det i Lagret."
          : "Du finner dem i Lagret.", // [F]
    });
  const picks = d.picks
    .map((id) => interestById(id)?.label)
    .filter((t): t is string => !!t);
  if (picks.length)
    rows.push({
      label: "Interesser",
      tags: picks,
      max: 5,
      note: a.pers === "nei" ? undefined : "Står først i For deg.", // [F]
    });
  // Everything onboarding put on the profile (walk 2026-12-12 S5), as
  // «Slik ser andre deg» shows it.
  const prof = [
    a.photo && "Bilde",
    a.bio.trim() && "Om deg",
    a.langs.length > 0 && "Språk",
    a.gender && "Kjønn",
    a.nats.length > 0 && "Nasjonalitet",
  ].filter((t): t is string => !!t);
  if (prof.length) rows.push({ label: "Profilen din", tags: prof, max: 5 });
  const pre = PRESET_NAMES.filter(([k]) => w.preset[k].length > 0).map(
    ([, l]) => l,
  );
  if (pre.length)
    rows.push({
      label: "Filtre",
      tags: pre,
      max: 4,
      note: "Svarene dine er forhåndsvalgt.", // [F]
    });
  // The parts whose answers went to Preferanser, not a count (S5).
  const parts = PREF_PARTS.filter(([, keys]) =>
    keys.some((k) => w.preferences[k]),
  ).map(([part]) => part);
  if (parts.length)
    rows.push({
      label: "Spørsmål",
      tags: parts,
      max: 3,
      note: "Du kan endre svarene i Preferanser.", // [F]
    });
  const first = w.saved.find((k) => k.startsWith("place:"));
  return {
    firstName: d.name.trim().split(/\s+/)[0] ?? "",
    hasArea: !!area,
    rows,
    focus: first ?? null,
  };
}

let last: Receipt | null = null;

/** The code is accepted: write the answers, keep the receipt, drop the
 *  draft. Returns false when there was no onboarding draft to finish (a
 *  sign-up that started at «Registrer deg»). */
export function completeOnboarding(): boolean {
  const s = useOnbDraft.getState();
  if (s.route !== "reg") return false;
  const d = draftOf(s);
  if (checkBirthday(d.bday).status !== "ok") return false;
  applyOnboardingWrites(onboardingWrites(d));
  // The photo never went into the draft (a file on the phone, held in memory).
  const photo = onboardingPhoto();
  if (d.answers.photo && photo) updateMyProfile({ avatar: photo });
  clearOnboardingPhoto();
  last = receiptOf(d);
  // The draft is cleared once «Du er inne» is up (settleOnboarding): reset
  // here, the onboarding flow still mounted under the code page re-rendered
  // from its first page in the same commit as the switch (~0.4 s more
  // freeze on Bekreft, emulator 2026-12-11).
  resetPending = true;
  return true;
}

let resetPending = false;

/** Clears the onboarding draft after completeOnboarding, once the flow has
 *  unmounted (called when «Du er inne» mounts). */
export function settleOnboarding() {
  if (!resetPending) return;
  resetPending = false;
  useOnbDraft.getState().reset();
  void dropDraft();
}

export function getReceipt(): Receipt | null {
  return last;
}
export function clearReceipt() {
  last = null;
}
