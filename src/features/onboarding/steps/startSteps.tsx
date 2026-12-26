// The onboarding's first pages (prototype v69): «Slik blir det» (INTRO), Navn
// (2), Fødselsdag (AGE) with the under-18 page, Område (AREA) and the one
// pause (PB). The shell draws the header, the footer button and the step
// change; these pages draw their bodies. Live text over a drawing (the name,
// the date, the area) is RN Text placed with sceneBox, never SVG text.
//
// Under 18 (TP-D-001): Fortsett on an under-18 date stays on the page
// (onNext → false), drops the draft (storage and memory) and opens the
// prototype's under-18 page as a full-screen Overlay over the shell. The rest
// of what was typed is held only in this module's memory while that page is
// open: «Rett opp datoen» (and system back) puts it back and returns to the
// boxes; «Avslutt» forgets it and goes to Welcome.
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import {
  AccessibilityInfo,
  Keyboard,
  ScrollView,
  TextInput,
  View,
  type LayoutChangeEvent,
  type TextInputInstance,
  type ScrollViewInstance,
  type HostInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { create } from "zustand";

import { MARKER_LABEL } from "@/components/map/services/markerCategory";
import { ErrorLine } from "@/components/auth/ErrorLine";
import { AreaChips } from "@/components/pickers/AreaChips";
import {
  Button,
  Chip,
  ICON_SLOP,
  Icon,
  type IconName,
  Input,
  Overlay,
  Pressable,
  SearchBar,
  Text,
  TextScaleCap,
  useInAppTextScale,
  useCursorColors,
} from "@/components/ui";
import { interestById } from "@/fixtures/catalog/interests";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useTextScale } from "@/lib/a11yPrefs";
import { resetTo } from "@/lib/navigation";
import { resetOrigin, setOriginArea } from "@/lib/origin";
import { colors, mapPalette, useScheme, useThemeColors } from "@/theme";
import { fontFamilyFor } from "@/theme/fonts";

import { NAME_MAX, SEARCH_MAX } from "../data/limits";
import { checkBirthday } from "../age";
import { SceneView, sceneBox } from "../art/SceneView";
import { SCENES } from "../art/scenes.generated";
import { draftOf, dropDraft, useOnbDraft, type OnbDraft } from "../draft";
import { AGE, AREA, INTRO, PB } from "../flow";
import { OnbStage } from "../motion/stage";
import { rectOf } from "../motion/TokenFlight";
import { areaBySlug, areaSlug, nearestAreaToPhone, type NearMe } from "./area";
import { ONB_BODY, OnbPage, OnbTitle, useScrollToWhileTyping } from "./OnbPage";
import { PauseSentence, type Bit } from "./PauseSentence";
import type { StepDefs, StepPageProps } from "./types";

// ---------- shared ----------

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";

// Android refuses a text of size 0 with letter spacing (a red box at the
// first commit, before the drawing has a width).
const textSize = (n: number) => Math.max(1, n);

/** A drawing's width, for text sized to it (the prototype's cqw). */
function useWidth(): [number, (e: LayoutChangeEvent) => void] {
  const [w, setW] = useState(0);
  const onLayout = useCallback(
    (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width),
    [],
  );
  return [w, onLayout];
}

const clamp = (lo: number, v: number, hi: number) =>
  Math.max(lo, Math.min(v, hi));

// ---------- 34 «Slik blir det» ----------

/** The journey's stops in its own units (art3.js JR.pts): home, the four
 *  parts, the café. The pin layer is drawn at the first. */
const JR_PTS: readonly [number, number][] = [
  [57, 116],
  [64, 152],
  [112, 182],
  [172, 188],
  [233, 164],
  [181, 117],
];
const JR = SCENES.journey;
const PILL_BOX_W = 200;
const PILL_BOX_H = 40;
const JPILLS: readonly [string, string, number, number][] = [
  ["home", "Hjem", 54, 45], // [F]
  ["work", "Jobb", 262, 27], // [F]
  ["cafe", "Ditt tredje sted", 160, 31], // [F]
];
type PartColour = "water" | "eat" | "nature" | "ink";
/** The stop discs' radius in the drawing's units (art3.js). */
const STOP_R = 9.4;
// Filled glyphs, on the legend and on the drawing's four stop discs, as the
// prototype's (parity audit 2026-12-13 M10).
const INTRO_PARTS: readonly [PartColour, IconName, string, string][] = [
  ["water", "person", "Hvem du er", "Navn, alder og hvor du vil utforske."], // [F]
  [
    "eat",
    "cafe",
    "Steder du liker",
    "Velg typer steder, og sveip gjennom noen av dem.",
  ], // [F]
  ["nature", "compass", "Byen din", "Lys opp kartet med interessene dine."], // [F]
  [
    "ink",
    "chatbubble",
    "Litt mer om deg",
    "Svar på det som passer. Resten kan du hoppe over.",
  ], // [F]
];
const END_ON: Record<string, boolean> = Object.fromEntries(
  [
    "home",
    "work",
    "cafe",
    "r0",
    "r1",
    "r2",
    "r3",
    "r4",
    "s0",
    "s1",
    "s2",
    "s3",
    "city",
    "glow",
    "me",
  ].map((k) => [k, true]),
);

/** The pin layer moved to a stop: its own XML in a translated group (A4: the
 *  layer is swapped whole, no SVG prop animates). */
function meAt(xml: string, k: number): string {
  const [x0, y0] = JR_PTS[0] ?? [0, 0];
  const [x, y] = JR_PTS[k] ?? [x0, y0];
  if (k === 0) return xml;
  return xml
    .replace(
      /^(<svg[^>]*>)/,
      `$1<g transform="translate(${x - x0} ${y - y0})">`,
    )
    .replace(/<\/svg>\s*$/, "</g></svg>");
}

const LEG = 620;
const HOLD = 260;

function IntroPage(_: StepPageProps) {
  const reduced = useReducedMotion();
  const c = useThemeColors();
  const scheme = useScheme();
  const [w, onLayout] = useWidth();
  const [onS, setOn] = useState<Record<string, boolean>>({});
  const [meS, setMeStop] = useState(0);
  /** The row being walked: -1 none yet (all dim), 4 all lit. */
  const [rowS, setRow] = useState(-1);
  const [phaseS, setPhase] = useState<"play" | "ended">("play");
  // Reduced motion shows the end and no corner button.
  const on = reduced ? END_ON : onS;
  const meStop = reduced ? 5 : meS;
  const row = reduced ? 4 : rowS;
  const phase = reduced ? "still" : phaseS;
  const [run, setRun] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const stop = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);
  const toEnd = useCallback(() => {
    stop();
    setOn(END_ON);
    setMeStop(5);
    setRow(4);
  }, [stop]);

  useEffect(() => {
    if (reduced) return;
    const lit: Record<string, boolean> = {};
    const set = (...ks: string[]) => {
      ks.forEach((k) => (lit[k] = true));
      setOn({ ...lit });
    };
    let t = 0;
    const at = (d: number, f: () => void) => {
      t += d;
      timers.current.push(setTimeout(f, t));
    };
    // The three places and their pills are all up by ~0.7 s, as in the
    // prototype (audit 2026-12-09 a11).
    at(run ? 0 : 150, () => set("home"));
    at(250, () => set("work"));
    at(250, () => set("cafe"));
    at(450, () => set("me"));
    for (let k = 0; k < 5; k++) {
      at(k ? HOLD : 520, () => set(`r${k}`));
      // The leg's end: the pin at the next stop (it hops; see the report).
      const end = t + LEG;
      timers.current.push(
        setTimeout(() => {
          setMeStop(k + 1);
          if (k < 4) {
            set(`s${k}`, ...(k === 2 ? ["city"] : []));
            setRow(k);
          } else {
            set("glow");
            setRow(4);
          }
        }, end),
      );
      if (k < 4) t += LEG;
    }
    timers.current.push(setTimeout(() => setPhase("ended"), t + LEG + 700));
    return stop;
  }, [run, reduced, stop]);

  const jump = useCallback(() => {
    if (phase !== "play") return;
    toEnd();
    setPhase("ended");
  }, [phase, toEnd]);

  const replay = useCallback(() => {
    stop();
    setOn({});
    setMeStop(0);
    setRow(-1);
    setPhase("play");
    setRun((r) => r + 1);
  }, [stop]);

  const meXml = JR[scheme].layers.find((l) => l.id === "me")?.xml ?? "";
  const xmlFor = meStop ? { me: meAt(meXml, meStop) } : undefined;
  const pillSize = clamp(10, w * 0.039, 13);

  return (
    // Its own frame: the drawing sits centred in the room left over and the
    // legend rests above the footer, as in the prototype (audit 2026-12-09
    // a12). Other pages run top down (OnbPage).
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ flexGrow: 1 }}
      showsVerticalScrollIndicator={false}
    >
      <View className={`${ONB_BODY} grow`}>
        <OnbTitle
          title="Ditt tredje sted" // [F]
          sub="Ikke hjemme, ikke på jobben, men stedet der du treffer folk. Fire deler, så lager du kontoen. Det meste kan du hoppe over." // [F]
        />
        <View className="grow justify-center">
          <View onLayout={onLayout}>
            <Pressable
              onPress={jump}
              accessible={false}
              importantForAccessibility="no-hide-descendants"
            >
              <OnbStage name="journey" on={on} xmlFor={xmlFor}>
                {/* The pills are part of the drawing: they keep its size when
                    the phone's text is larger, or «Ditt tredje sted» grew over
                    the café's awning (onboarding walk 2026-12-21, 1.3). */}
                <TextScaleCap.Provider value={1}>
                  {JPILLS.map(([k, label, x, y]) => {
                    const third = k === "cafe";
                    if (!third && w > 0 && w <= 230) return null;
                    return (
                      <View
                        key={k}
                        pointerEvents="none"
                        className="absolute items-center justify-center"
                        style={{
                          left: `${(x / JR.w) * 100}%`,
                          top: `${(y / JR.h) * 100}%`,
                          // A box centred on the anchor, wide enough for the
                          // longest label: a zero-size anchor left Android's Text
                          // no width and the pills came out empty (audit 0673).
                          width: PILL_BOX_W,
                          height: PILL_BOX_H,
                          marginLeft: -PILL_BOX_W / 2,
                          marginTop: -PILL_BOX_H / 2,
                          opacity: on[k] ? 1 : 0,
                        }}
                      >
                        <View
                          className={`rounded-full border px-3 py-1 ${
                            third
                              ? "border-ink bg-ink"
                              : "border-line bg-surface"
                          }`}
                        >
                          <Text
                            variant="caption"
                            weight="semibold"
                            tone={third ? "onInk" : "ink"}
                            numberOfLines={1}
                            style={{
                              fontSize: third && w <= 230 ? 10 : pillSize,
                            }}
                          >
                            {label}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </TextScaleCap.Provider>
                {INTRO_PARTS.map(([g, icon], i) => {
                  const pt = JR_PTS[i + 1];
                  if (!pt || !on[`s${i}`]) return null;
                  const d = (STOP_R * 2 * w) / JR.w;
                  return (
                    <View
                      key={icon}
                      pointerEvents="none"
                      className="absolute items-center justify-center"
                      style={{
                        left: `${(pt[0] / JR.w) * 100}%`,
                        top: `${(pt[1] / JR.h) * 100}%`,
                        width: d,
                        height: d,
                        marginLeft: -d / 2,
                        marginTop: -d / 2,
                      }}
                    >
                      {/* sm (16) scaled to 60 % of the disc. */}
                      <View style={{ transform: [{ scale: (d * 0.6) / 16 }] }}>
                        <Icon
                          name={icon}
                          size="sm"
                          tone={g === "ink" ? "onInk" : "onMedia"}
                        />
                      </View>
                    </View>
                  );
                })}
              </OnbStage>
            </Pressable>
            {phase !== "still" ? (
              <Pressable
                onPress={phase === "play" ? jump : replay}
                accessibilityRole="button"
                accessibilityLabel={
                  phase === "play" ? "Hopp til slutten" : "Spill av på nytt" // [F]
                }
                hitSlop={ICON_SLOP}
                press="small"
                className="absolute bottom-0 right-0"
              >
                <View
                  className="items-center justify-center rounded-full border border-line bg-surface"
                  style={{ width: 32, height: 32 }}
                >
                  <Icon
                    name={
                      phase === "play" ? "play-skip-forward-outline" : "refresh"
                    }
                    size="sm"
                    tone="muted"
                  />
                </View>
              </Pressable>
            ) : null}
          </View>
        </View>
        {/* The four parts as a list, each with its line: the lines were
            only in the screen reader's labels, and the centred wrap broke
            three and one (phone walk 2026-12-26). */}
        <View
          className="gap-3"
          accessibilityLabel="Det du skal gjøre" // [F]
          accessibilityRole="list"
        >
          {INTRO_PARTS.map(([g, icon, t, d], i) => {
            const fill = g === "ink" ? c.ink : mapPalette[g];
            const dim = row < 4 && i > row;
            const cur = row === i;
            return (
              <View
                key={t}
                accessible
                accessibilityLabel={`${t}: ${d}`}
                className="flex-row items-center gap-3"
                style={{ opacity: dim ? 0.35 : 1 }}
              >
                <View
                  className={`items-center justify-center rounded-full ${
                    cur ? "border-2 border-ink" : ""
                  }`}
                  style={{ width: 32, height: 32, backgroundColor: fill }}
                >
                  <Icon
                    name={icon}
                    size="sm"
                    tone={g === "ink" ? "onInk" : "onMedia"}
                  />
                </View>
                <View className="flex-1">
                  <Text variant="label">{t}</Text>
                  <Text variant="caption" tone="muted">
                    {d}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

// ---------- 2 Navn ----------

/** The sticker's white field (art5.js TAG.name), in % of the drawing. */
const TAG_NAME = [29.67, 66.5, 20.67, 10.5] as const;

// «Fortsett» pressed while Navn or Fødselsdag is not done: a count each, so a
// second press focuses the field again. The page says why at its field, as in
// the prototype; the footer shows no line (audit 0674).
const useTried = create<{ name: number; bday: number }>()(() => ({
  name: 0,
  bday: 0,
}));
const NAME_ERR = "Skriv inn navnet ditt."; // [F]

function NamePage(_: StepPageProps) {
  const name = useOnbDraft((s) => s.name);
  const patch = useOnbDraft((s) => s.patch);
  const tried = useTried((s) => s.name);
  const field = useRef<TextInputInstance | null>(null);
  useEffect(() => {
    if (tried) field.current?.focus();
  }, [tried]);
  useEffect(() => () => useTried.setState({ name: 0 }), []);
  const big = useTextScale() > 1;
  const [w, onLayout] = useWidth();
  const nm = firstName(name);
  const nl = Math.max(4, [...nm].length);
  const tagSize = Math.max(9, Math.min(w * 0.055, (w * 0.25) / nl));
  const art = big ? null : (
    <View
      onLayout={onLayout}
      className="w-full self-center"
      style={{ maxWidth: 340 }}
    >
      <OnbStage name="nameTag" on={{ blank: !nm, named: !!nm }}>
        <View
          pointerEvents="none"
          className="items-center justify-center"
          style={[
            sceneBox("nameTag", TAG_NAME, "percent"),
            { transform: [{ rotate: "-2deg" }] },
          ]}
        >
          <Text
            numberOfLines={1}
            // Shrinks rather than cut: «Ahmed» showed as «Ahm…» at the old
            // size (0.3 of the width per letter left no room for wide ones).
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            weight="bold"
            style={{
              color: colors.ink, // the sticker is white in both themes
              fontSize: tagSize,
              lineHeight: tagSize * 1.1,
              letterSpacing: -0.3,
            }}
          >
            {nm}
          </Text>
        </View>
      </OnbStage>
    </View>
  );
  return (
    <OnbPage
      title="Hva heter du?" // [F]
      sub="Andre ser bare fornavnet ditt." // [F]
      art={art}
      keyboardEnd
    >
      <Input
        inputRef={field}
        label="Navn"
        error={tried && !name.trim() ? NAME_ERR : undefined}
        errorIcon
        placeholder="Fornavn Etternavn" // [F]
        value={name}
        onChangeText={(v) => patch({ name: v })}
        maxLength={NAME_MAX}
        // Only the first letter by itself: «de la» stays as typed, and a long
        // name shows from its start once the field is left (walk 2026-12-12
        // S8).
        autoCapitalize="sentences"
        onBlur={() => field.current?.setSelection(0, 0)}
        autoComplete="name"
        // No autofocus: the keyboard would hide the drawing before it is
        // seen (audit 0681); a tap on Fortsett with no name focuses it.
      />
    </OnbPage>
  );
}

// ---------- 31 Fødselsdag ----------

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mai",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Okt",
  "Nov",
  "Des",
]; // [F]
const BD_ERR = "Sjekk datoen. Skriv dag, måned og år, for eksempel 24 06 1995."; // [F]
type BdKey = "d" | "m" | "y";
const BD: readonly [BdKey, string, string, number][] = [
  ["d", "Dag", "DD", 2], // [F] labels and placeholders
  ["m", "Måned", "MM", 2],
  ["y", "År", "ÅÅÅÅ", 4],
];
type BdParts = Record<BdKey, string>;
const partsOf = (bday: string): BdParts => {
  const m = /^(\d\d)\.(\d\d)\.(\d{4})$/.exec(bday);
  return { d: m?.[1] ?? "", m: m?.[2] ?? "", y: m?.[3] ?? "" };
};
const bdFull = (p: BdParts) => !!p.d && !!p.m && p.y.length === 4;
/** The draft's date: whole (dd.mm.åååå), «…» while part typed, else empty. */
const composeBday = (p: BdParts) =>
  bdFull(p)
    ? `${p.d.padStart(2, "0")}.${p.m.padStart(2, "0")}.${p.y}`
    : p.d || p.m || p.y
      ? "…"
      : "";
const bdStatus = (bday: string) => checkBirthday(bday).status;
/** Which boxes are wrong once the date is whole (the prototype also marks them
 *  after a press on an unfinished date; here the footer's line says so). */
function bdBad(p: BdParts, tried = false): Record<BdKey, boolean> | null {
  const st = bdStatus(composeBday(p));
  if (st === "ok" || st === "underage" || !(tried || bdFull(p))) return null;
  const d = +p.d;
  const m = +p.m;
  const y = +p.y;
  const bad = {
    d: !p.d || d < 1 || d > 31,
    m: !p.m || m < 1 || m > 12,
    y: p.y.length !== 4 || y < 1900 || y > new Date().getFullYear(),
  };
  if (!bad.d && !bad.m && !bad.y) {
    bad.d = true; // 31.02, or a day still ahead
    bad.m = true;
  }
  return bad;
}
function leafParts(p: BdParts) {
  const d = +p.d;
  const m = +p.m;
  return {
    day:
      p.d.length === 1
        ? p.d
        : p.d.length === 2 && d >= 1 && d <= 31
          ? String(d)
          : "",
    mon: p.m && m >= 1 && m <= 12 ? MONTHS[m - 1] : "",
    yr: p.y.length === 4 ? p.y : "",
  };
}

/** The under-18 page's state: the date shown on it, and what was typed before
 *  the draft was dropped, kept in memory only while the page is open. */
const useUnder = create<{
  bday: string | null;
  held: OnbDraft | null;
}>()(() => ({ bday: null, held: null }));

/** Box to focus when the page comes back from «Rett opp datoen». */
let focusYear = false;

function onAgeNext(d: OnbDraft): false | void {
  if (bdStatus(d.bday) !== "underage") return;
  useUnder.setState({ bday: d.bday, held: { ...draftOf(d), step: AGE } });
  // Drops the stored draft and resets the one in memory; the page stays.
  void dropDraft();
  useOnbDraft.getState().patch({ step: AGE });
  return false;
}

const BIRTH = {
  mo: [37.33, 13.25, 25.33, 7],
  dd: [37.33, 21.5, 25.33, 15],
  // Raised 1.5 and sized down a little: at 37.5 the year's foot was cut by
  // the page's lower edge (onboarding walk 2026-12-21, 1.0 and 1.3).
  yy: [37.33, 36, 25.33, 6],
} as const;

function AgePage(_: StepPageProps) {
  // Ink caret and selection, as every field (walk 3 2026-12-25).
  const cursor = useCursorColors();
  const name = useOnbDraft((s) => s.name);
  const bday = useOnbDraft((s) => s.bday);
  const patch = useOnbDraft((s) => s.patch);
  const under = useUnder((s) => s.bday);
  const big = useTextScale() > 1;
  const textScale = useInAppTextScale();
  const [w, onLayout] = useWidth();
  const [p, setP] = useState<BdParts>(() => partsOf(bday));
  const [focus, setFocus] = useState<BdKey | null>(null);
  const refs = useRef<Record<BdKey, TextInputInstance | null>>({
    d: null,
    m: null,
    y: null,
  });
  // Pressed before the date is whole: mark the boxes and go to the first
  // wrong one; a date that is fine again forgets the press.
  const edited = useRef(false);
  const tried = useTried((s) => s.bday);
  const pRef = useRef(p);
  useEffect(() => {
    pRef.current = p;
  }, [p]);
  useEffect(() => {
    if (!tried) return;
    const b = bdBad(pRef.current, true);
    const k = BD.map(([x]) => x).find((x) => b?.[x]) ?? "d";
    refs.current[k]?.focus();
  }, [tried]);
  // A visit starts with no marks.
  useEffect(() => () => useTried.setState({ bday: 0 }), []);

  useEffect(() => {
    if (focusYear && !under) {
      focusYear = false;
      // timer-ok: the year box takes focus once the page has slid in.
      const t = setTimeout(() => refs.current.y?.focus(), 200);
      return () => clearTimeout(t);
    }
  }, [under]);

  const onBox = (k: BdKey, n: number, v: string) => {
    const digits = v.replace(/\D/g, "");
    // A whole date pasted into one box spreads over the boxes from there.
    if (digits.length > n) {
      const next = { ...p };
      let rest = digits;
      const keys = BD.map(([x]) => x);
      for (let j = keys.indexOf(k); j < BD.length && rest; j++) {
        const row = BD[j];
        if (!row) break;
        const [kj, , , nj] = row;
        next[kj] = rest.slice(0, nj);
        rest = rest.slice(nj);
      }
      setP(next);
      patch({ bday: composeBday(next) });
      return;
    }
    const next = { ...p, [k]: digits };
    setP(next);
    patch({ bday: composeBday(next) });
    const now = bdStatus(composeBday(next));
    if (now === "ok" || now === "underage") useTried.setState({ bday: 0 });
    // A full box moves on (the number pad has no «Neste»); a change marks the
    // key event that follows it, so Backspace that just emptied a box does
    // not also jump back (Android sends the change first; audit 0674).
    edited.current = true;
    setTimeout(() => {
      edited.current = false;
    }, 0);
    const i = BD.findIndex(([x]) => x === k);
    const nx = BD[i + 1];
    if (nx && digits.length === n && (p[k] ?? "").length < n)
      refs.current[nx[0]]?.focus();
  };

  const st = bdStatus(bday);
  const okNow = st === "ok" || st === "underage";
  const bad = bdBad(p, tried > 0 && !okNow);
  const lp = leafParts(p);
  const fName = firstName(name);
  const small = w > 0 && w <= 238;

  const art = big ? null : (
    <View
      onLayout={onLayout}
      className="w-full self-center"
      style={{ maxWidth: 340 }}
    >
      <OnbStage
        name="bdayCake"
        on={{ blankDay: !lp.day, blankYear: !lp.yr, lit: st === "ok" }}
      >
        {/* The calendar page's month, day and year are part of the drawing,
            sized to its width: they keep that size when the phone's text is
            larger, or the year ran out of its page and under the cake
            (onboarding walk 2026-12-21, font scale 1.3). */}
        <TextScaleCap.Provider value={1}>
          {!small ? (
            <View
              pointerEvents="none"
              className="items-center justify-center"
              style={sceneBox("bdayCake", BIRTH.mo, "percent")}
            >
              <Text
                weight="bold"
                numberOfLines={1}
                style={{
                  color: colors.surface, // white on the card's band, both themes
                  fontSize: textSize(w * 0.034),
                  lineHeight: w * 0.04,
                  letterSpacing: 1,
                  textTransform: "uppercase",
                }}
              >
                {lp.mon}
              </Text>
            </View>
          ) : null}
          <View
            pointerEvents="none"
            className="items-center justify-center"
            style={sceneBox("bdayCake", BIRTH.dd, "percent")}
          >
            <Text
              weight="bold"
              numberOfLines={1}
              style={{
                color: colors.ink, // the card is white in both themes
                fontSize: textSize(w * 0.1),
                lineHeight: w * 0.11,
                letterSpacing: -0.4,
              }}
            >
              {lp.day}
            </Text>
          </View>
          {!small ? (
            <View
              pointerEvents="none"
              className="items-center justify-center"
              style={sceneBox("bdayCake", BIRTH.yy, "percent")}
            >
              <Text
                weight="semibold"
                numberOfLines={1}
                style={{
                  color: colors.muted,
                  fontSize: textSize(w * 0.037),
                  lineHeight: w * 0.044,
                }}
              >
                {lp.yr}
              </Text>
            </View>
          ) : null}
        </TextScaleCap.Provider>
      </OnbStage>
    </View>
  );

  return (
    <>
      <OnbPage
        title="Når er du født?" // [F]
        sub={`${fName ? `Hyggelig å møte deg, ${fName}. ` : ""}Skriv dag, måned og år.`} // [F]
        art={art}
        keyboardEnd
      >
        <View className="gap-2">
          <View className="flex-row gap-2">
            {BD.map(([k, label, ph, n], i) => {
              const isBad = !!bad?.[k];
              const emph = isBad || focus === k;
              return (
                <View
                  key={k}
                  className="gap-2"
                  style={k === "y" ? { flex: 1, minWidth: 0 } : { width: 92 }}
                >
                  {/* Linked to the box below, as Input does: TalkBack read
                      only the placeholder («DD. Edit box», walk 0996). */}
                  <Text variant="label" nativeID={`onb-bd-${k}`}>
                    {label}
                  </Text>
                  <TextInput
                    {...cursor}
                    ref={(r) => {
                      refs.current[k] = r;
                    }}
                    value={p[k]}
                    onChangeText={(v) => onBox(k, n, v)}
                    onFocus={() => setFocus(k)}
                    onBlur={() => setFocus((f) => (f === k ? null : f))}
                    onSubmitEditing={() => {
                      const nx = BD[i + 1];
                      if (nx) refs.current[nx[0]]?.focus();
                    }}
                    onKeyPress={(e) => {
                      const pv = BD[i - 1];
                      if (
                        e.nativeEvent.key === "Backspace" &&
                        !edited.current &&
                        !p[k] &&
                        pv
                      )
                        refs.current[pv[0]]?.focus();
                    }}
                    keyboardType="number-pad"
                    returnKeyType={k === "y" ? "done" : "next"}
                    submitBehavior={k === "y" ? "blurAndSubmit" : "submit"}
                    autoComplete={
                      k === "d"
                        ? "birthdate-day"
                        : k === "m"
                          ? "birthdate-month"
                          : "birthdate-year"
                    }
                    accessibilityLabel={label}
                    accessibilityLabelledBy={`onb-bd-${k}`}
                    placeholder={ph}
                    placeholderTextColor={colors.muted}
                    className={`rounded-sm bg-surface text-ink ${
                      isBad
                        ? "border-dangerText"
                        : emph
                          ? "border-ink"
                          : "border-edge"
                    }`}
                    style={{
                      fontFamily: fontFamilyFor("medium"),
                      fontSize: 22 * textScale,
                      height: 64,
                      textAlign: "center",
                      borderWidth: emph ? 2 : 1,
                      paddingHorizontal: emph ? 7 : 8,
                      letterSpacing: 0.5,
                    }}
                  />
                </View>
              );
            })}
          </View>
          <View accessibilityLiveRegion="polite">
            {st === "ok" ? (
              <View className="flex-row items-center gap-2">
                <Icon name="checkmark" size="md" tone="success" />
                {/* The prototype's .agel: 16 pt semibold (parity audit Low). */}
                <Text variant="body" weight="semibold" tone="success">
                  Du er {ageOf(bday)} år
                </Text>
              </View>
            ) : bad ? (
              <ErrorLine live={false}>{BD_ERR}</ErrorLine>
            ) : null}
          </View>
          {/* The rule stays until a valid adult date shows «Du er N år»;
              under it, it read as a warning about an answer already fine
              (onboarding walk 2026-12-21). */}
          {st === "ok" ? null : (
            <Text
              variant="caption"
              tone={st === "underage" ? "danger" : "muted"}
            >
              Du må være minst 18 år for å bruke ThirdPlace.
            </Text>
          )}
        </View>
      </OnbPage>
      <UnderPage />
    </>
  );
}

function ageOf(bday: string): number | null {
  const c = checkBirthday(bday);
  return c.status === "ok" || c.status === "underage" ? c.age : null;
}

/** The under-18 page (prototype #s-under, round 23/39): the café door shut. */
function UnderPage() {
  const bday = useUnder((s) => s.bday);
  const big = useTextScale() > 1;
  const insets = useSafeAreaInsets();
  const fix = useCallback(() => {
    const held = useUnder.getState().held;
    if (held) useOnbDraft.getState().restore(held);
    focusYear = true;
    useUnder.setState({ bday: null, held: null });
  }, []);
  const leave = useCallback(() => {
    useUnder.setState({ bday: null, held: null });
    void dropDraft();
    resetTo("/welcome");
  }, []);
  const size = big ? 96 : 140;
  // It opens from the year's «Ferdig» with the keyboard still up; the first
  // tap on «Rett opp datoen» only closed the keyboard (parity audit
  // 2026-12-13 M2, two walks of two).
  useEffect(() => {
    if (bday != null) Keyboard.dismiss();
  }, [bday]);
  return (
    <Overlay
      visible={bday != null}
      // System back is the way to the date, not a dead end (R-17).
      onClose={fix}
      className="bg-background"
      accessibilityLabel="18 år" // [F]
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        // Text and buttons share the gutter (sheets review 2026-12-24: the
        // line sat 32 in, the buttons 16).
        contentContainerClassName="flex-grow items-center justify-center gap-4 px-gutter"
        contentContainerStyle={{
          paddingTop: insets.top + 24,
          paddingBottom: insets.bottom + 24,
        }}
      >
        <View style={{ width: size, height: size }}>
          <SceneView name="closedDoor" />
        </View>
        <Text variant="h1" className="text-center">
          ThirdPlace er for 18+
        </Text>
        <Text variant="body" tone="muted" className="text-center">
          Du må være minst 18 år for å lage en konto.
        </Text>
        <View className="w-full gap-2 pt-2">
          {bday ? (
            <Text variant="body" tone="muted" className="mb-2 text-center">
              {`Du skrev ${bday}. Skrev du feil?`}
              {/* [F] */}
            </Text>
          ) : null}
          <Button label="Rett opp datoen" variant="ink" onPress={fix} />
          {/* [F] «Rett opp datoen», «Avslutt» */}
          <Button label="Avslutt" variant="ghost" onPress={leave} />
        </View>
      </ScrollView>
    </Overlay>
  );
}

// ---------- 35 Område ----------

/** The sign's board, in % of the drawing (the prototype's .sgnm). */
const SIGN_BOX = [34, 33, 46, 22] as const;

/** Why «Nær meg» chose nothing, in the step's error line. */
const NEAR_ME_MSG: Record<Extract<NearMe, { none: string }>["none"], string> = {
  denied: "Fikk ikke tilgang til posisjonen. Velg et område under.", // [F]
  unavailable: "Fant ikke posisjonen din. Velg et område under.", // [F]
  "no-fix": "Fant ikke posisjonen din. Velg et område under.", // [F]
  outside: "Fant ingen områder i nærheten. Velg et område under.", // [F]
};

function AreaPage(_: StepPageProps) {
  const slug = useOnbDraft((s) => s.area);
  const patch = useOnbDraft((s) => s.patch);
  const [q, setQ] = useState("");
  // While typing, the field moves up so its hits clear the keyboard (as
  // Nasjonalitet, parity audit 2026-12-13 Low: the hit sat on its edge).
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const barRef = useRef<ComponentRef<typeof View> | null>(null);
  useScrollToWhileTyping(scrollRef, barRef, !!q.trim());
  const [w, onLayout] = useWidth();
  const a = areaBySlug(slug);
  const nl = Math.max(7, a ? [...a.name].length : 7);
  const fs = Math.max(6.5, Math.min(w * 0.066, (w * 0.68) / nl));

  // «Nær meg»'s state (below): looking, why it found nothing, what it chose.
  const [locating, setLocating] = useState(false);
  const [nearMsg, setNearMsg] = useState<string | null>(null);
  const [nearSlug, setNearSlug] = useState<string | null>(null);

  // One choice; a tap on the picked area takes it off again.
  const pick = useCallback(
    (area: { name: string; coord: [number, number] }) => {
      setNearMsg(null);
      const s = areaSlug(area);
      if (s === useOnbDraft.getState().area) {
        patch({ area: null });
        resetOrigin();
        AccessibilityInfo.announceForAccessibility("Ingen område er valgt."); // [F]
      } else {
        patch({ area: s });
        setOriginArea(area.coord);
        AccessibilityInfo.announceForAccessibility(`${area.name} er valgt.`); // [F]
      }
    },
    [patch],
  );

  // «Nær meg» (walk 4, user 2026-12-25): the area nearest the phone, asked
  // for once on a tap. No answer leaves the choice as it was and says why
  // in the step's error line; nothing but the chosen area is kept.
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  const nearMe = useCallback(async () => {
    if (locating) return;
    // As an area chip: a tap on the picked one takes it off again.
    if (slug && slug === nearSlug) {
      patch({ area: null });
      resetOrigin();
      setNearSlug(null);
      AccessibilityInfo.announceForAccessibility("Ingen område er valgt."); // [F]
      return;
    }
    setLocating(true);
    setNearMsg(null);
    AccessibilityInfo.announceForAccessibility("Finner posisjonen din."); // [F]
    const r = await nearestAreaToPhone();
    if (!alive.current) return;
    setLocating(false);
    if ("area" in r) {
      const s = areaSlug(r.area);
      patch({ area: s });
      setOriginArea(r.area.coord);
      setNearSlug(s);
      AccessibilityInfo.announceForAccessibility(`${r.area.name} er valgt.`); // [F]
    } else {
      setNearMsg(NEAR_ME_MSG[r.none]);
    }
  }, [locating, patch, slug, nearSlug]);

  // The search keeps the drawing (round 32: a search field is the exception).
  const art = (
    <View
      onLayout={onLayout}
      className="w-full self-center"
      // At rest the sign is the prototype's size, ~70 % of the column (audit
      // 2026-12-09 a15: it was 40 % larger and pushed the chips down).
      style={{ maxWidth: 240 }}
    >
      <OnbStage name="placeSign" on={{ blank: !a, named: !!a }}>
        <View
          pointerEvents="none"
          className="items-center justify-center"
          style={sceneBox("placeSign", SIGN_BOX, "percent")}
        >
          <Text
            weight="bold"
            numberOfLines={1}
            style={{ fontSize: fs, lineHeight: fs * 1.15, letterSpacing: -0.1 }}
          >
            {a?.name ?? ""}
          </Text>
        </View>
      </OnbStage>
    </View>
  );
  return (
    <OnbPage
      title="Hvor vil du utforske?" // [F]
      sub="Avstander regnes fra området du velger. Du kan endre det på kartet." // [F]
      art={art}
      scrollRef={scrollRef}
    >
      <View ref={barRef} collapsable={false}>
        <SearchBar
          autoCapitalize="none"
          focusRing
          placeholder="Søk etter område"
          value={q}
          onChangeText={setQ}
          maxLength={SEARCH_MAX}
          accessibilityLabel="Søk etter område"
        />
      </View>
      <View className="gap-2">
        <View className="flex-row">
          <Chip
            label="Nær meg" // [F]
            icon="location-outline"
            selected={!!slug && slug === nearSlug}
            busy={locating}
            onPress={() => void nearMe()}
            accessibilityHint="Velger området nærmest deg" // [F]
            testID="area-near-me"
          />
        </View>
        {nearMsg ? <ErrorLine>{nearMsg}</ErrorLine> : null}
      </View>
      <AreaChips
        value={a?.name ?? null}
        onChange={pick}
        query={q}
        hitsLabel="Treff" // [F]
      />
    </OnbPage>
  );
}

// ---------- 33 the pause ----------

/** A label lowered for the middle of a sentence («Kafé» → «kafé»), not an
 *  acronym. */
const lc = (t: string) => {
  const [a = "", b = ""] = [...t];
  return b && b === b.toLocaleLowerCase("nb")
    ? a.toLocaleLowerCase("nb") + t.slice(a.length)
    : t;
};

/** «a, b og c» as bits, the words bold. */
function andList(words: Bit[]): Bit[] {
  const out: Bit[] = [];
  words.forEach((w, i) => {
    if (i > 0) out.push({ t: i === words.length - 1 ? " og " : ", " });
    out.push(w);
  });
  return out;
}

/** The answers said back (round 46/48/50): kinds, then interests, then the
 *  area and the places kept. Built only from what was picked. [F] */
export function sayBack(
  d: Pick<OnbDraft, "kinds" | "picks" | "area" | "saved">,
): Bit[] {
  const kinds: Bit[] = d.kinds
    .map((k) => MARKER_LABEL[k as keyof typeof MARKER_LABEL])
    .filter(Boolean)
    .map((t) => ({ t: lc(t), b: true, g: "kind" as const }));
  const ints = d.picks
    .map((id) => interestById(id)?.label)
    .filter((x): x is string => !!x);
  const shown: Bit[] = ints
    .slice(0, 3)
    .map((t) => ({ t: lc(t), b: true, g: "int" as const }));
  if (ints.length > 3) shown.push({ t: `${ints.length - 3} til` }); // [F]
  const a = areaBySlug(d.area);
  const kept = d.saved.length;
  const out: Bit[] = [];
  if (kinds.length) {
    out.push({ t: "Du liker " }, ...andList(kinds), { t: "." }); // [F]
    if (shown.length)
      out.push({ t: " Blant interessene dine: " }, ...andList(shown), {
        t: ".",
      }); // [F]
  } else if (shown.length) {
    out.push({ t: "Du liker " }, ...andList(shown), { t: "." }); // [F]
  }
  if (a)
    out.push(
      { t: " Du utforsker " },
      { t: a.name, b: true, g: "area" },
      { t: "." },
    ); // [F]
  if (kept)
    out.push({
      t: ` Du har lagret ${kept === 1 ? "ett sted" : `${kept} steder`}.`, // [F]
    });
  if (out[0]) out[0] = { ...out[0], t: out[0].t.trimStart() };
  return out;
}

function PausePage(_: StepPageProps) {
  const kinds = useOnbDraft((s) => s.kinds);
  const picks = useOnbDraft((s) => s.picks);
  const area = useOnbDraft((s) => s.area);
  const saved = useOnbDraft((s) => s.saved);
  const big = useTextScale() > 1;
  const bits = useMemo(
    () => sayBack({ kinds, picks, area, saved }),
    [kinds, picks, area, saved],
  );
  const scroll = useRef<ScrollViewInstance>(null);
  const view = useCallback(
    () => rectOf(scroll.current as unknown as HostInstance | null),
    [],
  );
  // Laid out by hand, not with OnbPage: the scene comes first and the title
  // and the sentence sit centred under it (round 52).
  return (
    <ScrollView
      ref={scroll}
      className="flex-1"
      contentContainerClassName="flex-grow justify-center gap-6 px-4 pb-6 pt-4"
      showsVerticalScrollIndicator={false}
    >
      <View
        className="w-full self-center"
        style={{ maxWidth: big ? 160 : 320 }}
        importantForAccessibility="no-hide-descendants"
      >
        <OnbStage name="pauseScene" />
      </View>
      <View className="items-center gap-2">
        <Text variant="display" className="text-center">
          Det du liker så langt
          {/* [F] */}
        </Text>
        {bits.length ? <PauseSentence bits={bits} view={view} /> : null}
      </View>
    </ScrollView>
  );
}

// ---------- the defs ----------

export const START_STEPS: StepDefs = {
  [INTRO]: {
    Page: IntroPage,
    cta: () => "Start med navnet ditt", // [F]
  },
  2: {
    Page: NamePage,
    ready: (d) => !!d.name.trim(),
    why: () => NAME_ERR,
    onBlocked: () => useTried.setState((t) => ({ name: t.name + 1 })),
  },
  [AGE]: {
    Page: AgePage,
    ready: (d) => {
      const st = bdStatus(d.bday);
      return st === "ok" || st === "underage";
    },
    why: () => BD_ERR,
    onBlocked: () => useTried.setState((t) => ({ bday: t.bday + 1 })),
    onNext: onAgeNext,
  },
  [AREA]: {
    Page: AreaPage,
    search: true,
    ready: (d) => !!d.area,
    why: () => "Velg et område, eller trykk «Hopp over».", // [F]
  },
  [PB]: {
    Page: PausePage,
    // «Hopp over alle» sits under Fortsett (prototype v69, audit b9); the
    // shell sends a skippedAll pause on to the account page.
    alt: { label: "Hopp over alle", set: { skippedAll: true } }, // [F]
  },
};
