// One guest review (Phase 12 H4a), as in the founder's reference video:
// avatar, name, area, stars · age, then the text. "rail" clamps the text for
// the horizontal Vurderinger rail, with «Vis mer» when it was cut (controls
// review 2026-12-24, item 55); "list" shows it all (all-reviews page).
import { useState } from "react";
import { View } from "react-native";

import { Avatar, Icon, LINK_SLOP, Pressable, Text } from "@/components/ui";

/** Lines a rail card shows before «Vis mer». */
export const RAIL_LINES = 4;

export type ReviewLike = {
  id: string;
  author: string;
  area?: string;
  rating: number;
  when: string;
  text: string;
};

export function Stars({
  rating,
  decorative = false,
}: {
  rating: number;
  /** Inside a row that already says the rating (a review card). */
  decorative?: boolean;
}) {
  return (
    <View
      className="flex-row"
      accessible={!decorative}
      accessibilityLabel={decorative ? undefined : `${rating} av 5 stjerner`}
      importantForAccessibility={decorative ? "no-hide-descendants" : "auto"}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon
          key={n}
          name={n <= Math.round(rating) ? "star" : "star-outline"}
          size="sm"
          tone="ink"
        />
      ))}
    </View>
  );
}

export function ReviewCard({
  review,
  variant = "rail",
  onMore,
}: {
  review: ReviewLike;
  variant?: "rail" | "list";
  /** «Vis mer» under a rail card whose text was cut: opens all reviews. */
  onMore?: () => void;
}) {
  // Whether the rail cut the text: an unclamped copy, hidden, counts its
  // lines (onTextLayout on the clamped text reports the cut lines only on
  // iOS).
  const [cut, setCut] = useState(false);
  const clamps = variant === "rail";
  // One stop for TalkBack and VoiceOver: name, area, stars, age and text in
  // one label (phone TalkBack walk 2026-11-29 read five stops and the dot).
  const spoken = [
    review.author,
    review.area,
    `${review.rating} av 5 stjerner`,
    review.when,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <View className="gap-2">
      <View
        className="gap-2"
        accessible
        accessibilityLabel={`${spoken}. ${review.text}`}
      >
        <View className="flex-row items-center gap-3">
          <Avatar name={review.author} size="md" decorative />
          <View className="flex-1">
            <Text variant="label" numberOfLines={1}>
              {review.author}
            </Text>
            {review.area ? (
              <Text
                variant="label"
                weight="regular"
                tone="muted"
                numberOfLines={1}
              >
                {review.area}
              </Text>
            ) : null}
          </View>
        </View>
        <View className="flex-row items-center gap-2">
          <Stars rating={review.rating} decorative />
          <Text variant="caption" tone="muted">
            · {review.when}
          </Text>
        </View>
        <View>
          <Text
            variant="label"
            weight="regular"
            numberOfLines={clamps ? RAIL_LINES : undefined}
          >
            {review.text}
          </Text>
          {clamps && onMore ? (
            <Text
              variant="label"
              weight="regular"
              className="absolute inset-x-0 top-0 opacity-0"
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              onTextLayout={(e) => {
                const more = e.nativeEvent.lines.length > RAIL_LINES;
                if (more !== cut) setCut(more);
              }}
            >
              {review.text}
            </Text>
          ) : null}
        </View>
      </View>
      {clamps && onMore && cut ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`Vis mer av vurderingen fra ${review.author}`}
          onPress={onMore}
          hitSlop={LINK_SLOP}
          className="self-start"
        >
          <Text variant="label">Vis mer</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
