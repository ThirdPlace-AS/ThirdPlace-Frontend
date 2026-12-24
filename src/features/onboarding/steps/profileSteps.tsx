// The profile and taste questions of the onboarding (prototype v69, qStep /
// qArt / qBody for steps 15–22): Bilde, Om deg, Språk, Mat, Tilrettelegging,
// Kjønn, Nasjonalitet and Forslag. Each page is the frame (OnbPage), the
// drawing (OnbStage, its layers switched by the answer as the prototype's
// *On() functions do, the default faded until there is an answer) and the
// answers, written to the draft (useOnbDraft().answer). The shell draws the
// header, the footer button and the step change.
//
// Options are the app's own words (diet.ts, LANGUAGES) or the prototype's,
// word for word; strings new to the app carry [F]. Nothing here states a rule
// about places: Mat says its answers are wishes, not a guarantee.
import { Image } from "expo-image";
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
  type ComponentRef,
} from "react";
import {
  AccessibilityInfo,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
  type TextInputSelectionChangeEvent,
  type TextInputInstance,
  type ScrollViewInstance,
  type HostInstance,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { showToast } from "@/components/Toast";
import { INTEREST_PIN_GROUP } from "@/components/map/services/pinGroup";
import {
  Accordion,
  Avatar,
  Button,
  Chip,
  Icon,
  type IconName,
  isPinGlyph,
  PinGlyph,
  Pressable,
  SearchBar,
  Text,
} from "@/components/ui";

import { BIO_MAX, SEARCH_MAX } from "../data/limits";
import { OnbMark, PickedRing } from "./marks";
import { confirmToast } from "@/copy";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useA11yPrefs, useTextScale } from "@/lib/a11yPrefs";
import { DIET_GROUPS, DIET_NONE, DIET_NONE_LABEL } from "@/lib/diet";
import { photoSource, type ProfilePhoto } from "@/lib/myProfile";
import { pickProfilePhoto } from "@/lib/photoPicker";
import {
  duration,
  easing,
  mapPalette,
  useElevation,
  useScheme,
  useThemeColors,
} from "@/theme";
import { fontFamilyFor } from "@/theme/fonts";

import { checkBirthday } from "../age";
import { CachedXml } from "../art/CachedXml";
import { countryOf, dotInBox, GLB, GlobeLand, viewOf } from "../art/GlobeLand";
import { FRAGMENTS, FOR_YOU_PINS } from "../art/scenes.generated";
import { COUNTRIES, foldNb, NORDIC } from "../data/countries";
import { PROFILE_LANGUAGES } from "@/lib/profileLanguages";
import { useOnbDraft, type Pers } from "../draft";
import { CHAPTER } from "../flow";
import { OnbStage } from "../motion/stage";
import { OnbPage, scrollChildToTop, useScrollToWhileTyping } from "./OnbPage";
import type { StepDefs, StepPageProps } from "./types";

const NBSP = String.fromCharCode(0xa0);
const SHY = String.fromCharCode(0xad);
const STANDARD = Easing.bezier(...easing.standard);
/** The prototype's .wait: an answer not yet picked shows its default faded. */
const WAIT = 0.5;

// Lines of the pages, word for word from the prototype.
const T_START = "Trenger du en start?"; // [F]
const noLang = (q: string) => `Ingen språk passer «${q}».`; // [F]
const T_NAT_FULL = "Du har valgt fem. Ta bort ett for å velge et annet."; // [F]
const noNat = (q: string) => `Ingen land passer «${q}».`; // [F]
const T_NAT_MORE = "Søk for å finne flere land."; // [F]
const T_PERS_LOCK = "Du kan endre dette i Personvern."; // [F]

// ---------- Shared bits ----------

/** Decorative art (.mood) hides at Større tekst. It stays while a search
 *  field types (prototype round 37; audit 0690). */
function useArtShown(): boolean {
  const { largerText } = useA11yPrefs();
  return !largerText;
}

const useAnswers = () => useOnbDraft((s) => s.answers);
const useAnswer = () => useOnbDraft((s) => s.answer);

// Filtre sections an answer pre-sets on the first map (finish.ts): Språk
// (not with Norsk among the languages), Mat and Tilrettelegging; Tid never
// (walk 2026-12-12 M3). Every such page says where Filtre is.
const presetLine = (section: string) =>
  `Svaret ditt er forhåndsvalgt i Filtre på kartet, under ${section}.`; // [F]

/** A whole layer laid over a drawing by the page (stickers, Forslag's «Ja»),
 *  shown or hidden as SceneView's layers are: 320 ms, a pop from 0.4 unless
 *  motion is reduced. */
function FadeLayer({
  shown,
  dim = 1,
  pop = false,
  style,
  children,
}: {
  shown: boolean;
  dim?: number;
  pop?: boolean;
  style: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const target = shown ? dim : 0;
  const v = useSharedValue(target);
  useEffect(() => {
    if (v.value === target) return;
    v.value = withTiming(target, {
      duration: reduced ? duration.fast : duration.slow,
      easing: reduced ? Easing.linear : STANDARD,
    });
  }, [target, reduced, v]);
  const grow = pop && !reduced;
  const anim = useAnimatedStyle(() => {
    if (!grow) return { opacity: v.value };
    const k = dim ? Math.min(1, v.value / dim) : 0;
    return { opacity: v.value, transform: [{ scale: 0.4 + 0.6 * k }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[style, anim]}>
      {children}
    </Animated.View>
  );
}

/** The prototype's `ion:` / `mci:` / `fa6:` glyph names. */
function Glyph({
  name,
  size = 20,
  onInk = false,
}: {
  name: string;
  size?: number;
  onInk?: boolean;
}) {
  const c = useThemeColors();
  const i = name.indexOf(":");
  const fam = name.slice(0, i);
  const id = name.slice(i + 1);
  const tone = onInk ? "onInk" : "ink";
  if (fam === "ion")
    return <Icon name={id as IconName} size="md" tone={tone} />;
  if (isPinGlyph(id))
    return (
      <PinGlyph name={id} size={size} color={String(onInk ? c.onInk : c.ink)} />
    );
  return <Icon name="ellipse-outline" size="md" tone={tone} />;
}

/** One answer card (.opt): radio or square check on the right; picked = ink edge. */
function OptRow({
  title,
  line,
  checked,
  multi = false,
  pill = false,
  onPress,
}: {
  title: string;
  line?: string;
  checked: boolean;
  multi?: boolean;
  pill?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={multi ? "checkbox" : "radio"}
      accessibilityState={{ checked }}
      accessibilityLabel={line ? `${title}. ${line}` : title}
      onPress={onPress}
      pressedScale={0.99}
      contentClassName={`flex-row items-center gap-4 bg-surface px-4 py-3 ${
        pill ? "rounded-full" : "rounded-md"
      } border ${checked ? "border-ink" : "border-line"}`}
      contentStyle={{ minHeight: pill ? 56 : 60 }}
    >
      <View className={`flex-1 gap-1 ${pill ? "items-center" : ""}`}>
        <Text variant={pill ? "body" : "title"} weight="semibold">
          {title}
        </Text>
        {line ? (
          <Text variant="label" tone="muted">
            {line}
          </Text>
        ) : null}
      </View>
      <OnbMark checked={checked} square={multi} />
      <PickedRing on={checked} pill={pill} />
    </Pressable>
  );
}

/** A row in a folding group (.arow): glyph, words, square check. */
const CheckRow = memo(function CheckRow({
  label,
  icon,
  checked,
  divider,
  onToggle,
}: {
  label: string;
  icon: string;
  checked: boolean;
  divider: boolean;
  onToggle: (v: string) => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      onPress={() => onToggle(label)}
      pressedScale={0.99}
      // The prototype's .arow: inset 10/14, a 36 pt icon tile that turns ink
      // when picked, the label bold when picked (audit 0676).
      contentClassName={`flex-row items-center gap-3 py-2 pl-3 pr-4 ${
        divider ? "border-b border-line" : ""
      }`}
      contentStyle={{ minHeight: 56 }}
    >
      <View
        className={`h-9 w-9 items-center justify-center rounded-sm ${
          checked ? "bg-ink" : "bg-surfaceMuted"
        }`}
      >
        <Glyph name={icon} onInk={checked} />
      </View>
      <Text
        variant="body"
        weight={checked ? "semibold" : "regular"}
        className="flex-1"
      >
        {label}
      </Text>
      <OnbMark checked={checked} square />
    </Pressable>
  );
});

type Group = {
  title: string;
  items: readonly { label: string; icon: string }[];
};

// A group stays open once opened, also when the page is left (S.open).
const OPEN: Record<"diet" | "access", Set<number>> = {
  diet: new Set(),
  access: new Set(),
};

/** Mat's and Tilrettelegging's groups (rowGroups): closed, a group is one row
 *  with its name and what is inside, or how many are picked and which. */
function FoldGroups({
  q,
  groups,
  picked,
  onToggle,
  scrollRef,
}: {
  q: "diet" | "access";
  groups: readonly Group[];
  picked: readonly string[];
  onToggle: (v: string) => void;
  /** The page's scroll view: an opened group is brought to the top of it,
   *  so its rows show (prototype toggleFold; parity audit 2026-12-13). */
  scrollRef?: RefObject<ScrollViewInstance | null>;
}) {
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set(OPEN[q]));
  const boxes = useRef<(HostInstance | null)[]>([]);
  const [opened, setOpened] = useState(-1);
  useEffect(() => {
    if (opened < 0) return;
    // After the opened rows are laid out.
    const id = requestAnimationFrame(() => {
      const sv = scrollRef?.current;
      const box = boxes.current[opened];
      if (sv && box) scrollChildToTop(sv, box);
    });
    return () => cancelAnimationFrame(id);
  }, [opened, scrollRef]);
  const toggle = (gi: number) => {
    if (OPEN[q].has(gi)) OPEN[q].delete(gi);
    else OPEN[q].add(gi);
    setOpen(new Set(OPEN[q]));
    setOpened(OPEN[q].has(gi) ? gi : -1);
  };
  return (
    <View className="gap-3">
      {groups.map((g, gi) => {
        const on = g.items
          .map((i) => i.label)
          .filter((l) => picked.includes(l));
        const sub = on.length
          ? `${on.length} valgt · ${on.join(", ")}` // [F]
          : g.items.map((i) => i.label).join(", ");
        return (
          <View
            key={g.title}
            ref={(v) => {
              boxes.current[gi] = v;
            }}
            collapsable={false}
          >
            <Accordion
              title={g.title}
              subtitle={sub}
              // One line with an ellipsis, as the prototype (audit F10).
              subtitleLines={1}
              variant="card"
              open={open.has(gi)}
              onToggle={() => toggle(gi)}
            >
              <View>
                {g.items.map((it, i) => (
                  <CheckRow
                    key={it.label}
                    label={it.label}
                    icon={it.icon}
                    checked={picked.includes(it.label)}
                    divider={i < g.items.length - 1}
                    onToggle={onToggle}
                  />
                ))}
              </View>
            </Accordion>
          </View>
        );
      })}
    </View>
  );
}

// Round 48 (B6): options that rule each other out; picking one takes the other off.
const EXCL: readonly (readonly string[])[] = [
  ["Sensoriske stimuli", "Ingen ekstreme sensoriske stimuli"],
];
/** Mat, Tilrettelegging: the exclusive first answer and the rest rule each other out. */
export function pickExclusive(
  cur: readonly string[],
  v: string,
  none: string,
): string[] {
  if (v === none) return cur.includes(none) ? [] : [none];
  let d = cur.filter((x) => x !== none);
  const pair = EXCL.find((p) => p.includes(v));
  if (pair && !d.includes(v)) d = d.filter((x) => !pair.includes(x));
  return d.includes(v) ? d.filter((x) => x !== v) : [...d, v];
}

/** Hit counts for a screen reader, half a second after the typing stops. */
function useAnnounceHits(q: string, count: number) {
  useEffect(() => {
    if (!q.trim()) return;
    const t = setTimeout(
      () =>
        AccessibilityInfo.announceForAccessibility(
          count ? `${count} treff` : "Ingen treff",
        ),
      500,
    );
    return () => clearTimeout(t);
  }, [q, count]);
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";

// ---------- 15 Bilde ----------

// The picked photo stays on the phone and in memory only (photoPicker.ts:
// nothing is uploaded); the draft keeps `photo: true`, never the image or
// its path, since the draft goes to secure storage. The account step reads
// it with onboardingPhoto() and writes it as the profile's avatar.
let heldPhoto: { uri: string } | null = null;
const photoSubs = new Set<() => void>();
function setHeldPhoto(p: { uri: string } | null) {
  heldPhoto = p;
  photoSubs.forEach((l) => l());
}
const subscribePhoto = (l: () => void) => {
  photoSubs.add(l);
  return () => {
    photoSubs.delete(l);
  };
};
/** The photo picked on Bilde, for the profile (null when none). */
export function onboardingPhoto(): ProfilePhoto {
  return heldPhoto;
}
/** Drop the picked photo (with the draft: Under 18, «Avslutt», the code). */
export function clearOnboardingPhoto() {
  setHeldPhoto(null);
}
function useHeldPhoto() {
  return useSyncExternalStore(subscribePhoto, () => heldPhoto);
}

// ART4.POL.box: the polaroid on the board, in % of the drawing; tilted -3°.
const POL = {
  left: "33.33%",
  top: "21.36%",
  width: "33.33%",
  height: "59.22%",
} as const;

function PhotoPage({ n }: StepPageProps) {
  const name = useOnbDraft((s) => s.name);
  const has = useOnbDraft((s) => s.answers.photo);
  const answer = useAnswer();
  const c = useThemeColors();
  const photo = useHeldPhoto();
  // A draft restored after the app was closed says «photo» but the picked
  // file is gone from memory: the question is open again.
  useEffect(() => {
    if (has && !photo) answer({ photo: false });
  }, [has, photo, answer]);
  const shown = !!photo;
  const choose = useCallback(() => {
    void pickProfilePhoto().then((r) => {
      if (r.status === "picked") {
        setHeldPhoto({ uri: r.uri });
        answer({ photo: true });
      } else if (r.status === "unavailable")
        showToast(confirmToast.photoUnavailable);
    });
  }, [answer]);
  const label = shown ? "Bytt profilbilde" : "Legg til profilbilde";
  return (
    <OnbPage
      eyebrow={CHAPTER[n]}
      title="Legg til et bilde" // [F]
      sub="Slik vil andre se deg på ThirdPlace."
    >
      <View className="items-center gap-4 pt-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={choose}
          pressedScale={0.98}
          className="w-full"
          style={{ maxWidth: 340, alignSelf: "center" }}
        >
          <OnbStage name="photoBoard">
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                ...POL,
                transform: [{ rotate: "-3deg" }],
              }}
            >
              <View
                className="items-center justify-center overflow-hidden rounded-xs"
                style={{
                  position: "absolute",
                  left: "8%",
                  top: "6.56%",
                  width: "84%",
                  height: "68.85%",
                }}
              >
                {photo ? (
                  <Image
                    source={photoSource(photo)}
                    contentFit="cover"
                    style={{ width: "100%", height: "100%" }}
                  />
                ) : (
                  <Icon name="camera-outline" size="xl" tone="muted" />
                )}
              </View>
              <View
                className="items-center justify-center"
                style={{
                  position: "absolute",
                  left: "8%",
                  right: "8%",
                  top: "78%",
                  height: "18%",
                }}
              >
                <Text variant="label" weight="bold" numberOfLines={1}>
                  {firstName(name)}
                </Text>
              </View>
              <View
                className="items-center justify-center rounded-full bg-emberStrong"
                style={{
                  position: "absolute",
                  left: "76%",
                  top: "62.3%",
                  width: "32%",
                  aspectRatio: 1,
                  borderWidth: 3,
                  borderColor: c.surface,
                }}
              >
                <Icon
                  name={shown ? "camera-outline" : "add"}
                  size={shown ? "sm" : "md"}
                  tone="onEmber"
                />
              </View>
            </View>
          </OnbStage>
        </Pressable>
        {/* A compact pill, as wide as its words (the prototype's .pbtn;
            parity audit 2026-12-13, Low). */}
        <View className="flex-row justify-center">
          <Button
            label={label}
            icon="camera-outline"
            variant="outline"
            rounded="full"
            fullWidth={false}
            onPress={choose}
          />
        </View>
      </View>
    </OnbPage>
  );
}

// ---------- 16 Om deg ----------

// Round 16 (user, 5 Dec): ten start ideas. A tap writes the words without the
// «…» where the cursor is.
const STARTERS = [
  "Jeg er ny i …",
  "Helgene mine går til …",
  "Spør meg om …",
  "Du finner meg ofte på …",
  "En perfekt kveld er …",
  "Jeg har lyst til å prøve …",
  "Akkurat nå lærer jeg …",
  "Jeg ser etter noen å …",
  "Jeg er god på …",
  "Noe få vet om meg: …",
]; // [F]

/** The profile's head (recapHead): photo or initial, first name and age,
 *  then gender (not «Vil ikke si») and nationalities. Only what was answered. */
function ProfileHead() {
  const name = useOnbDraft((s) => s.name);
  const bday = useOnbDraft((s) => s.bday);
  const { gender, nats } = useAnswers();
  const photo = useHeldPhoto();
  const age = checkBirthday(bday);
  const who = [firstName(name), age.status === "ok" ? String(age.age) : ""]
    .filter((x) => x !== "")
    .join(", ");
  const sub = [
    gender && gender !== "Vil ikke si" ? gender : "",
    nats.join(", "),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <View className="flex-row items-center gap-3 px-4 py-4">
      <Avatar
        name={name || " "}
        source={photo ? photoSource(photo) : undefined}
        size="lg"
        decorative
      />
      <View className="flex-1 gap-1">
        <Text variant="title" numberOfLines={2}>
          {who}
        </Text>
        {sub ? (
          <Text variant="label" tone="muted">
            {sub}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function BioPage({ n }: StepPageProps) {
  const { bio, langs } = useAnswers();
  const answer = useAnswer();
  const c = useThemeColors();
  const scale = useTextScale();
  const input = useRef<TextInputInstance>(null);
  const sel = useRef({ start: bio.length, end: bio.length });
  const [focused, setFocused] = useState(false);
  // While typing, the card goes to the top of the view so its end (the
  // counter) shows above the keyboard (parity audit 2026-12-13, Low).
  const scrollRef = useRef<ScrollViewInstance>(null);
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  useScrollToWhileTyping(scrollRef, cardRef, focused);
  const onSel = (e: TextInputSelectionChangeEvent) => {
    sel.current = e.nativeEvent.selection;
  };
  const start = (s: string) => {
    const text = s.replace(" …", " ");
    const cur = useOnbDraft.getState().answers.bio;
    const a = Math.min(sel.current.start, cur.length);
    const b = Math.min(sel.current.end, cur.length);
    const sep = a > 0 && !/\s$/.test(cur.slice(0, a)) ? " " : "";
    const next = (cur.slice(0, a) + sep + text + cur.slice(b)).slice(
      0,
      BIO_MAX,
    );
    const at = Math.min(a + sep.length + text.length, next.length);
    sel.current = { start: at, end: at };
    answer({ bio: next });
    input.current?.focus();
  };
  return (
    <OnbPage
      eyebrow={CHAPTER[n]}
      title="Fortell litt om deg"
      sub="Skriv noen ord, eller start med et forslag." // [F]
      scrollRef={scrollRef}
    >
      <View
        ref={cardRef}
        collapsable={false}
        className={`rounded-md bg-surface ${
          focused ? "border-2 border-ink" : "border border-line"
        }`}
      >
        <ProfileHead />
        {langs.length ? (
          <View
            className="flex-row flex-wrap gap-2 px-4 pb-3"
            accessible
            accessibilityLabel={`Språk: ${langs.join(", ")}`}
          >
            {langs.slice(0, 4).map((l) => (
              <View key={l} className="rounded-full bg-surfaceMuted px-3 py-1">
                <Text variant="caption" weight="semibold">
                  {l}
                </Text>
              </View>
            ))}
            {langs.length > 4 ? (
              <View className="rounded-full bg-surfaceMuted px-3 py-1">
                <Text variant="caption" weight="semibold">
                  {`+${langs.length - 4}`}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
        <TextInput
          ref={input}
          className="border-t border-line px-4 pb-1 pt-3"
          style={{
            fontFamily: fontFamilyFor("regular"),
            fontSize: 16 * scale,
            lineHeight: 23 * scale,
            minHeight: 112 * scale,
            color: c.ink,
          }}
          value={bio}
          onChangeText={(t) => answer({ bio: t.slice(0, BIO_MAX) })}
          onSelectionChange={onSel}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          maxLength={BIO_MAX}
          multiline
          textAlignVertical="top"
          placeholder="Skriv noen ord om deg selv …" // [F]
          placeholderTextColor={c.muted}
          accessibilityLabel="Fortell litt om deg"
        />
        <Text
          variant="caption"
          tone="muted"
          className="px-4 pb-3 text-right"
          accessibilityLiveRegion="polite"
        >
          {`${bio.length}/${BIO_MAX}`}
        </Text>
      </View>
      <View className="gap-2">
        <Text variant="label" tone="muted">
          {T_START}
        </Text>
        <View
          className="flex-row flex-wrap gap-2"
          accessibilityLabel="Ideer til en start" // [F]
        >
          {STARTERS.map((s) => (
            <Chip key={s} label={s} size="sm" onPress={() => start(s)} />
          ))}
        </View>
      </View>
    </OnbPage>
  );
}

// ---------- 17 Språk ----------

// The app's language list (LANGUAGES, Filtre's «Språk som tilbys»), Norsk
// first, in the onboarding's words: capitalised, and Filtre's «kinesisk
// (forenklet)» said «Kinesisk (mandarin)» (revealFacts maps it back).
const LANGS = PROFILE_LANGUAGES;

// A greeting per picked language [F]; Tegnspråk shows a hand.
const HELLO: Record<string, string | null> = {
  Norsk: "Hei",
  Engelsk: "Hello",
  Fransk: "Bonjour",
  Tysk: "Hallo",
  Japansk: "こんにちは",
  Italiensk: "Ciao",
  Russisk: "Привет",
  Spansk: "Hola",
  "Kinesisk (mandarin)": "你好",
  Arabisk: "مرحبا",
  Hindi: "नमस्ते",
  Portugisisk: "Olá",
  Tyrkisk: "Merhaba",
  Indonesisk: "Halo",
  Nederlandsk: "Hoi",
  Koreansk: "안녕하세요",
  Bengali: "হ্যালো",
  Thai: "สวัสดี",
  Panjabi: "ਹੈਲੋ",
  Gresk: "Γεια σας",
  Tegnspråk: null,
  Polsk: "Cześć",
};
// Three map colours per scene (art-system §4): water, social, nature.
const BUBC = [mapPalette.water, mapPalette.social, mapPalette.nature];

function Bubble({
  colour,
  wait,
  children,
}: {
  colour: string;
  wait?: boolean;
  children: ReactNode;
}) {
  // A waiting bubble pales its tint only: fading the whole bubble took its
  // word below text contrast on the dark band (onboarding walk 2026-12-21).
  const tint = { backgroundColor: colour, opacity: wait ? 0.12 : 0.24 };
  return (
    <View>
      {/* the tail, behind the bubble */}
      <View
        className="overflow-hidden bg-surface"
        style={{
          position: "absolute",
          left: 14,
          bottom: -4,
          width: 10,
          height: 10,
          transform: [{ rotate: "45deg" }],
        }}
      >
        <View style={[{ flex: 1 }, tint]} />
      </View>
      <View
        className="flex-row items-center overflow-hidden rounded-lg bg-surface px-4 py-1"
        style={{ minHeight: 36 }}
      >
        <View style={[{ position: "absolute", inset: 0 }, tint]} />
        {children}
      </View>
    </View>
  );
}

/** Språk's band (bubbles()): before a pick, the first three greetings wait;
 *  then the last four picked, and «+N». */
function Bubbles({ langs }: { langs: readonly string[] }) {
  const c = useThemeColors();
  const scheme = useScheme();
  const word = (l: string, i: number, wait?: boolean) => {
    const h = HELLO[l];
    return (
      <Bubble key={l} colour={BUBC[i % BUBC.length]!} wait={wait}>
        {h == null ? (
          <Icon
            name="hand-left-outline"
            size="md"
            color={wait ? c.muted : undefined}
          />
        ) : (
          <Text
            variant="body"
            weight="semibold"
            tone={wait ? "muted" : undefined}
          >
            {h}
          </Text>
        )}
      </Bubble>
    );
  };
  const shown = langs.slice(-4);
  const more = langs.length - shown.length;
  // The prototype's --warm band: the muted surface with a touch of the eat
  // and social pin colours over it (6 % each; dark 10 % and 5 %), the
  // bubbles centred in it (audit b15).
  const dark = scheme === "dark";
  return (
    <View
      className="items-center justify-center overflow-hidden rounded-lg bg-surfaceMuted px-3"
      style={{ height: 96 }}
    >
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: mapPalette.eat, opacity: dark ? 0.1 : 0.06 },
        ]}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: mapPalette.social, opacity: dark ? 0.05 : 0.06 },
        ]}
      />
      <View className="flex-row flex-wrap items-center justify-center gap-x-2 gap-y-3">
        {langs.length
          ? shown.map((l, i) => word(l, i))
          : LANGS.slice(0, 3).map((l, i) => word(l, i, true))}
        {more > 0 ? (
          <Bubble colour={String(c.muted)}>
            <Text variant="body" weight="semibold">{`+${more}`}</Text>
          </Bubble>
        ) : null}
      </View>
    </View>
  );
}

function LangPage({ n }: StepPageProps) {
  const { langs } = useAnswers();
  const answer = useAnswer();
  const art = useArtShown();
  const [q, setQ] = useState("");
  const f = foldNb(q.trim());
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const barRef = useRef<ComponentRef<typeof View> | null>(null);
  useScrollToWhileTyping(scrollRef, barRef, !!f);
  const list = LANGS.filter(
    (l) => !f || foldNb(l).includes(f) || langs.includes(l),
  );
  const hits = f ? LANGS.filter((l) => foldNb(l).includes(f)).length : 0;
  useAnnounceHits(q, hits);
  const toggle = (l: string) => {
    const cur = useOnbDraft.getState().answers.langs;
    answer({
      langs: cur.includes(l) ? cur.filter((x) => x !== l) : [...cur, l],
    });
  };
  return (
    <OnbPage
      eyebrow={CHAPTER[n]}
      title="Hvilke språk snakker du?" // [F]
      sub="Velg alle du snakker." // [F]
      art={art ? <Bubbles langs={langs} /> : null}
      preset={
        langs.includes("Norsk") ? undefined : presetLine("Språk som tilbys")
      }
      scrollRef={scrollRef}
    >
      <View ref={barRef} collapsable={false}>
        <SearchBar
          autoCapitalize="none"
          focusRing
          placeholder="Søk etter språk" // [F]
          accessibilityLabel="Søk etter språk"
          value={q}
          onChangeText={setQ}
          maxLength={SEARCH_MAX}
        />
      </View>
      {/* Picked languages stay while searching, so a search with no hit
          still says so above them (onboarding walk 2026-12-24). */}
      {f && !hits ? (
        <Text variant="label" tone="muted">
          {noLang(q.trim())}
        </Text>
      ) : null}
      {list.length ? (
        <View className="flex-row flex-wrap gap-2" accessibilityLabel="Språk">
          {list.map((l) => (
            <Chip
              key={l}
              label={l}
              role="checkbox"
              selected={langs.includes(l)}
              onPress={() => toggle(l)}
            />
          ))}
        </View>
      ) : null}
    </OnbPage>
  );
}

// ---------- 18 Mat ----------

// A shared table (art4 spread): each answer clears the dishes it rules out;
// before an answer, and for «Jeg spiser alt», the whole table is set (faded
// until an answer). A picture of the choice, not a statement about a place.
const DIET_OUT: Readonly<Record<string, readonly string[]>> = {
  bread: ["Gluten", "Lavkarbo"],
  cheese: ["Laktose", "Melk", "Vegansk"],
  salmon: ["Fisk", "Vegetar", "Vegansk"],
  sausages: [
    "Uten svinekjøtt",
    "Halal",
    "Kosher",
    "Pescetarianer",
    "Vegetar",
    "Vegansk",
  ],
  biscuits: ["Gluten", "Sukkerfri", "Lavkarbo", "Lupin"],
  eggs: ["Egg", "Vegansk"],
  shrimp: ["Skalldyr", "Kosher", "Vegetar", "Vegansk"],
  potatoes: ["Lavkarbo"],
  chicken: ["Pescetarianer", "Vegetar", "Vegansk"],
  tofu: ["Soya"],
  hummus: ["Sesam"],
  wine: ["Sulfitt", "Halal"],
  mussels: ["Bløtdyr", "Kosher", "Vegetar", "Vegansk"],
  meatballs: ["Uten storfekjøtt", "Pescetarianer", "Vegetar", "Vegansk"],
  nuts: ["Nøtter"],
  peanuts: ["Peanøtter"],
  celery: ["Selleri"],
  mustard: ["Sennep"],
  milk: ["Laktose", "Melk", "Vegansk"],
};
export function dietOn(diet: readonly string[]): Record<string, boolean> {
  const on: Record<string, boolean> = {};
  for (const [k, by] of Object.entries(DIET_OUT))
    on[k] = !by.some((l) => diet.includes(l));
  return on;
}
const DIET_ROWS: readonly Group[] = DIET_GROUPS;

function DietPage({ n }: StepPageProps) {
  const { diet } = useAnswers();
  const answer = useAnswer();
  const art = useArtShown();
  const on = useMemo(() => dietOn(diet), [diet]);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const toggle = useCallback(
    (v: string) =>
      answer({
        diet: pickExclusive(useOnbDraft.getState().answers.diet, v, DIET_NONE),
      }),
    [answer],
  );
  return (
    <OnbPage
      eyebrow={CHAPTER[n]}
      title="Er det noe du ikke spiser?" // [F]
      scrollRef={scrollRef}
      sub={`Velg alt som passer. Dette er ønsker, ikke${NBSP}en${NBSP}garanti.`} // [F]
      art={
        art ? (
          <OnbStage
            name="spread"
            on={on}
            dim={diet.length ? 1 : WAIT}
            style={{ width: "100%", maxWidth: 400, alignSelf: "center" }}
          />
        ) : null
      }
      preset={presetLine("Mat")}
    >
      <OptRow
        title={DIET_NONE_LABEL}
        checked={diet.includes(DIET_NONE)}
        multi
        onPress={() => toggle(DIET_NONE)}
      />
      <FoldGroups
        q="diet"
        groups={DIET_ROWS}
        picked={diet}
        onToggle={toggle}
        scrollRef={scrollRef}
      />
    </OnbPage>
  );
}

// ---------- 19 Tilrettelegging ----------

/* Round 18 (user: «We must have all the tilrettelegging options»): Filtre's
   eight, then the rest [F] in the same groups and one more, «Forståelse og
   støtte». Icons are the prototype's (ion: or mci:). */
const ACCESS: readonly Group[] = [
  {
    title: "Mobilitet",
    items: [
      { label: "Trinnfri inngang", icon: "ion:enter-outline" },
      { label: "Rullestol-WC", icon: "ion:accessibility-outline" },
      { label: "Heis", icon: "ion:swap-vertical-outline" },
      { label: "Automatisk døråpner", icon: "mci:door-sliding-open" }, // [F]
      { label: "HC-parkering", icon: "mci:parking" }, // [F]
      { label: "Hvileplasser", icon: "mci:bench" }, // [F]
    ],
  },
  {
    title: "Syn og hørsel",
    items: [
      { label: "Syns- og hørselshjelpemidler", icon: "ion:eye-outline" },
      { label: "Tegnspråk", icon: "ion:hand-left-outline" },
      { label: "Ledsager for synshemmede", icon: "ion:walk-outline" },
      { label: "Teleslynge", icon: "mci:ear-hearing-loop" }, // [F]
      { label: "Teksting", icon: "mci:closed-caption-outline" }, // [F]
      { label: "Synstolking", icon: "mci:account-voice" }, // [F]
      { label: "Punktskrift", icon: "mci:braille" }, // [F]
      { label: "Førerhund og servicehund", icon: "mci:dog-service" }, // [F]
    ],
  },
  {
    title: "Sansepåvirkning", // [F]
    items: [
      { label: "Sensoriske stimuli", icon: "ion:ear-outline" },
      {
        label: "Ingen ekstreme sensoriske stimuli",
        icon: "ion:volume-mute-outline",
      },
      { label: "Stillerom", icon: "ion:moon-outline" }, // [F]
      { label: "Dempet lys", icon: "ion:contrast-outline" }, // [F]
      { label: "Rolige tider", icon: "ion:time-outline" }, // [F]
      { label: "Duftfritt", icon: "ion:flower-outline" }, // [F]
    ],
  },
  {
    title: "Forståelse og støtte", // [F]
    items: [
      { label: "Enkelt språk", icon: "ion:chatbubble-ellipses-outline" }, // [F]
      { label: "Tydelig skilting", icon: "mci:sign-direction" }, // [F]
      { label: "Informasjon på forhånd", icon: "ion:map-outline" }, // [F]
      { label: "Hjelp fra personalet", icon: "ion:help-circle-outline" }, // [F]
    ],
  },
];
const ACCESS_NONE = "Ingen av disse"; // [F]
const ACCESS_ICON = new Map(
  ACCESS.flatMap((g) => g.items.map((i) => [i.label, i.icon] as const)),
);

// The shop front shows nine options; the other fifteen are stickers on the
// window, in this order, row by row (ART4.SHOP.stickers, in % of 320 × 180).
const ACC_STK = [
  "Rullestol-WC",
  "Syns- og hørselshjelpemidler",
  "Tegnspråk",
  "Teleslynge",
  "Teksting",
  "Synstolking",
  "Punktskrift",
  "Sensoriske stimuli",
  "Ingen ekstreme sensoriske stimuli",
  "Stillerom",
  "Rolige tider",
  "Duftfritt",
  "Enkelt språk",
  "Informasjon på forhånd",
  "Hjelp fra personalet",
];
const STK_AT = [67, 91, 115].flatMap((y) =>
  [106, 134, 162, 190, 218].map((x): [number, number] => [
    (x / 320) * 100,
    (y / 180) * 100,
  ]),
);
// .qart.shop .stk: 6.9 % of the drawing's width, square, centred on its spot.
const STK_W = 6.9;
const STK_H = (STK_W * 320) / 180;

export function entOn(access: readonly string[]): Record<string, boolean> {
  const has = (l: string) => access.includes(l);
  return {
    steps: !has("Trinnfri inngang"),
    ramp: has("Trinnfri inngang"),
    lift: has("Heis"),
    auto: has("Automatisk døråpner"),
    park: has("HC-parkering"),
    bench: has("Hvileplasser"),
    guide: has("Ledsager for synshemmede"),
    bowl: has("Førerhund og servicehund"),
    sign: has("Tydelig skilting"),
    bright: !has("Dempet lys"),
    dim: has("Dempet lys"),
  };
}

function Stickers({ access }: { access: readonly string[] }) {
  return (
    <>
      {ACC_STK.map((l, i) => {
        const [x, y] = STK_AT[i]!;
        return (
          <FadeLayer
            key={l}
            shown={access.includes(l)}
            pop
            style={{
              position: "absolute",
              left: `${x - STK_W / 2}%`,
              top: `${y - STK_H / 2}%`,
              width: `${STK_W}%`,
              height: `${STK_H}%`,
            }}
          >
            <View className="flex-1 items-center justify-center rounded-xs bg-surface">
              <Glyph
                name={ACCESS_ICON.get(l) ?? "ion:ellipse-outline"}
                size={12}
              />
            </View>
          </FadeLayer>
        );
      })}
    </>
  );
}

function AccessPage({ n }: StepPageProps) {
  const { access } = useAnswers();
  const answer = useAnswer();
  const art = useArtShown();
  const on = useMemo(() => entOn(access), [access]);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const toggle = useCallback(
    (v: string) =>
      answer({
        access: pickExclusive(
          useOnbDraft.getState().answers.access,
          v,
          ACCESS_NONE,
        ),
      }),
    [answer],
  );
  return (
    <OnbPage
      eyebrow={CHAPTER[n]}
      title={`Trenger du tilrette${SHY}legging?`} // [F]
      scrollRef={scrollRef}
      sub="Velg alt som passer."
      art={
        art ? (
          <OnbStage
            name="shop"
            on={on}
            style={{ width: "100%", maxWidth: 400, alignSelf: "center" }}
          >
            <Stickers access={access} />
          </OnbStage>
        ) : null
      }
      preset={presetLine("Tilgjengelighetsfunksjoner")}
    >
      <OptRow
        title={ACCESS_NONE}
        checked={access.includes(ACCESS_NONE)}
        multi
        onPress={() => toggle(ACCESS_NONE)}
      />
      <FoldGroups
        q="access"
        groups={ACCESS}
        picked={access}
        onToggle={toggle}
        scrollRef={scrollRef}
      />
    </OnbPage>
  );
}

// ---------- 20 Kjønn ----------

const GENDER = ["Kvinne", "Mann", "Ikke-binær", "Vil ikke si"];
// The picked badge turns ink; «Vil ikke si» lights none.
const genderOn = (g: string | null) => ({
  f: g === "Kvinne",
  m: g === "Mann",
  nb: g === "Ikke-binær",
});

function GenderPage({ n }: StepPageProps) {
  const { gender } = useAnswers();
  const answer = useAnswer();
  const art = useArtShown();
  const on = useMemo(() => genderOn(gender), [gender]);
  return (
    <OnbPage
      eyebrow={CHAPTER[n]}
      title="Hva er kjønnet ditt?" // [F]
      sub="Velg det som passer best."
      art={
        art ? (
          <OnbStage
            name="genderBadge"
            on={on}
            style={{ width: "100%", maxWidth: 340, alignSelf: "center" }}
          />
        ) : null
      }
    >
      <View className="gap-3" accessibilityRole="radiogroup">
        {GENDER.map((g) => (
          <OptRow
            key={g}
            title={g}
            pill
            checked={gender === g}
            onPress={() => answer({ gender: gender === g ? null : g })}
          />
        ))}
      </View>
    </OnbPage>
  );
}

// ---------- 21 Nasjonalitet ----------

const NAT_MAX = 5;

function NatRow({
  label,
  checked,
  onPress,
}: {
  label: string;
  checked: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      onPress={onPress}
      pressedScale={0.99}
      contentClassName="flex-row items-center gap-3 border-b border-line pl-2 pr-1"
      contentStyle={{ minHeight: 52 }}
    >
      <Text
        variant="body"
        weight={checked ? "semibold" : undefined}
        numberOfLines={1}
        className="flex-1"
      >
        {label}
      </Text>
      <OnbMark checked={checked} square />
    </Pressable>
  );
}

/** The globe, static (the app has no map data for it yet: the prototype
 *  turns it to the country with d3-geo; F22). The first country picked sits
 *  on a tag under it, «+N» for the others. */
function Globe({ nats }: { nats: readonly string[] }) {
  // The first pick leads (onboarding walk 2026-12-21: «Italia +1» after
  // Norge, Italia read as if Italia came first); a later pick shows as «+N».
  const first = nats[0];
  const elevTag = useElevation().e1;
  // Round 15/38: the land turns to the country picked first and zooms on it;
  // the tag sits left of its dot, its line ending by the dot. A country the
  // map does not hold: the tag under the globe (audit 0678).
  const v = useMemo(() => viewOf(first ? countryOf(first) : null), [first]);
  const dot = dotInBox(v.at);
  const pc = (n: number, of: number) => `${(n / of) * 100}%` as const;
  const tag = first ? (
    <View
      className="flex-row items-center gap-1 rounded-sm bg-surface px-3 py-1"
      style={{ minHeight: 26, maxWidth: "100%", ...elevTag }}
    >
      <Text variant="label" weight="semibold" numberOfLines={1}>
        {first}
      </Text>
      {nats.length > 1 ? (
        <Text variant="label" weight="semibold">
          {`+${nats.length - 1}`}
        </Text>
      ) : null}
    </View>
  ) : null;
  return (
    <OnbStage
      name="globe"
      on={{ over: true }}
      // The prototype's globe at rest (≈150 pt on a 390 pt phone): at 230
      // the list went below the fold (parity audit 2026-12-13 M6).
      style={{ width: "100%", maxWidth: 150, alignSelf: "center" }}
    >
      <GlobeLand v={v} nat={first ?? ""} />
      {tag && dot ? (
        <View
          pointerEvents="none"
          className="flex-row items-center"
          style={{
            position: "absolute",
            top: pc(dot[1], GLB.H),
            right: pc(GLB.W - dot[0], GLB.W),
            marginTop: -13,
            maxWidth: "90%",
          }}
        >
          {tag}
          <View
            style={{ width: 10, height: 2, opacity: 0.6 }}
            className="bg-muted"
          />
        </View>
      ) : tag ? (
        <View
          pointerEvents="none"
          className="items-center"
          style={{ position: "absolute", left: "8%", right: "8%", top: "84%" }}
        >
          {tag}
        </View>
      ) : null}
    </OnbStage>
  );
}

/** The rows: without a search the picks, then the Nordic countries; with
 *  one, up to five countries, those starting with it first. */
export function natList(f: string, nats: readonly string[]): string[] {
  if (!f)
    return [...new Set([...nats, ...NORDIC])].slice(
      0,
      Math.max(5, nats.length),
    );
  const rank = (c: string) => {
    const k = foldNb(c);
    if (k.startsWith(f)) return 0;
    if (k.split(/[ -]+/).some((w) => w.startsWith(f))) return 1;
    return f.length > 2 && k.includes(f) ? 2 : 3;
  };
  return COUNTRIES.map((c) => [rank(c), c] as const)
    .filter(([r]) => r < 3)
    .sort((a, b) => a[0] - b[0])
    .map(([, c]) => c)
    .slice(0, 5);
}

function NatPage({ n }: StepPageProps) {
  const { nats } = useAnswers();
  const answer = useAnswer();
  const art = useArtShown();
  const [q, setQ] = useState("");
  const qt = q.trim();
  const f = foldNb(qt);
  const list = natList(f, nats);
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const barRef = useRef<ComponentRef<typeof View> | null>(null);
  useScrollToWhileTyping(scrollRef, barRef, !!f);
  useAnnounceHits(q, f ? list.length : 0);
  const full = nats.length >= NAT_MAX;
  const pick = (v: string) => {
    const cur = useOnbDraft.getState().answers.nats;
    let next = cur;
    if (cur.includes(v)) next = cur.filter((x) => x !== v);
    else if (cur.length < NAT_MAX) next = [...cur, v];
    answer({ nats: next });
    // picked from a search: the list goes back to the picks
    if (next.includes(v) && qt) setQ("");
  };
  return (
    <OnbPage
      eyebrow={CHAPTER[n]}
      title={`Hva er nasjonali${SHY}teten din?`} // [F]
      sub="Søk etter landet ditt. Du kan velge opptil fem." // [F]
      art={art ? <Globe nats={nats} /> : null}
      scrollRef={scrollRef}
    >
      <View ref={barRef} collapsable={false}>
        <SearchBar
          autoCapitalize="none"
          focusRing
          placeholder="Søk etter land" // [F]
          accessibilityLabel="Søk etter land"
          value={q}
          onChangeText={setQ}
          maxLength={SEARCH_MAX}
        />
      </View>
      <View>
        {full ? (
          <Text
            variant="caption"
            tone="muted"
            className="mb-2"
            accessibilityLiveRegion="polite"
          >
            {T_NAT_FULL}
          </Text>
        ) : null}
        {list.map((c) => (
          <NatRow
            key={c}
            label={c}
            checked={nats.includes(c)}
            onPress={() => pick(c)}
          />
        ))}
        {qt && !list.length ? (
          <>
            <Text variant="label" tone="muted" className="mt-3">
              {noNat(qt)}
            </Text>
            <NatRow
              label={`Bruk «${qt}»`} // [F]
              checked={nats.includes(qt)}
              onPress={() => pick(qt)}
            />
          </>
        ) : null}
        {!full && !f ? (
          <Text variant="caption" tone="muted" className="mt-3">
            {T_NAT_MORE}
          </Text>
        ) : null}
      </View>
    </OnbPage>
  );
}

// ---------- 22 Forslag ----------

// «Ja» lights the places of the groups picked on Interesser and lists them
// first; «Nei» rings you and lights the nearest. Before an answer «Ja»
// stands faded. The «Ja» layer is composed here from the exported pins
// (ART4.forYou), since it depends on the picks.
const PIN_XY = new Map(FOR_YOU_PINS.map(([g, x, y]) => [g, [x, y] as const]));

function useJaXml(picks: readonly string[]): string {
  const scheme = useScheme();
  return useMemo(() => {
    const fy = FRAGMENTS.forYou[scheme] as Record<string, string>;
    const groups = new Set<string>();
    for (const id of picks) {
      const g = INTEREST_PIN_GROUP[id];
      if (g) groups.add(g);
    }
    const mine = groups.size ? [...groups] : ["eat", "nature"];
    const d = (g: string) => {
      const [x, y] = PIN_XY.get(g) ?? [0, 0];
      return Math.hypot(x - 150, y - 78);
    };
    const near = [...FOR_YOU_PINS].sort((a, b) => d(a[0]) - d(b[0]));
    const lead = [
      ...near.filter((p) => mine.includes(p[0])),
      ...near.filter((p) => !mine.includes(p[0])),
    ];
    const pins = FOR_YOU_PINS.map(
      ([g]) => fy[`${mine.includes(g) ? "lit" : "dim"}:${g}`] ?? "",
    ).join("");
    const rows = lead
      .slice(0, 3)
      .map(([g], i) => fy[`row${i}:${g}`] ?? "")
      .join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 220"><g>${pins}${fy.puck ?? ""}${rows}</g></svg>`;
  }, [picks, scheme]);
}

function PersPage({ n }: StepPageProps) {
  const { pers } = useAnswers();
  const picks = useOnbDraft((s) => s.picks);
  const area = useOnbDraft((s) => s.area);
  const answer = useAnswer();
  const art = useArtShown();
  const ja = useJaXml(picks);
  const v = pers ?? "ja";
  const dim = pers ? 1 : WAIT;
  // «etter avstand» only with an area to measure from [F].
  const opts: [Pers, string, string][] = [
    ["ja", "Ja", "Det du liker kommer først i For deg."],
    area
      ? ["nei", "Nei", "Nærmest først, uansett interesser."]
      : ["nei", "Nei", "Interessene dine styrer ikke rekkefølgen."],
  ]; // [F]
  return (
    <OnbPage
      eyebrow={CHAPTER[n]}
      title="Vil du se det du liker først?" // [F]
      sub={`Velg hvordan For deg på kartet sorterer${NBSP}steder.`} // [F]
      art={
        art ? (
          <OnbStage
            name="forYouBase"
            on={{ nei: v === "nei" }}
            dim={dim}
            style={{ width: "100%", maxWidth: 420, alignSelf: "center" }}
          >
            <FadeLayer
              shown={v === "ja"}
              dim={dim}
              style={{ position: "absolute", inset: 0 }}
            >
              <CachedXml xml={ja} />
            </FadeLayer>
          </OnbStage>
        ) : null
      }
    >
      <View className="gap-3" accessibilityRole="radiogroup">
        {opts.map(([key, t, l]) => (
          <OptRow
            key={key}
            title={t}
            line={l}
            checked={pers === key}
            onPress={() => answer({ pers: pers === key ? null : key })}
          />
        ))}
      </View>
      <View className="flex-row items-start gap-2">
        <Icon name="lock-closed" size="sm" tone="muted" />
        <Text variant="caption" tone="muted" className="flex-1">
          {T_PERS_LOCK}
        </Text>
      </View>
    </OnbPage>
  );
}

// ---------- The steps ----------

export const PROFILE_STEPS: StepDefs = {
  15: { Page: PhotoPage, question: true, footerSkip: true },
  16: { Page: BioPage, question: true },
  17: { Page: LangPage, question: true, search: true },
  18: { Page: DietPage, question: true },
  19: { Page: AccessPage, question: true },
  20: { Page: GenderPage, question: true },
  21: { Page: NatPage, question: true, search: true },
  22: { Page: PersPage, question: true },
};
