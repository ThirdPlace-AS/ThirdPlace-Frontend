import { Image } from "expo-image";
import { useEffect, type ReactNode } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

import {
  experienceTypeLabel,
  placeTypeLabel,
} from "@/components/map/services/itemType";
import { HeartToggle, Text } from "@/components/ui";
import { coverForPlace, imagePreview, libThumb } from "@/fixtures/images";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { distanceMeters, formatDistance } from "@/lib/distance";
import { MENU_FOOTNOTE } from "@/features/place/MenuScreen";
import { easing } from "@/theme/motion";

import type { Part } from "../flow";
import type { RevealCard, RevealItem, RevealStepId } from "./revealFacts";
import { WhyChip } from "../steps/marks";
import { OnbTitle } from "../steps/OnbPage";

// A reveal page (v67c): «Fra {del}», then either the profile as others see it
// (36) or «Her er mer å utforske» (37–39) and up to three cards, each with the
// one fact that made it. A card opens nothing (before the account exists that
// would let someone join or chat without one, founder answer #1); its
// bookmark keeps it for Lagret once the account is made. Cards rise 12 pt,
// 50 ms apart, 320 ms decelerate; with reduced motion they are simply there.

const RISE_PX = 12;
const RISE_MS = 320;
const RISE_GAP = 50;
const RISE_START = 80;
const THUMB = 72;
const ENTER = Easing.bezier(...easing.enter);

function Rise({ index, children }: { index: number; children: ReactNode }) {
  const reduced = useReducedMotion();
  const t = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) {
      t.set(1);
      return;
    }
    t.set(
      withDelay(
        RISE_START + index * RISE_GAP,
        withTiming(1, { duration: RISE_MS, easing: ENTER }),
      ),
    );
  }, [index, reduced, t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.get(),
    transform: [{ translateY: (1 - t.get()) * RISE_PX }],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

const coverOf = (it: RevealItem) =>
  it.kind === "place" ? libThumb(coverForPlace(it.place)) : it.exp.photos[0];
const titleOf = (it: RevealItem) =>
  it.kind === "place" ? it.place.name : it.exp.title;
const typeOf = (it: RevealItem) =>
  it.kind === "place" ? placeTypeLabel(it.place) : experienceTypeLabel(it.exp);
const coordOf = (it: RevealItem) =>
  it.kind === "place" ? it.place.coord : it.exp.meetingPoint.coord;

function CardRow({
  card,
  origin,
  saved,
  onToggleSave,
}: {
  card: RevealCard;
  origin: [number, number];
  saved: boolean;
  onToggleSave: () => void;
}) {
  const it = card.item;
  const title = titleOf(it);
  const meta = [
    typeOf(it),
    card.noDist ? null : formatDistance(distanceMeters(origin, coordOf(it))),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <View className="flex-row items-center gap-3">
      <View
        accessible
        accessibilityLabel={[title, meta, card.chip, card.note]
          .filter(Boolean)
          .join(", ")}
        className="flex-1 flex-row items-center gap-3"
      >
        <View className="overflow-hidden rounded-sm bg-surfaceMuted">
          <Image
            source={coverOf(it)}
            // The blurred preview paints while the photo decodes, so a first
            // visit shows no empty grey box (walk 2026-12-12 N8).
            placeholder={imagePreview(coverOf(it))}
            placeholderContentFit="cover"
            contentFit="cover"
            style={{ width: THUMB, height: THUMB }}
            accessibilityIgnoresInvertColors
          />
        </View>
        <View className="flex-1 gap-1">
          <Text variant="body" weight="semibold" numberOfLines={2}>
            {title}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {meta}
          </Text>
          <WhyChip text={card.chip} />
          {card.note ? (
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {card.note}
            </Text>
          ) : null}
        </View>
      </View>
      <HeartToggle
        kind="bookmark"
        variant="ghost"
        selected={saved}
        onToggle={onToggleSave}
        label={saved ? `Fjern ${title} fra lagret` : `Lagre ${title}`}
      />
    </View>
  );
}

export function RevealStep({
  n,
  part,
  cards,
  origin,
  saved,
  onToggleSave,
  profile,
}: {
  n: RevealStepId;
  part: Part;
  cards: RevealCard[];
  origin: [number, number];
  /** Keys kept for Lagret. */
  saved: ReadonlySet<string>;
  onToggleSave: (key: string) => void;
  /** Step 36: the profile card as the profile page would show it. */
  profile?: ReactNode;
}) {
  const about = n === 36;
  return (
    <View className="gap-6">
      <OnbTitle
        eyebrow={`Fra ${part}`}
        title={about ? "Slik ser andre deg" : "Her er mer å utforske"}
        sub={
          about
            ? "Dette står på profilen din. Du kan endre det senere."
            : "Steder og opplevelser ut fra svarene dine. Lagre dem du vil se igjen."
        }
      />
      {about && profile ? <Rise index={0}>{profile}</Rise> : null}
      {cards.length ? (
        <View className="gap-4">
          {about ? (
            <Text variant="title" accessibilityRole="header">
              På språkene dine
            </Text>
          ) : null}
          {cards.map((c, i) => (
            <Rise key={c.item.key} index={about ? i + 1 : i}>
              <CardRow
                card={c}
                origin={origin}
                saved={saved.has(c.item.key)}
                onToggleSave={() => onToggleSave(c.item.key)}
              />
            </Rise>
          ))}
          {cards.some((c) => c.menu) ? (
            <Text variant="caption" tone="muted">
              {MENU_FOOTNOTE}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
