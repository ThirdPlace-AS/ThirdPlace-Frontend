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
  IconButton,
  LINK_SLOP,
  Pressable,
  Text,
  type IconName,
} from "@/components/ui";
import type { MockPlace } from "@/fixtures";
import { coverForPlace, libImage, libThumb } from "@/fixtures/images";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { distanceLabelFor, type Origin } from "@/lib/origin";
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
const DIM = 0.28;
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
  s,
}: {
  i: number;
  place: MockPlace;
  meta: string;
  top: boolean;
  s: Shared;
}) {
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
    return { opacity: r === 1 ? DIM * (1 - grow()) : r === 2 ? DIM : 0 };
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
      accessibilityLabel={top ? `${place.name}, ${meta}` : undefined}
      importantForAccessibility={top ? "yes" : "no-hide-descendants"}
    >
      <View className="flex-1 overflow-hidden rounded-lg bg-surfaceMuted">
        <Image
          source={libImage(coverForPlace(place))}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
          accessibilityIgnoresInvertColors
        />
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, dim]}
          className="bg-scrim"
        />
        <Animated.View
          pointerEvents="none"
          style={words}
          className="absolute bottom-0 left-0 right-0 gap-1 bg-scrim/40 px-4 pb-4 pt-3"
        >
          <Text variant="caption" tone="onMedia" numberOfLines={1}>
            {meta}
          </Text>
          <Text variant="display" tone="onMedia" numberOfLines={2}>
            {place.name}
          </Text>
        </Animated.View>
        <Stamp icon="heart" tone="ember" style={like} place="left" />
        <Stamp icon="close" tone="ink" style={nope} place="right" />
        <Stamp icon="bookmark" tone="ember" style={save} place="top" />
      </View>
    </Animated.View>
  );
}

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
  return (
    <View className="items-center gap-2">
      <IconButton
        icon={icon}
        label={label}
        variant="floating"
        size={size}
        tone={tone}
        selected={selected}
        onPress={onPress}
      />
      <View accessible={false} importantForAccessibility="no-hide-descendants">
        <Text variant="caption" tone="muted">
          {label}
        </Text>
      </View>
    </View>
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

/** The end of the stack: what was liked or kept as a hand of cards, the
 *  skipped ones in a row under it, and a quiet way back to the top. */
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
  const all = items.map((p) => ({ p, how: how(p) }));
  const liked = all.filter((x) => x.how !== "nope");
  const skipped = all.filter((x) => x.how === "nope");
  const hand = liked.length ? liked : skipped;
  const hn = hand.length;
  const layout = HAND_LAYOUT[hn] ?? HAND_LAYOUT[1]!;
  const mr = Math.max(...layout.map((c) => c[1]));
  const cw = Math.min(104, Math.max(64, (width - 32) / (hn + 0.6)));
  const ch = Math.round(cw * 1.3);
  const drop = 14;
  const n = items.filter((p) => saved.includes(p.id)).length;
  return (
    <View className="flex-1 justify-center gap-4">
      <View
        accessibilityLabel={
          liked.length ? "Det du likte eller lagret" : "Kortene" // [F]
        }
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
                left: width / 2 + cx * cw - cw / 2,
                top: dr * drop,
                width: cw,
                height: ch,
                zIndex: 10 - dr * 2,
                transform: [{ rotate: `${r}deg` }],
                opacity: liked.length ? 1 : 0.6,
              }}
              className="overflow-hidden rounded-sm border-2 border-surface bg-surfaceMuted"
            >
              <Image
                source={libThumb(coverForPlace(x.p))}
                contentFit="cover"
                style={StyleSheet.absoluteFill}
                accessibilityIgnoresInvertColors
              />
              {x.how !== "nope" ? (
                <View className="absolute right-1 top-1 h-6 w-6 items-center justify-center rounded-full bg-surface">
                  <Icon name={MARK[x.how]} size="sm" tone="ember" />
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
      <View accessible={false} importantForAccessibility="no-hide-descendants">
        <Text variant="caption" tone="muted" className="text-center">
          {hand.map((x) => x.p.name).join(" · ")}
        </Text>
      </View>
      {liked.length && skipped.length ? (
        <View className="flex-row items-center justify-center gap-2">
          <Text variant="label" tone="muted">
            Hoppet over
          </Text>
          {skipped.map((x) => (
            <View
              key={x.p.id}
              accessible
              accessibilityLabel={x.p.name}
              className="h-8 w-8 overflow-hidden rounded-xs bg-surfaceMuted"
            >
              <Image
                source={libThumb(coverForPlace(x.p))}
                contentFit="cover"
                style={StyleSheet.absoluteFill}
                accessibilityIgnoresInvertColors
              />
            </View>
          ))}
        </View>
      ) : null}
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
          className="min-h-12 justify-center"
        >
          <Text variant="label" weight="semibold">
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
      [placeTypeLabel(p), showDist ? distanceLabelFor(p.coord, origin) : null]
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
          <GestureDetector gesture={pan}>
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
                    s={shared}
                  />
                ))
                .reverse()}
            </View>
          </GestureDetector>
        ) : null}
      </View>
      {ended ? null : (
        <View
          className="flex-row items-start justify-center gap-6"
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
  );
}
