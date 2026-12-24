// "Vurderinger" section of an experience or place page (Phase 12 H4a), laid
// out like the founder's reference video: "★ 4,7 · 3 vurderinger" as the
// section title, a horizontal rail of review cards with hairline dividers, a
// grey "Vis alle vurderinger" button and the underlined "Slik fungerer
// vurderinger" link. Count and score are derived from the list shown.
import { useState } from "react";
import { View } from "react-native";
// Rails in the map page sheet scroll with Gesture Handler: its pan gesture
// took the horizontal drag from the core ScrollView on Android (phone
// 2026-11-26).
import { ScrollView as RailScrollView } from "react-native-gesture-handler";

import { Button, LINK_SLOP, Pressable, Sheet, Text } from "@/components/ui";
import { ratingOf } from "@/fixtures";
import { formatRating, reviewCountLabel } from "@/lib/format";

import { ReviewCard, type ReviewLike } from "./ReviewCard";
import { sortReviews } from "./reviewSort";

/** "★ 4,7 · 3 vurderinger" (or "Ingen vurderinger ennå"). */
export function ratingTitle(reviews: readonly ReviewLike[]): string {
  const { score, count } = ratingOf(reviews);
  if (count === 0) return "Ingen vurderinger ennå";
  return `★ ${formatRating(score)} · ${reviewCountLabel(count)}`;
}

/** The title as read aloud: "4,7 av 5, 3 vurderinger" (no star symbol). */
export function ratingTitleSpoken(reviews: readonly ReviewLike[]): string {
  const { score, count } = ratingOf(reviews);
  if (count === 0) return "Ingen vurderinger ennå";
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
    <View className="gap-4">
      <Text
        variant="h1"
        accessibilityRole="header"
        accessibilityLabel={ratingTitleSpoken(reviews)}
      >
        {ratingTitle(reviews)}
      </Text>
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
        <Text variant="caption" tone="muted" className="underline">
          Slik fungerer vurderinger
        </Text>
      </Pressable>
      <RatingsInfoSheet visible={infoOpen} onClose={() => setInfoOpen(false)} />
    </View>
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
    >
      <View className="gap-3">
        <Text variant="body">
          Snittet øverst er regnet ut fra alle vurderingene på denne siden.
        </Text>
        <Text variant="body">
          Du kan sortere dem etter dato eller antall stjerner, og søke i
          teksten.
        </Text>
        <Button label="Ok" variant="ink" onPress={onClose} />
      </View>
    </Sheet>
  );
}
