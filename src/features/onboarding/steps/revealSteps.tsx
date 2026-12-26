// The four reveal pages (v69 36–39): after each of the first four parts, what
// its answers open up on the map, as RevealStep shows it. One with nothing
// true to show leaves the route (flow.flowOf with revealHas). The cards are
// built once per draft change from the map's own filters (revealFacts).
import { useMemo } from "react";
import { ScrollView, View } from "react-native";

import { Avatar, Card, Tag, Text } from "@/components/ui";
import { useA11yPrefs } from "@/lib/a11yPrefs";
import { useOrigin } from "@/lib/origin";

import { checkBirthday } from "../age";
import {
  emptyAnswers,
  useOnbDraft,
  type OnbAnswers,
  type OnbDraft,
} from "../draft";
import type { SceneName } from "../art/scenes.generated";
import { ORDER, REVEAL, type StepId } from "../flow";
import { SceneView } from "../art/SceneView";
import {
  revealCards,
  revealHas,
  type RevealCard,
  type RevealStepId,
} from "../reveal/revealFacts";
import { RevealStep } from "../reveal/RevealStep";
import { onbArea } from "./area";
import type { StepDefs, StepPageProps } from "./types";

/** Keys («place:id») of what the person has already seen in the stack and
 *  «Her er noen steder», so no reveal repeats it. */
export const shownKeys = (d: Pick<OnbDraft, "saved" | "seen">) => [
  ...new Set(
    [...d.seen, ...d.saved].map((k) => (k.includes(":") ? k : `place:${k}`)),
  ),
];
const savedKey = (k: string) => (k.includes(":") ? k : `place:${k}`);

/** Each question's answer, by step (draft.ts `answered`). */
const STEP_KEY: [StepId, keyof OnbAnswers][] = [
  [1, "use"],
  [6, "dist"],
  [7, "time"],
  [9, "persona"],
  [10, "plan"],
  [11, "social"],
  [12, "energy"],
  [13, "spend"],
  [14, "alc"],
  [15, "photo"],
  [16, "bio"],
  [17, "langs"],
  [18, "diet"],
  [19, "access"],
  [20, "gender"],
  [21, "nats"],
  [22, "pers"],
];

/** The answers as they stood when the person reached reveal page n: the
 *  questions that come after it count as unanswered. */
export function answersBefore(n: RevealStepId, a: OnbAnswers): OnbAnswers {
  const at = ORDER.indexOf(n);
  if (at < 0) return a;
  const empty = emptyAnswers();
  const out: OnbAnswers = { ...a };
  for (const [s, k] of STEP_KEY)
    if (ORDER.indexOf(s) > at) Object.assign(out, { [k]: empty[k] });
  return out;
}

const PAGES: RevealStepId[] = [36, 37, 38, 39];

export function useRevealCards(): Record<RevealStepId, RevealCard[]> {
  const answers = useOnbDraft((s) => s.answers);
  const picks = useOnbDraft((s) => s.picks);
  const kinds = useOnbDraft((s) => s.kinds);
  const area = useOnbDraft((s) => s.area);
  const seen = useOnbDraft((s) => s.seen);
  const saved = useOnbDraft((s) => s.saved);
  const origin = useOrigin();
  // `saved` changes with each bookmark; the cards must not reshuffle then, so
  // only what was seen before the reveals counts as shown.
  const shown = useMemo(() => shownKeys({ seen, saved: [] }), [seen]);
  void saved;
  // Each page is built only from what was answered before it, and leaves out
  // what the pages before it show, so going back to a reveal page after later
  // answers shows the same places (phone walk 2026-12-13, 0748: Naturvin-
  // smaking turned into «Te for nysgjerrige» on a back and forth).
  return useMemo(() => {
    const out = { 36: [], 37: [], 38: [], 39: [] } as Record<
      RevealStepId,
      RevealCard[]
    >;
    let before: string[] = [...shown];
    for (const n of PAGES) {
      const cards = revealCards({
        answers: answersBefore(n, answers),
        picks,
        kinds,
        area: onbArea(area),
        origin: origin.coord,
        shown: before,
        only: n,
      })[n];
      out[n] = cards;
      before = [...before, ...cards.map((c) => c.item.key)];
    }
    return out;
  }, [answers, picks, kinds, area, origin.coord, shown]);
}

/** For the shell: whether reveal page n has something true to show. */
export function useRevealHas(): (n: StepId) => boolean {
  const cards = useRevealCards();
  const answers = useOnbDraft((s) => s.answers);
  return useMemo(
    () => (n: StepId) =>
      n in REVEAL ? revealHas(n as RevealStepId, cards, answers) : true,
    [cards, answers],
  );
}

function ProfileCard() {
  const full = useOnbDraft((s) => s.name.trim());
  const name = full.split(/\s+/)[0] ?? "";
  const bday = useOnbDraft((s) => s.bday);
  const a = useOnbDraft((s) => s.answers);
  const age = checkBirthday(bday);
  const who = [name, age.status === "ok" ? String(age.age) : ""]
    .filter(Boolean)
    .join(", ");
  const sub = [
    a.gender && a.gender !== "Vil ikke si" ? a.gender : "",
    a.nats.join(", "),
  ]
    .filter(Boolean)
    .join(" · ");
  const bio = a.bio.trim();
  return (
    <Card className="gap-3">
      <View className="flex-row items-center gap-3">
        {/* The full name, as Profil's own head does: «KN», and the same colour
            (audit b4). */}
        <Avatar name={full || "?"} size="lg" />
        <View className="flex-1">
          <Text variant="title">{who}</Text>
          {sub ? (
            <Text variant="label" weight="medium" tone="muted">
              {sub}
            </Text>
          ) : null}
        </View>
      </View>
      {bio ? <Text variant="body">{bio}</Text> : null}
      {a.langs.length ? (
        <View className="flex-row flex-wrap items-center gap-2">
          <Text variant="label">Språk</Text>
          {a.langs.map((l) => (
            <Tag key={l} label={l} />
          ))}
        </View>
      ) : null}
    </Card>
  );
}

/** A part's own drawing, shown under a reveal page with one or two rows so
 *  it does not read half empty (walk 2026-12-12 S9), in its question page's
 *  resting state (some bases hold only defs, the drawing is in the layers).
 *  Om deg's page has the profile card instead. */
const PART_ART: Partial<
  Record<
    RevealStepId,
    { name: SceneName; on: (a: OnbAnswers) => Record<string, boolean> }
  >
> = {
  // Each drawing as its question left it: the evening café after «Kveld»,
  // not the afternoon one (phone walk 2026-12-26). Unanswered, the rest.
  37: {
    name: "dayCafe",
    on: (a) => ({ [a.time[a.time.length - 1] ?? "Ettermiddag"]: true }),
  },
  38: {
    name: "picnic",
    on: (a) => ({ [layerOf(SOCIAL_LAYERS, a.social)]: true }),
  },
  39: {
    name: "spend",
    on: (a) => ({ [layerOf(SPEND_LAYERS, a.spend)]: true }),
  },
};
const SOCIAL_LAYERS: Record<string, string> = {
  "Liten gruppe": "s",
  Middels: "m",
  Stor: "l",
};
const SPEND_LAYERS: Record<string, string> = {
  Budsjett: "b",
  Moderat: "m",
  Raus: "r",
};
const layerOf = (map: Record<string, string>, v: string | null) =>
  (v && map[v]) || "m";
const FEW_ROWS = 2;

function Reveal({ n }: StepPageProps) {
  const { largerText } = useA11yPrefs();
  const cards = useRevealCards();
  const origin = useOrigin();
  const saved = useOnbDraft((s) => s.saved);
  const answers = useOnbDraft((s) => s.answers);
  const patch = useOnbDraft((s) => s.patch);
  const savedSet = useMemo(() => new Set(saved.map(savedKey)), [saved]);
  const toggle = (key: string) => {
    const cur = useOnbDraft.getState().saved.map(savedKey);
    patch({
      saved: cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key],
    });
  };
  const id = n as RevealStepId;
  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="px-4 pb-6 pt-4"
      keyboardShouldPersistTaps="handled"
    >
      <RevealStep
        n={id}
        part={REVEAL[id]!}
        cards={cards[id]}
        origin={origin.coord}
        saved={savedSet}
        onToggleSave={toggle}
        profile={id === 36 ? <ProfileCard /> : undefined}
      />
      {PART_ART[id] && cards[id].length <= FEW_ROWS && !largerText ? (
        <View className="pt-6" importantForAccessibility="no-hide-descendants">
          {/* SceneView, not OnbStage: a reveal page takes no part in the
              step walk, which hid an OnbStage here (emulator check 0743). */}
          <SceneView
            name={PART_ART[id]!.name}
            on={PART_ART[id]!.on(answers)}
            style={{ width: "100%", maxWidth: 360, alignSelf: "center" }}
          />
        </View>
      ) : null}
    </ScrollView>
  );
}

export const REVEAL_STEPS: StepDefs = {
  36: { Page: Reveal },
  37: { Page: Reveal },
  38: { Page: Reveal },
  39: { Page: Reveal },
};
