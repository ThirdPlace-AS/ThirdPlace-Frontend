// All reviews of an experience or a place (Phase 12 H4a), a page as in the
// founder's reference video: back + search in the header, the big "★ 4,7",
// the count with a sort pill ("Nyeste ▾" → sort sheet; a pick applies and
// closes it, founder 2026-12-25, controls review #118), an optional search field and every review in full. Count and
// score come from the list (founder decision 2026-11-06: MOCK reviews).
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, View } from "react-native";

import { ReviewCard, type ReviewLike } from "@/components/reviews/ReviewCard";
import {
  matchesReview,
  REVIEW_SORT_LABEL,
  sortReviews,
  type ReviewSort,
} from "@/components/reviews/reviewSort";
import {
  Divider,
  EmptyState,
  Header,
  Icon,
  LINK_SLOP,
  IconButton,
  ListRow,
  Pressable,
  Screen,
  SearchBar,
  Sheet,
  Text,
  Button,
} from "@/components/ui";
import { useStepBack } from "@/lib/useStepBack";
import {
  experienceById,
  placeById,
  ratingOf,
  reviewsForExperience,
  reviewsForPlace,
} from "@/fixtures";
import { formatRating, reviewCountLabel } from "@/lib/format";
import { goBackOr } from "@/lib/navigation";

export function AllReviewsScreen({ kind }: { kind: "experience" | "place" }) {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const reviews = useMemo<ReviewLike[]>(
    () =>
      kind === "experience" ? reviewsForExperience(id) : reviewsForPlace(id),
    [kind, id],
  );
  const name =
    kind === "experience" ? experienceById(id)?.title : placeById(id)?.name;
  const [sort, setSort] = useState<ReviewSort>("newest");
  const [sortOpen, setSortOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  // System back closes an open search first (and its query), as the ✕ does
  // (0582); the next back leaves the page.
  useStepBack(searching, () => {
    setSearching(false);
    setQuery("");
  });
  const { score, count } = ratingOf(reviews);
  const list = useMemo(
    () => sortReviews(reviews, sort).filter((r) => matchesReview(r, query)),
    [reviews, sort, query],
  );

  // An id with nothing behind it (review 2026-12-19, Detail #10).
  if (!name) {
    return (
      <Screen edges={["top", "bottom"]}>
        <Header title="Vurderinger" />
        <EmptyState
          icon="star-outline"
          title={
            kind === "experience" ? "Fant ikke opplevelsen" : "Fant ikke stedet"
          }
          actionLabel="Til kartet"
          onAction={() => goBackOr("/map")}
        />
      </Screen>
    );
  }

  return (
    <Screen edges={["top", "bottom"]}>
      <Header
        title={name}
        border={false}
        trailing={
          <IconButton
            icon={searching ? "close" : "search"}
            label={searching ? "Lukk søk" : "Søk i vurderinger"}
            onPress={() => {
              setSearching((s) => !s);
              setQuery("");
            }}
          />
        }
      />
      {searching ? (
        <View className="px-gutter pb-3">
          <SearchBar
            placeholder="Søk i vurderinger"
            value={query}
            onChangeText={setQuery}
            autoFocus
          />
        </View>
      ) : null}
      <FlatList
        data={list}
        keyExtractor={(r) => r.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerClassName="px-gutter pb-12"
        ListHeaderComponent={
          <View className="gap-1 pb-4 pt-4">
            {count > 0 ? (
              // The star is an Icon, not a text glyph (design audit
              // 2026-12-25), as on the place and experience pages.
              <View
                accessible
                accessibilityRole="header"
                accessibilityLabel={`${formatRating(score)} av 5`}
                className="flex-row items-center gap-2"
              >
                <Icon name="star" size="xl" tone="ink" followText />
                <Text variant="display">{formatRating(score)}</Text>
              </View>
            ) : (
              <Text variant="body" tone="muted">
                Ingen vurderinger ennå
              </Text>
            )}
            {/* «Ingen vurderinger ennå» once: no «0 vurderinger» under it. */}
            {count > 0 ? (
              <View className="flex-row items-center justify-between">
                <Text variant="body" tone="muted">
                  {reviewCountLabel(count)}
                </Text>
                {count > 1 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Sorter: ${REVIEW_SORT_LABEL[sort]}`}
                    onPress={() => setSortOpen(true)}
                    // 44 pt to the touch (baseline 2026-12-20: 35).
                    hitSlop={LINK_SLOP}
                    contentClassName="flex-row items-center gap-1 rounded-full border border-line px-3 py-2"
                  >
                    <Text variant="caption" weight="semibold">
                      {REVIEW_SORT_LABEL[sort]}
                    </Text>
                    <Icon name="chevron-down" size="sm" tone="ink" />
                  </Pressable>
                ) : null}
              </View>
            ) : null}
            {/* Writing one is here too, also before the first review
                (controls review 2026-12-24, item 51); a guest's tap lands
                on the page's sign-in lock. */}
            <View className="pt-3">
              <Button
                label="Skriv en anmeldelse"
                icon="create-outline"
                variant="secondary"
                onPress={() => router.push(`/review/${kind}/${id}` as Href)}
              />
            </View>
          </View>
        }
        ItemSeparatorComponent={ReviewSeparator}
        renderItem={({ item }) => <ReviewCard review={item} variant="list" />}
        ListEmptyComponent={
          query ? (
            <EmptyState
              icon="search-outline"
              title={`Ingen treff på «${query.trim()}»`}
              message="Prøv et annet ord."
              fill={false}
            />
          ) : undefined
        }
      />
      <SortSheet
        visible={sortOpen}
        value={sort}
        onClose={() => setSortOpen(false)}
        onPick={(next) => {
          setSort(next);
          setSortOpen(false);
        }}
      />
    </Screen>
  );
}

function ReviewSeparator() {
  return (
    <View className="my-6">
      <Divider />
    </View>
  );
}

function SortSheet({
  visible,
  value,
  onClose,
  onPick,
}: {
  visible: boolean;
  value: ReviewSort;
  onClose: () => void;
  onPick: (s: ReviewSort) => void;
}) {
  // A pick applies at once and closes the sheet (no Lagre step).
  return (
    <Sheet visible={visible} onClose={onClose} title="Sorter etter">
      <View accessibilityRole="radiogroup">
        {(Object.keys(REVIEW_SORT_LABEL) as ReviewSort[]).map((s) => (
          <ListRow
            key={s}
            variant="sheet"
            title={REVIEW_SORT_LABEL[s]}
            selected={s === value}
            onPress={() => onPick(s)}
          />
        ))}
      </View>
    </Sheet>
  );
}
