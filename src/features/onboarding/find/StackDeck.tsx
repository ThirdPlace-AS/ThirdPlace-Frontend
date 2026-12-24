// Utvalget's card stack (prototype v69 stackStep), swiped as on Sveip with
// Sveip's own numbers (motion.gesture) and pure helpers (deckLogic.ts): the
// card follows the finger from 6 pt and swings about its centre, commits past
// 45 % of the width or on a flick, flies off at its release speed or springs
// back in 165 ms, and the next card grows to its place over the first 80 pt.
// Right is «Liker» (heart), left «Hopp over» (X), up «Lagre» (bookmark). Only
// Lagre keeps a place (draft `saved`); Liker is just what was done. Every card
// acted on goes to draft `seen`. SwipeDeck itself is the Sveip tab (its own
// filters, the shared Saved store, details, rewind and share), so this is a
// small deck over the same helpers rather than a second copy of it.
//
// Cards live on the UI thread by their place in the deck (index − top), so a
// card that flies off hands the top to the next one in the same frame.
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import {
  type ComponentProps,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AccessibilityInfo,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { placeTypeLabel } from "@/components/map/services/itemType";
import {
  decideCommit,
  flyDuration,
  rotationFor,
  stampOpacity,
  type SwipeAction,
} from "@/components/swipe/deckLogic";
import {
  Icon,
  LINK_SLOP,
  Pressable,
  Text,
  type IconName,
} from "@/components/ui";
import { areaFor, type MockPlace } from "@/fixtures";
import {
  coverForPlace,
  libImage,
  libThumb,
  photosForPlace,
} from "@/fixtures/images";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { distanceLabelFor, type Origin } from "@/lib/origin";
import { media } from "@/theme/media";
import { duration, gesture as G } from "@/theme/motion";

import { useOnbDraft } from "../draft";

type How = SwipeAction;
/** The two cards behind the top one and the top one: lift and scale. */
const POSV = [
  { y: -28, s: 0.88 },
  { y: -14, s: 0.94 },
  { y: 0, s: 1 },
];
const PEEK = 28;
// The card follows the finger from 6 pt (Sveip).
const ACTIVATE_PX = 6;
// The cards behind wear a veil in the page's own muted surface, not black, so
// their peeking tops read as clean card edges in both themes; the next card's
// veil lifts as the top one moves (phone check 2026-12-13, 0746: black-dimmed
// photo slivers read as dark bars).
const VEIL_NEXT = 0.55;
const VEIL_BACK = 0.75;
// The name's backing fades in from the photo instead of a hard-edged band.
const WORDS_FADE = media.nameFoot;
// Each action takes the same column, so the three sit evenly and centred
// whatever their labels' widths; the discs share one centre line.
const ACTION_COL = 88;
// The prototype's discs: ~60 pt, the middle one ~48, glyphs ~28 and ~24 on
// an opaque disc in both themes (parity audit 2026-12-13 M11).
const DISC_XL = 60;
const DISC_LG = 48;
const FLY_EASE = Easing.bezier(0.3333, 0.2222, 0.6667, 0.5556);
const RETURN = { duration: G.swipeReturnMs, easing: Easing.in(Easing.quad) };
const THRESHOLDS = {
  commitRatio: G.swipeCommitRatio,
  assistRatio: G.swipeAssistRatio,
  vertCommitRatio: G.swipeVertCommitRatio,
  velocity: G.swipeVelocity,
  fastVelocity: G.swipeFastVelocity,
  fastAssistRatio: G.swipeFastAssistRatio,
  vertVelocity: G.swipeVertVelocity,
};
const CODE: Record<How, number> = { like: 1, nope: 2, save: 3 };
const ACT: Record<number, How> = { 1: "like", 2: "nope", 3: "save" };

// The hand at the end: [across in card widths, steps down, tilt in degrees].
const HAND_LAYOUT: Record<number, [number, number, number][]> = {
  1: [[0, 0, 0]],
  2: [
    [-0.53, 0, -3],
    [0.53, 0, 3],
  ],
  3: [
    [-0.5, 1, -5],
    [0, 0, 0],
    [0.5, 1, 5],
  ],
  4: [
    [-0.96, 1, -6],
    [-0.52, 0, -2],
    [0.52, 0, 2],
    [0.96, 1, 6],
  ],
  5: [
    [-0.9, 2, -6],
    [-0.45, 1, -3],
    [0, 0, 0],
    [0.45, 1, 3],
    [0.9, 2, 6],
  ],
};

// Where the deck was left, so a step back to it shows the same card.
let kept: { sig: string; idx: number; how: Record<string, How> } = {
  sig: "",
  idx: 0,
  how: {},
};

type Shared = {
  idx: SharedValue<number>;
  tx: SharedValue<number>;
  ty: SharedValue<number>;
  grab: SharedValue<number>;
  fade: SharedValue<number>;
  w: SharedValue<number>;
  h: SharedValue<number>;
  still: boolean;
};

function Stamp({
  icon,
  tone,
  style,
  place,
}: {
  icon: IconName;
  tone: "ember" | "ink";
  style: ComponentProps<typeof Animated.View>["style"];
  place: "left" | "right" | "top";
}) {
  const pos =
    place === "left"
      ? "left-4 top-4"
      : place === "right"
        ? "right-4 top-4"
        : "left-0 right-0 top-4 items-center";
  // The stamp grows from nothing with the drag (core View → Animated.View →
  // core View, so className holds on a cold start).
  return (
    <View pointerEvents="none" className={`absolute ${pos}`}>
      <Animated.View style={style}>
        <View className="h-16 w-16 items-center justify-center rounded-full bg-surface">
          <Icon name={icon} size="xl" tone={tone} />
        </View>
      </Animated.View>
    </View>
  );
}

function Card({
  i,
  place,
  meta,
  top,
  photo,
  s,
}: {
  i: number;
  place: MockPlace;
  meta: string;
  top: boolean;
  /** Which of the place's photos shows (the top card steps them on a tap). */
  photo: number;
  s: Shared;
}) {
  const photos = photosOf(place);
  const shown =
    photos[Math.min(photo, photos.length - 1)] ?? coverForPlace(place);
  const { idx, tx, ty, grab, fade, w, h, still } = s;
  const card = useAnimatedStyle(() => {
    const r = i - idx.get();
    if (r < 0 || r > 2)
      return {
        opacity: 0,
        transform: [{ translateY: POSV[0]!.y }, { scale: POSV[0]!.s }],
      };
    if (r === 0) {
      const rot = still
        ? 0
        : rotationFor(
            tx.get(),
            w.get(),
            G.swipeRotatePerWidth,
            G.swipeMaxRotateDeg,
            grab.get(),
          );
      return {
        opacity: fade.get(),
        transform: [
          { translateX: tx.get() },
          { translateY: ty.get() + h.get() / 2 },
          { rotate: `${rot}deg` },
          { translateY: -h.get() / 2 },
        ],
      };
    }
    const p = still
      ? 0
      : Math.min(1, Math.hypot(tx.get(), ty.get()) / G.swipeNextGrowPx);
    const a = POSV[2 - r]!;
    const b = POSV[3 - r]!;
    return {
      opacity: 1,
      transform: [
        { translateY: a.y + (b.y - a.y) * p },
        { scale: a.s + (b.s - a.s) * p },
      ],
    };
  });
  // The next card's photo brightens and its words show as the top one moves.
  const grow = () => {
    "worklet";
    return still
      ? 0
      : Math.min(1, Math.hypot(tx.get(), ty.get()) / G.swipeNextGrowPx);
  };
  const dim = useAnimatedStyle(() => {
    const r = i - idx.get();
    return {
      opacity: r === 1 ? VEIL_NEXT * (1 - grow()) : r === 2 ? VEIL_BACK : 0,
    };
  });
  const words = useAnimatedStyle(() => {
    const r = i - idx.get();
    return { opacity: r === 0 ? 1 : r === 1 ? grow() : 0 };
  });
  // Each stamp shows from 6 % of the width and is full by 14 %; the save stamp
  // follows the up drag to its commit line.
  const stampP = (which: How) => {
    "worklet";
    if (i !== idx.get()) return 0;
    if (which === "save") {
      const line = h.get() * G.swipeVertCommitRatio * G.swipeVertDamp || 1;
      return Math.min(1, Math.max(0, -ty.get() / line));
    }
    return stampOpacity(
      which === "like" ? tx.get() : -tx.get(),
      w.get(),
      G.swipeStampStart,
      G.swipeStampRamp,
    );
  };
  const like = useAnimatedStyle(() => {
    const p = stampP("like");
    return { opacity: p, transform: [{ scale: still ? 1 : p }] };
  });
  const nope = useAnimatedStyle(() => {
    const p = stampP("nope");
    return { opacity: p, transform: [{ scale: still ? 1 : p }] };
  });
  const save = useAnimatedStyle(() => {
    const p = stampP("save");
    return { opacity: p, transform: [{ scale: still ? 1 : p }] };
  });
  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        { top: PEEK, transformOrigin: "50% 0%" },
        card,
      ]}
      accessible={top}
      accessibilityLabel={
        top
          ? [place.name, meta, ...place.vibes.slice(0, VIBES)].join(", ")
          : undefined
      }
      importantForAccessibility={top ? "yes" : "no-hide-descendants"}
    >
      {/* A hairline edge: without shadows (0745) a photo's light or dark
          rim otherwise melts into the page. */}
      <View className="flex-1 overflow-hidden rounded-lg border border-line bg-surfaceMuted">
        <Image
          source={libImage(shown)}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
          accessibilityIgnoresInvertColors
        />
        {photos.length > 1 ? (
          // How many photos, as on Sveip's card: a centred cluster of short
          // pills at the top, the one on show white.
          <Animated.View
            pointerEvents="none"
            className="absolute inset-x-0 top-0 flex-row justify-center gap-1 pt-3"
            style={[words, { height: PILLS_FADE_H }]}
          >
            {/* A short shade so the pills read on a bright photo, as on
                Sveip's card. */}
            <LinearGradient
              colors={PILLS_FADE}
              style={StyleSheet.absoluteFill}
            />
            {photos.map((k, n) => (
              <View
                key={k}
                style={{ width: 8, height: 4 }}
                className={`rounded-full ${n === Math.min(photo, photos.length - 1) ? "bg-onMedia" : "bg-onMedia/50"}`}
              />
            ))}
          </Animated.View>
        ) : null}
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, dim]}
          className="bg-surfaceMuted"
        />
        <Animated.View
          pointerEvents="none"
          className="absolute bottom-0 left-0 right-0 gap-1 px-4 pt-16"
          // Room under the name for the action row that sits on the card.
          style={[words, { paddingBottom: ACTIONS_H + 8 }]}
        >
          <LinearGradient
            colors={WORDS_FADE}
            locations={[0, 0.35, 1]}
            style={StyleSheet.absoluteFill}
          />
          {/* The prototype's .scard .t small: uppercase, semibold. */}
          <Text
            variant="caption"
            weight="semibold"
            tone="onMedia"
            numberOfLines={1}
            className="uppercase"
            style={{ letterSpacing: 0.3 }}
          >
            {meta}
          </Text>
          {/* One line, as on Sveip: a long name shrinks to fit, so the block
              keeps one height from card to card. */}
          <Text
            variant="display"
            tone="onMedia"
            className="tracking-tight"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
          >
            {place.name}
          </Text>
          {place.vibes.length > 0 ? (
            // What the place feels like, the taste this page asks about; the
            // chips of Sveip's card.
            <View className="mt-1 flex-row gap-2 overflow-hidden">
              {place.vibes.slice(0, VIBES).map((v) => (
                <View
                  key={v}
                  className="rounded-full px-3 py-1"
                  style={{
                    backgroundColor: media.fillSubtle,
                    borderWidth: 1,
                    borderColor: media.hairlineStrong,
                  }}
                >
                  <Text
                    variant="label"
                    weight="medium"
                    tone="onMedia"
                    numberOfLines={1}
                  >
                    {v}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </Animated.View>
        <Stamp icon="heart" tone="ember" style={like} place="left" />
        <Stamp icon="close" tone="ink" style={nope} place="right" />
        <Stamp icon="bookmark" tone="ember" style={save} place="top" />
      </View>
    </Animated.View>
  );
}

const PILLS_FADE = media.topFade;
const PILLS_FADE_H = 48;
/** At most this many vibe chips under the name (one row, as on Sveip). */
const VIBES = 3;
/** At most this many photos a card steps through on a tap. */
const PHOTOS = 4;
const photosOf = (p: MockPlace) => photosForPlace(p).slice(0, PHOTOS);

/** The action row's height on the card: a 56 pt disc, its label, the gap
 *  and the bottom inset. */
const ACTIONS_H = 56 + 4 + 18 + 16;

/** A dark disc with a white label, on the card's photo (prototype v69: the
 *  three actions sit inside the card; audit 2026-12-09 a19). */
function Disc({
  icon,
  label,
  size,
  tone,
  selected,
  onPress,
}: {
  icon: IconName;
  label: string;
  size: "lg" | "xl";
  tone?: "ember";
  selected?: boolean;
  onPress: () => void;
}) {
  const d = size === "xl" ? DISC_XL : DISC_LG;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected ? { selected: true } : undefined}
      onPress={onPress}
      className="items-center gap-1"
      style={{ width: ACTION_COL }}
    >
      <View className="items-center justify-center" style={{ height: DISC_XL }}>
        <View
          className="items-center justify-center rounded-full"
          style={{ width: d, height: d, backgroundColor: media.disc }}
        >
          <View
            style={
              size === "xl" ? { transform: [{ scale: 28 / 24 }] } : undefined
            }
          >
            <Icon name={icon} size="lg" tone={tone ?? "onMedia"} />
          </View>
        </View>
      </View>
      <View accessible={false} importantForAccessibility="no-hide-descendants">
        <Text variant="caption" weight="semibold" tone="onMedia">
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const MARK: Record<How, IconName> = {
  like: "heart",
  save: "bookmark",
  nope: "close",
};
const WORD: Record<How, string> = {
  like: "Liker",
  save: "Lagret",
  nope: "Hoppet over", // [F]
};

/** The fan's name size: 11 pt, smaller when the longest word would not fit
 *  the card's width, so a name breaks between words, never inside one
 *  («Samtalekl ubben», parity audit 2026-12-13). Bold Inter averages about
 *  0.6 em a letter. */
function nameFit(name: string, room: number) {
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length), 1);
  const fs = Math.max(8, Math.min(11, Math.floor(room / (longest * 0.6))));
  return { fontSize: fs, lineHeight: Math.round(fs * 1.27) };
}

/** The end of the stack: every card fanned out on a grey panel with its kind,
 *  name and mark (skipped ones dimmed, no mark), and an underlined way back
 *  to the top (prototype v69; audit 2026-12-09 a20). */
function StackEnd({
  items,
  how,
  saved,
  width,
  onAgain,
}: {
  items: MockPlace[];
  how: (p: MockPlace) => How;
  saved: readonly string[];
  width: number;
  onAgain: () => void;
}) {
  const hand = items.map((p) => ({ p, how: how(p) }));
  const hn = hand.length;
  const layout = HAND_LAYOUT[hn] ?? HAND_LAYOUT[1]!;
  const mr = Math.max(...layout.map((c) => c[1]));
  const inner = Math.max(0, width - 32);
  const cw = Math.round(Math.min(100, Math.max(72, inner * 0.29)));
  const ch = Math.round(cw * 1.3);
  // Each row down sits ~40 % of a card lower, so the names of the cards
  // behind show under the ones in front.
  const drop = Math.round(ch * 0.42);
  const n = items.filter((p) => saved.includes(p.id)).length;
  return (
    <View className="flex-1 justify-center gap-4 rounded-lg bg-surfaceMuted px-4 py-6">
      <View
        accessibilityLabel="Kortene" // [F]
        style={{ height: ch + mr * drop }}
      >
        {hand.map((x, i) => {
          const [cx, dr, r] = layout[i]!;
          return (
            <View
              key={x.p.id}
              accessible
              accessibilityLabel={`${x.p.name}, ${WORD[x.how]}`}
              style={{
                position: "absolute",
                left: inner / 2 + cx * cw * 1.2 - cw / 2,
                top: dr * drop,
                width: cw,
                height: ch,
                zIndex: 10 - dr * 2,
                transform: [{ rotate: `${r}deg` }],
              }}
              className="overflow-hidden rounded-sm bg-surfaceMuted"
            >
              <Image
                source={libThumb(coverForPlace(x.p))}
                contentFit="cover"
                style={StyleSheet.absoluteFill}
                accessibilityIgnoresInvertColors
              />
              {/* A skipped card is darkened, not see-through: at 60 % opacity
                  the panel washed it out (parity audit 2026-12-13, Low). */}
              {x.how === "nope" ? (
                <View
                  pointerEvents="none"
                  style={StyleSheet.absoluteFill}
                  className="bg-scrim/40"
                />
              ) : null}
              <View className="absolute bottom-0 left-0 right-0 bg-scrim/50 px-2 pb-2 pt-1">
                <Text
                  variant="caption"
                  weight="medium"
                  tone="onMedia"
                  // Two lines in plain case, hyphenated: one uppercase line
                  // cut the long compounds («Sandvolleyballhall») on an
                  // 80 px card (onboarding walk 2026-12-21). The name's
                  // size, never larger: a fixed 11 px stood over a long name
                  // fitted down to 8 px.
                  numberOfLines={2}
                  android_hyphenationFrequency="full"
                  style={nameFit(x.p.name, cw - 16)}
                >
                  {placeTypeLabel(x.p)}
                </Text>
                <Text
                  variant="caption"
                  weight="bold"
                  tone="onMedia"
                  numberOfLines={2}
                  style={nameFit(x.p.name, cw - 16)}
                >
                  {x.p.name}
                </Text>
              </View>
              {x.how !== "nope" ? (
                <View className="absolute right-1 top-1 h-6 w-6 items-center justify-center rounded-full bg-surface">
                  <Icon name={MARK[x.how]} size="sm" tone="ember" />
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
      <View className="items-center gap-2">
        <Text variant="title" accessibilityRole="header">
          Det var alle fem
        </Text>
        <Text variant="body" tone="muted" className="text-center">
          {
            n
              ? `Du lagret ${n} ${n === 1 ? "sted" : "steder"}. Du finner ${n === 1 ? "det" : "dem"} i Lagret når kontoen er laget.` // [F]
              : "Se dem igjen, eller gå videre." /* [F] */
          }
        </Text>
        <Pressable
          accessibilityRole="button"
          hitSlop={LINK_SLOP}
          onPress={onAgain}
          className="min-h-target justify-center"
        >
          <Text variant="label" className="underline">
            Se kortene igjen
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export function StackDeck({
  items,
  origin,
  showDist,
}: {
  items: MockPlace[];
  origin: Origin;
  /** A distance only with an area picked (the default centre is not the person's). */
  showDist: boolean;
}) {
  const saved = useOnbDraft((s) => s.saved);
  const reduced = useReducedMotion();
  const n = items.length;
  const sig = items.map((p) => p.id).join(",");
  const [idx, setIdx] = useState(() => (kept.sig === sig ? kept.idx : 0));
  const [how, setHow] = useState<Record<string, How>>(() =>
    kept.sig === sig ? kept.how : {},
  );
  // The top card's photo, back to its first whenever another card is on top.
  const [photo, setPhoto] = useState({ at: idx, n: 0 });
  const photoNow = photo.at === idx ? photo.n : 0;
  const [prevSig, setPrevSig] = useState(sig);
  if (prevSig !== sig) {
    setPrevSig(sig);
    setIdx(0);
    setHow({});
  }
  useEffect(() => {
    kept = { sig, idx, how };
  }, [sig, idx, how]);

  const idxSV = useSharedValue(idx);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const grab = useSharedValue(1);
  const fade = useSharedValue(1);
  const wSV = useSharedValue(0);
  const hSV = useSharedValue(0);
  const busy = useSharedValue(false);
  const flyAct = useSharedValue(0);
  const [area, setArea] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    idxSV.set(idx);
  }, [idx, idxSV]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setArea({ w: width, h: height });
    wSV.set(width);
    hSV.set(Math.max(0, height - PEEK));
  };

  const metaOf = useCallback(
    (p: MockPlace) =>
      [
        placeTypeLabel(p),
        areaFor(p.coord).name,
        showDist ? distanceLabelFor(p.coord, origin) : null,
      ]
        .filter(Boolean)
        .join(" · "),
    [showDist, origin],
  );

  // What happens once a card has left: the draft, the end panel, the screen reader.
  const onDone = useRef<(ni: number, code: number) => void>(() => {});
  useEffect(() => {
    onDone.current = (ni, code) => {
      const act = ACT[code];
      const card = items[ni - 1];
      if (!act || !card) return;
      const d = useOnbDraft.getState();
      const seen = d.seen.includes(card.id) ? d.seen : [...d.seen, card.id];
      const was = d.saved.includes(card.id);
      const savedNext =
        act === "save"
          ? was
            ? d.saved
            : [...d.saved, card.id]
          : d.saved.filter((x) => x !== card.id);
      d.patch({ seen, saved: savedNext });
      setHow((h) => ({ ...h, [card.id]: act }));
      setIdx(ni);
      const next = items[ni];
      AccessibilityInfo.announceForAccessibility(
        `${act === "save" ? `${card.name} er lagret. ` : ""}${next ? `${next.name}, ${metaOf(next)}` : "Det var alle fem." /* [F] */}`,
      );
    };
  }, [items, metaOf]);
  const done = useCallback((ni: number, code: number) => {
    onDone.current(ni, code);
  }, []);

  const finish = useCallback(() => {
    "worklet";
    const code = flyAct.get();
    if (!code) return;
    flyAct.set(0);
    const ni = idxSV.get() + 1;
    idxSV.set(ni);
    tx.set(0);
    ty.set(0);
    fade.set(1);
    busy.set(false);
    runOnJS(done)(ni, code);
  }, [busy, done, fade, flyAct, idxSV, tx, ty]);

  const fly = useCallback(
    (act: How, v: number) => {
      "worklet";
      if (busy.get() || idxSV.get() >= n) return;
      busy.set(true);
      flyAct.set(CODE[act]);
      const end = (fin?: boolean) => {
        "worklet";
        if (fin) finish();
      };
      if (reduced) {
        fade.set(withTiming(0, { duration: duration.fast }, end));
        return;
      }
      const W = wSV.get() + 16;
      const ms = flyDuration(
        G.swipeFlyTravel * W,
        v,
        G.swipeFlyMinSpeed,
        G.swipeFlyMinMs,
        G.swipeFlyMaxMs,
        2 / 3,
      );
      const o = { duration: ms, easing: FLY_EASE };
      if (act === "save")
        ty.set(withTiming(-G.swipeFlyTravel * (hSV.get() + 200), o, end));
      else
        tx.set(
          withTiming((act === "like" ? 1 : -1) * G.swipeFlyTravel * W, o, end),
        );
    },
    [busy, fade, finish, flyAct, hSV, idxSV, n, reduced, tx, ty, wSV],
  );

  // A tap on the top card steps its photos: the left half back, the right
  // half on, as on Sveip. The tap gives up past 6 px, as the pan takes over.
  const step = useCallback(
    (x: number) => {
      const p = items[idx];
      if (!p) return;
      const count = photosOf(p).length;
      const d = x < area.w / 2 ? -1 : 1;
      setPhoto((ph) => {
        const n = ph.at === idx ? ph.n : 0;
        return { at: idx, n: Math.max(0, Math.min(count - 1, n + d)) };
      });
    },
    [items, idx, area.w],
  );
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-ACTIVATE_PX, ACTIVATE_PX])
        .activeOffsetY([-ACTIVATE_PX, ACTIVATE_PX])
        // eslint-disable-next-line react-hooks/refs
        .onBegin((e) => {
          // A touch during a fly-off ends it at once, as on Sveip.
          if (busy.get() && flyAct.get()) {
            cancelAnimation(tx);
            cancelAnimation(ty);
            cancelAnimation(fade);
            finish();
          }
          grab.set(e.y - PEEK < hSV.get() / 2 ? 1 : -1);
        })
        .onUpdate((e) => {
          if (busy.get() || idxSV.get() >= n) return;
          tx.set(e.translationX);
          ty.set(e.translationY * G.swipeVertDamp);
        })
        // The gesture callbacks run on the UI thread, never during render: the
        // refs heuristic cannot see that (as in SwipeDeck).
        // eslint-disable-next-line react-hooks/refs
        .onEnd((e) => {
          if (busy.get() || idxSV.get() >= n) return;
          const act = decideCommit(
            {
              dx: tx.get(),
              dy: ty.get() / G.swipeVertDamp,
              vx: e.velocityX,
              vy: e.velocityY,
              w: wSV.get(),
              h: hSV.get(),
            },
            THRESHOLDS,
          );
          if (!act) {
            tx.set(withTiming(0, RETURN));
            ty.set(withTiming(0, RETURN));
            return;
          }
          fly(act, act === "save" ? e.velocityY : e.velocityX);
        }),
    [busy, fade, finish, fly, flyAct, grab, hSV, idxSV, n, tx, ty, wSV],
  );
  const cardGesture = useMemo(() => {
    const tap = Gesture.Tap()
      .maxDistance(ACTIVATE_PX)
      .onEnd((e, ok) => {
        if (ok && !busy.get() && idxSV.get() < n) runOnJS(step)(e.x);
      });
    return Gesture.Race(pan, tap);
  }, [busy, idxSV, n, pan, step]);

  const shared: Shared = {
    idx: idxSV,
    tx,
    ty,
    grab,
    fade,
    w: wSV,
    h: hSV,
    still: reduced,
  };
  const ended = idx >= n;
  const front = items[idx];
  const frontSaved = !!front && saved.includes(front.id);
  const again = () => {
    if (busy.get()) return;
    tx.set(0);
    ty.set(0);
    idxSV.set(0);
    setIdx(0);
    const first = items[0];
    if (first)
      AccessibilityInfo.announceForAccessibility(
        `${first.name}, ${metaOf(first)}`,
      );
  };
  const howOf = (p: MockPlace): How =>
    how[p.id] ?? (saved.includes(p.id) ? "save" : "nope");

  return (
    <View className="flex-1 gap-4">
      <View className="flex-1" onLayout={onLayout}>
        {ended ? (
          <StackEnd
            items={items}
            how={howOf}
            saved={saved}
            width={area.w}
            onAgain={again}
          />
        ) : area.w > 0 ? (
          <GestureDetector gesture={cardGesture}>
            <View
              className="flex-1"
              accessibilityRole="list"
              accessibilityLabel="Steder" // [F]
            >
              {items
                .map((p, i) => (
                  <Card
                    key={p.id}
                    i={i}
                    place={p}
                    meta={metaOf(p)}
                    top={i === idx}
                    photo={i === idx ? photoNow : 0}
                    s={shared}
                  />
                ))
                .reverse()}
            </View>
          </GestureDetector>
        ) : null}
        {ended || area.w === 0 ? null : (
          <View
            pointerEvents="box-none"
            className="absolute bottom-0 left-0 right-0 flex-row items-start justify-center gap-2 pb-4"
            accessibilityLabel="Kortet" // [F]
          >
            <Disc
              icon="close"
              label="Hopp over"
              size="xl"
              onPress={() => fly("nope", 0)}
            />
            <Disc
              icon={frontSaved ? "bookmark" : "bookmark-outline"}
              label={frontSaved ? "Lagret" : "Lagre"}
              size="lg"
              tone={frontSaved ? "ember" : undefined}
              selected={frontSaved}
              onPress={() => fly("save", 0)}
            />
            <Disc
              icon="heart"
              label="Liker"
              size="xl"
              tone="ember"
              onPress={() => fly("like", 0)}
            />
          </View>
        )}
      </View>
    </View>
  );
}
