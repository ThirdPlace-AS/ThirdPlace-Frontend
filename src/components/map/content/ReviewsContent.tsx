// A place's reviews in the map sheet's stack: the score once, then the
// reviews in the shared ReviewCard (as on the all-reviews page), and
// «Skriv anmeldelse». With none yet, one line says so (no «0 vurderinger»).
import { router, type Href } from "expo-router";
import { Fragment } from "react";
import { View } from "react-native";

import { ReviewCard } from "@/components/reviews/ReviewCard";
import { Button, Icon, Text } from "@/components/ui";
import { placeById, ratingOf, reviewsForPlace } from "@/fixtures";
import { formatRating, reviewCountLabel } from "@/lib/format";

export function ReviewsContent({ id }: { id: string }) {
  const place = placeById(id);
  const list = place ? reviewsForPlace(place.id) : [];
  const rating = ratingOf(list);

  return (
    <View className="gap-6">
      {place && list.length > 0 ? (
        <View
          className="flex-row items-center gap-1"
          accessible
          accessibilityLabel={`${formatRating(rating.score)} av 5, ${reviewCountLabel(rating.count)}, ${place.name}`}
        >
          <Icon name="star" size="sm" tone="ink" />
          <Text variant="title">{formatRating(rating.score)}</Text>
          <Text
            variant="body"
            tone="muted"
            className="flex-1"
            numberOfLines={1}
          >
            · {reviewCountLabel(rating.count)} · {place.name}
          </Text>
        </View>
      ) : null}

      {list.length === 0 ? (
        <Text variant="body" tone="muted">
          Ingen anmeldelser ennå.
        </Text>
      ) : (
        <View>
          {list.map((item, i) => (
            <Fragment key={item.id}>
              {i > 0 ? <View className="my-6 h-px bg-line" /> : null}
              <ReviewCard review={item} variant="list" />
            </Fragment>
          ))}
        </View>
      )}

      <Button
        label="Skriv anmeldelse"
        variant="ember"
        onPress={() => router.push(`/review/place/${id}` as Href)}
      />
    </View>
  );
}
