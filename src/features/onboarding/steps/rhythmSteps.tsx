// The rhythm and taste questions (v69 qStep / qArt / qBody): 1 Bruk, 6 Avstand,
// 7 Tid på dagen, 9 Sosialt, 10 Planlegging, 11 Hvor mange, 12 Energi,
// 13 Forbruk and 14 Alkohol. Each page is OnbPage with the part's eyebrow, the
// prototype's title and line (QT), its drawing (OnbStage, the answer's layers
// switched as the prototype's *On() functions do; before an answer the
// default layer waits faded, the prototype's .wait) and the answers. The
// stored words are Preferanser's (src/lib/preferences.ts), so finish.ts
// writes valid values. Decorative drawings hide at Større tekst (.mood).
import { useRef, useState, type ReactNode } from "react";
import { ScrollView, View } from "react-native";

import { SteppedSlider } from "@/components/SteppedSlider";
import {
  Icon,
  PinGlyph,
  Pressable,
  Text,
  type PinGlyphName,
} from "@/components/ui";

import { OnbMark, PickedRing } from "./marks";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useA11yPrefs } from "@/lib/a11yPrefs";
import { useThemeColors } from "@/theme";

import { SceneView } from "../art/SceneView";
import { SCENES, type SceneName } from "../art/scenes.generated";
import { useOnbDraft, type OnbAnswers } from "../draft";
import { CHAPTER, QORDER, type StepId } from "../flow";
import { OnbStage } from "../motion/stage";
import { OnbPage } from "./OnbPage";
import type { StepDefs, StepPageProps } from "./types";

// ---------- Shared pieces ----------

/** The prototype's .wait: a default layer shown faded before an answer. */
const WAIT = 0.5;

/** Større tekst hides the decorative drawings (the prototype's .mood). */
function useBig(): boolean {
  return useA11yPrefs().largerText;
}

/** One question's drawing on its stage (the prototype's stage(fit(…))). */
function Stage({
  name,
  on,
  wait,
  maxW,
}: {
  name: SceneName;
  on: Record<string, boolean>;
  wait?: boolean;
  maxW: number;
}) {
  return (
    <OnbStage
      name={name}
      on={on}
      dim={wait ? WAIT : undefined}
      style={{ width: "100%", maxWidth: maxW, alignSelf: "center" }}
    />
  );
}

/** The part's name over the title. */
const eyebrowOf = (n: StepId) => CHAPTER[n] ?? null;

/** A single-choice answer as a bordered row (the prototype's .opt). The
 *  checked row takes a 2 pt ink border; the 1 pt margin keeps its size. */
function OptionRow({
  label,
  checked,
  onPress,
  children,
}: {
  label: string;
  checked: boolean;
  onPress: () => void;
  children?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={onPress}
      contentClassName={`min-h-14 flex-row items-center gap-4 rounded-md border bg-surface px-4 py-3 ${
        checked ? "border-ink" : "border-line"
      }`}
    >
      <View className="flex-1 gap-1">
        <Text variant="title">{label}</Text>
      </View>
      {children}
      <OnbMark checked={checked} />
      <PickedRing on={checked} />
    </Pressable>
  );
}

/**
 * A stepped slider (Filtre's SteppedSlider) whose stop labels can be tapped
 * too (the prototype's .stops buttons, hidden from a screen reader as there).
 * Unanswered, the slider shows no answer (SteppedSlider's unset: no fill, a
 * ring for a thumb on its middle stop, none on three stops); a tap or a drag
 * answers.
 */
function StopSlider({
  labels,
  index,
  onChange,
}: {
  labels: string[];
  index: number | null;
  onChange: (i: number) => void;
}) {
  const set = index != null;
  const at = set ? index : Math.floor((labels.length - 1) / 2);
  return (
    <SteppedSlider
      labels={labels}
      index={at}
      onChange={onChange}
      tapLabels
      unset={!set}
    />
  );
}

// ---------- 1 Bruk ----------

type Use = { key: string; title: string; hint: string; art: string };

const USES: Use[] = [
  {
    key: "discover",
    title: "Oppdage nye steder", // [F]
    hint: "Kafeer, parker og andre steder i byen din.", // [F]
    art: "explore",
  },
  {
    key: "do",
    title: "Finne noe å gjøre", // [F]
    hint: "Opplevelser og arrangementer.", // [F]
    art: "events",
  },
  {
    key: "meet",
    title: "Møte nye folk", // [F]
    hint: "Være med der andre møtes.", // [F]
    art: "meet",
  },
  {
    key: "groups",
    title: "Bli med i grupper", // [F]
    hint: "Folk med de samme interessene.", // [F]
    art: "groups",
  },
  {
    key: "plan",
    title: "Planlegge noe", // [F]
    hint: "Sveip med venner og bli enige om hvor dere skal.", // [F]
    art: "plan",
  },
  {
    key: "save",
    title: "Lagre favoritter", // [F]
    hint: "Steder og opplevelser du vil huske.", // [F]
    art: "save",
  },
  {
    key: "share",
    title: "Tipse om steder", // [F]
    hint: "Del en kafé, en park eller et utsiktspunkt.", // [F]
    art: "share",
  },
  {
    key: "review",
    title: "Skrive anmeldelser", // [F]
    hint: "Si hva du synes om steder og opplevelser.", // [F]
    art: "review",
  },
  {
    key: "start",
    title: "Starte en gruppe", // [F]
    hint: "Samle folk rundt noe du liker.", // [F]
    art: "start",
  },
  {
    key: "host",
    title: "Arrangere opplevelser", // [F]
    hint: "Alt fra en liten tur til et stort arrangement.", // [F]
    art: "creator",
  },
  {
    key: "venue",
    title: "Vise fram stedet mitt", // [F]
    hint: "Ett eller flere steder: kafé, butikk eller noe annet.", // [F]
    art: "business",
  },
  {
    key: "list",
    title: "Tilby et lokale", // [F]
    hint: "La andre arrangere noe hos deg.", // [F]
    art: "list",
  },
  {
    key: "market",
    title: "Markedsføre noe", // [F]
    hint: "Et merke eller et produkt, gjennom sponsing.", // [F]
    art: "market",
  },
  {
    key: "collab",
    title: "Samarbeide med andre", // [F]
    hint: "Arrangere sammen med skapere og steder.", // [F]
    art: "collab",
  },
];
const USE_GROUPS: [string, string[]][] = [
  [
    "Finne og være med", // [F]
    ["discover", "do", "meet", "groups", "plan", "save"],
  ],
  ["Dele og lage", ["share", "review", "start", "host"]], // [F]
  ["Steder, merker og samarbeid", ["venue", "list", "market", "collab"]], // [F]
];
/** What the third group sets up after sign-in, named in the note. */
const USE_LATER: [string, string][] = [
  ["venue", "steder"], // [F]
  ["list", "lokaler"], // [F]
  ["market", "markedsføring"], // [F]
  ["collab", "samarbeid"], // [F]
];
const FIRST_USES = USE_GROUPS[0] ?? ["", []];
const HIDDEN_USES = USE_GROUPS.slice(1).flatMap(([, keys]) => keys);

function noteFor(use: readonly string[]): string {
  const w = USE_LATER.filter(([k]) => use.includes(k)).map(([, n]) => n);
  if (!w.length) return "";
  const list =
    w.length > 1
      ? `${w.slice(0, -1).join(", ")} og ${w[w.length - 1]}`
      : (w[0] ?? "");
  return `${list.charAt(0).toLocaleUpperCase("nb")}${list.slice(1)} setter du opp etter at du har laget kontoen.`; // [F]
}

/** The card's drawing, when the art export carries it (`use_<art>`). */
function UseArt({ art }: { art: string }) {
  const name = `use_${art}`;
  if (!(name in SCENES)) return <View style={{ width: 44, height: 44 }} />;
  return <SceneView name={name as SceneName} style={{ width: 44 }} />;
}

function UseCard({
  use,
  checked,
  onPress,
}: {
  use: Use;
  checked: boolean;
  onPress: () => void;
}) {
  const big = useBig();
  return (
    <Pressable
      className="flex-1"
      fill
      accessibilityRole="checkbox"
      accessibilityLabel={`${use.title}. ${use.hint}`}
      accessibilityState={{ checked }}
      onPress={onPress}
      contentClassName={`rounded-md bg-surface px-3 pb-3 pt-2 ${
        big ? "flex-row items-center gap-3 pr-12" : "gap-1"
      } border ${checked ? "border-ink" : "border-line"}`}
      contentStyle={big ? undefined : { minHeight: 120 }}
    >
      <UseArt art={use.art} />
      <View className={big ? "flex-1 gap-1" : "gap-1 pr-6"}>
        <Text variant="title">{use.title}</Text>
        <Text variant="caption" tone="muted">
          {use.hint}
        </Text>
      </View>
      <View className="absolute right-3 top-3">
        <OnbMark checked={checked} square />
      </View>
      <PickedRing on={checked} />
    </Pressable>
  );
}

function UseCards({ keys, label }: { keys: readonly string[]; label: string }) {
  const use = useOnbDraft((s) => s.answers.use);
  const answer = useOnbDraft((s) => s.answer);
  const big = useBig();
  const toggle = (k: string) =>
    answer({
      use: use.includes(k) ? use.filter((x) => x !== k) : [...use, k],
    });
  const cards = keys
    .map((k) => USES.find((u) => u.key === k))
    .filter((u): u is Use => !!u);
  const rows: Use[][] = [];
  const per = big ? 1 : 2;
  for (let i = 0; i < cards.length; i += per)
    rows.push(cards.slice(i, i + per));
  return (
    <View className="gap-3" accessibilityLabel={label}>
      {rows.map((row) => (
        <View key={row[0]?.key} className="flex-row gap-3">
          {row.map((u) => (
            <UseCard
              key={u.key}
              use={u}
              checked={use.includes(u.key)}
              onPress={() => toggle(u.key)}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

function BrukPage({ n }: StepPageProps) {
  const use = useOnbDraft((s) => s.answers.use);
  const hidden = use.filter((k) => HIDDEN_USES.includes(k)).length;
  // The creator and business uses open from one row; open on arrival when
  // one of them is already picked, its badge counting them while closed.
  const [more, setMore] = useState(hidden > 0);
  const note = noteFor(use);
  const scrollRef = useRef<ScrollView>(null);
  const reduced = useReducedMotion();
  const toggleMore = () => {
    const open = !more;
    setMore(open);
    // Opening brings the new groups into view, as the prototype's
    // scrollIntoView does (audit b14); they sit at the end of the page.
    if (open)
      setTimeout(
        () => scrollRef.current?.scrollToEnd({ animated: !reduced }),
        60,
      );
  };
  return (
    <OnbPage
      scrollRef={scrollRef}
      eyebrow={eyebrowOf(n)}
      title="Hvordan vil du bruke ThirdPlace?" // [F]
      sub="Velg alt som passer." // [F]
    >
      <UseCards keys={FIRST_USES[1]} label={FIRST_USES[0]} />
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: more }}
        onPress={toggleMore}
        contentClassName="min-h-14 flex-row items-center gap-3 rounded-md border border-line bg-surface px-3 py-2"
      >
        <View className="flex-1 gap-px">
          <Text variant="body" weight="semibold">
            {"Flere måter" /* [F] */}
          </Text>
          <Text variant="label" tone="muted">
            {USE_GROUPS.slice(1)
              .map(([g]) => g)
              .join(" · ")}
          </Text>
        </View>
        {!more && hidden > 0 ? (
          <View className="min-w-6 items-center justify-center rounded-full bg-ink px-2 py-px">
            <Text variant="caption" tone="onInk" weight="semibold">
              {hidden}
            </Text>
          </View>
        ) : null}
        <Icon
          name={more ? "chevron-up" : "chevron-down"}
          size="md"
          tone="ink"
        />
      </Pressable>
      {more
        ? USE_GROUPS.slice(1).map(([g, keys]) => (
            <View key={g} className="gap-3">
              <Text variant="label" tone="muted" weight="semibold">
                {g}
              </Text>
              <UseCards keys={keys} label={g} />
            </View>
          ))
        : null}
      {note ? (
        <Text variant="label" tone="muted" accessibilityLiveRegion="polite">
          {note}
        </Text>
      ) : null}
    </OnbPage>
  );
}

// ---------- 6 Avstand ----------

/** Preferanser's DISTANCE words, one per stop of DIST_STOPS_M. */
const DIST_LABELS = [
  "1 km",
  "5 km",
  "10 km",
  "25 km",
  "50 km",
  "Uansett avstand",
];
// art2.js DPINS: the ring each of the eleven pins sits on.
const DPIN_RING = [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5];

/** The prototype's ART2.reachState: rings filled up to the answer, its edge,
 *  the pins inside; the last stop fills every ring and the far glow. */
function reachOn(i: number | null): Record<string, boolean> {
  const on: Record<string, boolean> = {};
  if (i == null) return on;
  if (i === 5) {
    for (let k = 0; k < 5; k++) on[`d${k}`] = true;
    on.far = true;
  } else {
    for (let k = 0; k <= i; k++) on[`d${k}`] = true;
    on[`e${i}`] = true;
  }
  DPIN_RING.forEach((ring, j) => {
    if (ring <= i) on[`p${j}`] = true;
  });
  return on;
}

function AvstandPage({ n }: StepPageProps) {
  const dist = useOnbDraft((s) => s.answers.dist);
  const answer = useOnbDraft((s) => s.answer);
  const big = useBig();
  const set = dist != null;
  return (
    <OnbPage
      eyebrow={eyebrowOf(n)}
      title="Hvor langt drar du gjerne?" // [F]
      sub="Velg det som passer best." // [F]
      art={big ? null : <Stage name="reach" on={reachOn(dist)} maxW={420} />}
    >
      <View className="gap-2">
        {set ? (
          <Text variant="display" importantForAccessibility="no">
            {DIST_LABELS[dist]}
          </Text>
        ) : (
          <Text
            variant="body"
            tone="muted"
            weight="semibold"
            importantForAccessibility="no"
          >
            {"Velg avstand" /* [F] */}
          </Text>
        )}
        <StopSlider
          labels={DIST_LABELS}
          index={dist}
          onChange={(i) => answer({ dist: i })}
        />
      </View>
    </OnbPage>
  );
}

// ---------- 7 Tid på dagen ----------

const TIMES: [string, string, PinGlyphName][] = [
  ["Morgen", "Før kl. 12.00", "weather-sunset-up"],
  ["Ettermiddag", "Mellom kl. 12.00 og 17.00", "white-balance-sunny"],
  ["Kveld", "Etter kl. 17.00", "weather-night"],
];

// The Filtre pre-set line (the prototype's PRESET): the first page on the
// route that has one says «Filtre på kartet», the others «Filtre».
const PRESET_STEPS: StepId[] = [7, 17, 18, 19];
const presetWhere = (n: StepId) =>
  QORDER.find((x) => PRESET_STEPS.includes(x)) === n
    ? "Filtre på kartet" // [F]
    : "Filtre";

function TidPage({ n }: StepPageProps) {
  const time = useOnbDraft((s) => s.answers.time);
  const answer = useOnbDraft((s) => s.answer);
  const colors = useThemeColors();
  const big = useBig();
  // The café shows the time picked last; before a pick, the afternoon waits.
  const timeOn = { [time[time.length - 1] ?? "Ettermiddag"]: true };
  const toggle = (t: string) =>
    answer({
      time: time.includes(t) ? time.filter((x) => x !== t) : [...time, t],
    });
  return (
    <OnbPage
      eyebrow={eyebrowOf(n)}
      title="Når passer det deg best?" // [F]
      sub="Velg alt som passer." // [F]
      art={
        big ? null : (
          // The prototype draws the café at ≈300 pt on a 390 pt phone (audit b18).
          <Stage name="dayCafe" on={timeOn} wait={!time.length} maxW={300} />
        )
      }
      preset={`Svaret ditt er forhåndsvalgt i ${presetWhere(n)}, under Tid på dagen.`} // [F]
    >
      {/* Divider rows, as the prototype's .trows (audit b18), not a card. */}
      <View>
        {TIMES.map(([label, hint, glyph], i) => {
          const checked = time.includes(label);
          return (
            <Pressable
              key={label}
              accessibilityRole="checkbox"
              accessibilityLabel={`${label}. ${hint}`}
              accessibilityState={{ checked }}
              onPress={() => toggle(label)}
              feedback="none"
              contentClassName={`min-h-14 flex-row items-center gap-3 py-2 pl-3 pr-4 ${
                i > 0 ? "border-t border-line" : ""
              }`}
            >
              <View
                className={`h-9 w-9 items-center justify-center rounded-sm ${
                  checked ? "bg-ink" : "bg-surfaceMuted"
                }`}
              >
                <PinGlyph
                  name={glyph}
                  size={20}
                  color={String(checked ? colors.onInk : colors.ink)}
                />
              </View>
              <View className="flex-1 gap-px">
                <Text variant="body" weight={checked ? "semibold" : "regular"}>
                  {label}
                </Text>
                <Text variant="caption" tone="muted">
                  {hint}
                </Text>
              </View>
              <OnbMark checked={checked} square />
            </Pressable>
          );
        })}
      </View>
    </OnbPage>
  );
}

// ---------- 9–12 the three-stop scales ----------

type ScaleKey = "persona" | "plan" | "social" | "energy";
type ScaleDef = {
  key: ScaleKey;
  title: string;
  /** Preferanser's options, the stored words. */
  opts: string[];
  /** The stops' labels when they are not the options themselves. */
  labels?: string[];
  /** The answer in the person's words, over the slider. */
  say: string[];
  scene: SceneName;
  /** The scene's layer for each option, in order. */
  layers: string[];
  /** The layer that waits before an answer. */
  rest: string;
};

const SCALES: Record<9 | 10 | 11 | 12, ScaleDef> = {
  9: {
    key: "persona",
    title: "Hvordan liker du å være sammen med andre?", // [F]
    opts: ["Introvert", "Ambivert", "Ekstrovert"],
    // Broken over two lines: three long stops share one row.
    labels: [
      "Jeg lader\ni ro", // [F]
      "Litt av\nbegge", // [F]
      "Jeg får energi\nav folk", // [F]
    ],
    say: [
      "Jeg lader i ro.", // [F]
      "Litt av begge.", // [F]
      "Jeg får energi av folk.", // [F]
    ],
    scene: "room",
    layers: ["Introvert", "Ambivert", "Ekstrovert"],
    rest: "Ambivert",
  },
  10: {
    key: "plan",
    title: "Planlegger du, eller tar du det på sparket?", // [F]
    opts: ["Spontan", "Fleksibel", "Planlegger"],
    say: [
      "Jeg bestemmer meg der og da.", // [F]
      "En plan, men den kan endres.", // [F]
      "Jeg liker å vite på forhånd.", // [F]
    ],
    scene: "planWall",
    layers: ["Spontan", "Fleksibel", "Planlegger"],
    rest: "Fleksibel",
  },
  11: {
    key: "social",
    title: "Hvor store grupper trives du i?", // [F]
    opts: ["Liten gruppe", "Middels", "Stor"],
    say: [
      "Noen få, så alle kan prate.", // [F]
      "Nok til at det blir liv.", // [F]
      "Jo flere, jo bedre.", // [F]
    ],
    scene: "picnic",
    layers: ["s", "m", "l"],
    rest: "m",
  },
  12: {
    key: "energy",
    title: "Hvilket tempo liker du?", // [F]
    opts: ["Rolig", "Balansert", "Høy"],
    say: [
      "Rolige ting i eget tempo.", // [F]
      "Litt fart, litt ro.", // [F]
      "Fart, bevegelse og liv.", // [F]
    ],
    scene: "park",
    layers: ["Rolig", "Balansert", "Høy"],
    rest: "Balansert",
  },
};

function ScalePage({ n }: StepPageProps) {
  const c = SCALES[n as 9 | 10 | 11 | 12];
  const value = useOnbDraft((s) => s.answers[c.key]);
  const answer = useOnbDraft((s) => s.answer);
  const big = useBig();
  const i = value ? c.opts.indexOf(value) : -1;
  const set = i >= 0;
  const on = { [(set ? c.layers[i] : null) ?? c.rest]: true };
  return (
    <OnbPage
      eyebrow={eyebrowOf(n)}
      title={c.title}
      sub="Ingen riktige svar." // [F]
      art={big ? null : <Stage name={c.scene} on={on} wait={!set} maxW={420} />}
    >
      <View className="gap-2">
        <Text
          variant="title"
          tone={set ? "ink" : "muted"}
          weight={set ? undefined : "medium"}
          className="text-center"
          importantForAccessibility="no"
        >
          {set ? c.say[i] : "Velg det som passer best." /* [F] */}
        </Text>
        <StopSlider
          labels={c.labels ?? c.opts}
          index={set ? i : null}
          onChange={(k) =>
            answer({ [c.key]: c.opts[k] } as Partial<OnbAnswers>)
          }
        />
      </View>
    </OnbPage>
  );
}

// ---------- 13 Forbruk ----------

const SPEND: [string, number, string][] = [
  ["Budsjett", 1, "b"],
  ["Moderat", 2, "m"],
  ["Raus", 3, "r"],
];

function ForbrukPage({ n }: StepPageProps) {
  const spend = useOnbDraft((s) => s.answers.spend);
  const answer = useOnbDraft((s) => s.answer);
  const big = useBig();
  // The café table follows the answer (no amounts); Moderat waits before one.
  const layer = SPEND.find(([l]) => l === (spend ?? "Moderat"))?.[2] ?? "m";
  return (
    <OnbPage
      eyebrow={eyebrowOf(n)}
      title="Hvor mye bruker du gjerne når du er ute?" // [F]
      sub="Velg det som passer best." // [F]
      art={
        big ? null : (
          <Stage name="spend" on={{ [layer]: true }} wait={!spend} maxW={420} />
        )
      }
    >
      <View className="gap-3" accessibilityRole="radiogroup">
        {SPEND.map(([label, kr]) => (
          <OptionRow
            key={label}
            label={label}
            checked={spend === label}
            onPress={() => answer({ spend: label })}
          >
            <Text
              variant="label"
              tone="muted"
              weight="semibold"
              importantForAccessibility="no"
            >
              {Array(kr).fill("kr").join(" ")}
            </Text>
          </OptionRow>
        ))}
      </View>
    </OnbPage>
  );
}

// ---------- 14 Alkohol ----------

const ALC: [string, string][] = [
  ["Nei", "nei"],
  ["Av og til", "av"],
  ["Ofte", "gj"],
];

function AlkoholPage({ n }: StepPageProps) {
  const alc = useOnbDraft((s) => s.answers.alc);
  const answer = useOnbDraft((s) => s.answer);
  const big = useBig();
  // The counter follows the answer; «Av og til» waits before one.
  const layer = ALC.find(([l]) => l === (alc ?? "Av og til"))?.[1] ?? "av";
  return (
    <OnbPage
      eyebrow={eyebrowOf(n)}
      title="Drikker du alkohol?" // [F]
      sub="Velg det som passer best." // [F]
      art={
        big ? null : (
          <Stage name="bar" on={{ [layer]: true }} wait={!alc} maxW={420} />
        )
      }
    >
      <View className="gap-3" accessibilityRole="radiogroup">
        {ALC.map(([label]) => (
          <OptionRow
            key={label}
            label={label}
            checked={alc === label}
            onPress={() => answer({ alc: label })}
          />
        ))}
      </View>
    </OnbPage>
  );
}

// ---------- The defs ----------

export const RHYTHM_STEPS: StepDefs = {
  1: { Page: BrukPage, question: true },
  6: { Page: AvstandPage, question: true },
  7: { Page: TidPage, question: true },
  9: { Page: ScalePage, question: true },
  10: { Page: ScalePage, question: true },
  11: { Page: ScalePage, question: true },
  12: { Page: ScalePage, question: true },
  13: { Page: ForbrukPage, question: true },
  14: { Page: AlkoholPage, question: true },
};
