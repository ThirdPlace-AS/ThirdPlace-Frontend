// "Vurderinger" section of an experience or place page (Phase 12 H4a), laid
// out like the founder's reference video: "★ 4,7 · 3 vurderinger" as the
// section title, a horizontal rail of review cards with hairline dividers, a
// grey "Vis alle vurderinger" button and the "Slik fungerer vurderinger"
// link (no underline since 2026-12-25). Count and score are derived from the list shown.
import { useState } from "react";
import { View } from "react-native";
// Rails in the map page sheet scroll with Gesture Handler: its pan gesture
// took the horizontal drag from the core ScrollView on Android (phone
// 2026-11-26).
import { ScrollView as RailScrollView } from "react-native-gesture-handler";

import {
  Button,
  LINK_SLOP,
  Pressable,
  Sheet,
  Section,
  Text,
} from "@/components/ui";
import { ratingOf } from "@/fixtures";
import { hasScore, formatRating, reviewCountLabel } from "@/lib/format";

import { ReviewCard, type ReviewLike } from "./ReviewCard";
import { sortReviews } from "./reviewSort";

/** "★ 4,7 · 3 vurderinger" (or "Ingen vurderinger ennå"). */
export function ratingTitle(reviews: readonly ReviewLike[]): string {
  const { score, count } = ratingOf(reviews);
  if (count === 0) return "Ingen vurderinger ennå";
  if (!hasScore(count)) return `Ny · ${reviewCountLabel(count)}`;
  return `★ ${formatRating(score)} · ${reviewCountLabel(count)}`;
}

/** The title as read aloud: "4,7 av 5, 3 vurderinger" (no star symbol). */
export function ratingTitleSpoken(reviews: readonly ReviewLike[]): string {
  const { score, count } = ratingOf(reviews);
  if (count === 0) return "Ingen vurderinger ennå";
  if (!hasScore(count)) return `Ny, ${reviewCountLabel(count)}`;
  return `${formatRating(score)} av 5, ${reviewCountLabel(count)}`;
}

export function ReviewsSection({
  reviews,
  onShowAll,
  onWrite,
}: {
  reviews: readonly ReviewLike[];
  onShowAll: () => void;
  /** «Skriv en anmeldelse» beside the reviews, also when there are none yet
   *  (controls review 2026-12-24, item 51). */
  onWrite?: () => void;
}) {
  const [infoOpen, setInfoOpen] = useState(false);
  const newest = sortReviews(reviews, "newest");
  return (
    <Section
      size="medium"
      title={ratingTitle(reviews)}
      accessibilityLabel={ratingTitleSpoken(reviews)}
    >
      {newest.length > 0 ? (
        <RailScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={292}
          decelerationRate="fast"
          // Plain style: the gap must hold on a cold start.
          contentContainerStyle={{ gap: 0 }}
        >
          {newest.map((r, i) => (
            <View
              key={r.id}
              style={{ width: 292 }}
              className={`pr-4 ${i > 0 ? "border-l border-line pl-4" : ""}`}
            >
              <ReviewCard review={r} onMore={onShowAll} />
            </View>
          ))}
        </RailScrollView>
      ) : null}
      {newest.length > 0 ? (
        <Button
          label="Vis alle vurderinger"
          variant="secondary"
          onPress={onShowAll}
        />
      ) : null}
      {onWrite ? (
        <Button
          label="Skriv en anmeldelse"
          icon="create-outline"
          variant={newest.length > 0 ? "ghost" : "secondary"}
          onPress={onWrite}
        />
      ) : null}
      <Pressable
        accessibilityRole="link"
        onPress={() => setInfoOpen(true)}
        hitSlop={LINK_SLOP}
        className="self-center"
      >
        <Text variant="caption" tone="muted" weight="semibold">
          Slik fungerer vurderinger
        </Text>
      </Pressable>
      <RatingsInfoSheet visible={infoOpen} onClose={() => setInfoOpen(false)} />
    </Section>
  );
}

/** What the rating line shows, in plain words (no policy claims). */
export function RatingsInfoSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Slik fungerer vurderinger"
      // The explanation is the sheet’s muted line (sheets review
      // 2026-12-24: two ink paragraphs).
      description="Snittet øverst er regnet ut fra alle vurderingene på denne siden. Du kan sortere dem etter dato eller antall stjerner, og søke i teksten."
    >
      <Button label="Ok" variant="ink" onPress={onClose} />
    </Sheet>
  );
}
