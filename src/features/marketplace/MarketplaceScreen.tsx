import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { useMemo, useState, type ReactNode } from "react";
import { FlatList, View } from "react-native";

import {
  cardClass,
  Card,
  Chip,
  Divider,
  EmptyState,
  Header,
  Icon,
  IconButton,
  pageBody,
  Pressable as UIPressable,
  Screen,
  ScrollRow,
  SearchBar,
  Text,
} from "@/components/ui";
import {
  LISTING_TYPES,
  listings,
  type MockListing,
  type MockListingType,
} from "@/fixtures";
import {
  isListingDraft,
  listingCover,
  useCreatedVersion,
} from "@/fixtures/created";
import { libThumb } from "@/fixtures/images";

// Marketplace, per the design (PDF p15–p16) and master spec §13: a B2B
// collaboration space where creators, businesses and enterprises offer
// venues, hosting, sponsorships and brand deals. Search + type chips (Alle /
// Venue / Skaper / Sponsing / Co-hosting / Brand), listing cards; a listing
// opens as a page (/marketplace/[id], Phase 12 H4c). BLOCKED_CONTRACT_GAP: no offers,
// contracts or payments exist — nothing is sent, saved or signed.
// Business review 2026-12-25 (B-28–B-31): Mine listings and Analyse are
// header icons, «Gratis» is a chip at the end of the type row (Filtre held
// only that one choice), and a card's type is an eyebrow above its title.
export default function MarketplaceScreen() {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<MockListingType | null>(null);
  // Filtre (PDF p16): only facets the fixtures carry — «Gratis» reads the
  // display terms; no invented price logic.
  const [freeOnly, setFreeOnly] = useState(false);

  const q = query.trim().toLowerCase();
  // A listing published this session joins the list (H-04).
  const created = useCreatedVersion();
  const data = useMemo(
    () =>
      listings.filter(
        (l) =>
          // A draft stays in Mine listings until it is published.
          !isListingDraft(l.id) &&
          (!type || l.type === type) &&
          (!freeOnly || l.terms.toLowerCase().includes("gratis")) &&
          (!q ||
            l.title.toLowerCase().includes(q) ||
            l.owner.toLowerCase().includes(q) ||
            l.tags.some((t) => t.toLowerCase().includes(q))),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- created: a listing was published or edited
    [q, type, freeOnly, created],
  );

  return (
    <Screen edges={["top"]}>
      <Header
        title="Markedsplass"
        size="page"
        trailing={
          <>
            <IconButton
              icon="albums-outline"
              label="Mine annonser"
              onPress={() => router.push("/my-listings" as Href)}
            />
            <IconButton
              icon="stats-chart-outline"
              label="Analyse"
              onPress={() => router.push("/marketplace/analytics" as Href)}
            />
          </>
        }
      />
      <FlatList
        data={data}
        keyExtractor={(l) => l.id}
        contentContainerClassName={pageBody.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View className="gap-3 pb-1">
            <Text variant="body" tone="muted">
              Her finner skapere og bedrifter hverandre.
            </Text>
            <SearchBar
              value={query}
              onChangeText={setQuery}
              placeholder="Søk annonser, samarbeid …"
              accessibilityLabel="Søk i Markedsplass"
            />
            {/* Type lives here only, one at a time (controls review
                2026-12-24, items 66 and 112). «Gratis» is an on/off choice
                of its own after a hairline, outside the type group. */}
            <ScrollRow>
              <View accessibilityRole="radiogroup" className="flex-row gap-2">
                <Chip
                  role="radio"
                  label="Alle"
                  selected={type === null}
                  onPress={() => setType(null)}
                />
                {LISTING_TYPES.map((t) => (
                  <Chip
                    key={t}
                    role="radio"
                    label={t}
                    selected={type === t}
                    onPress={() => setType(t)}
                  />
                ))}
              </View>
              <View className="w-px self-stretch bg-line" />
              <Chip
                role="checkbox"
                label="Gratis"
                selected={freeOnly}
                onPress={() => setFreeOnly((f) => !f)}
              />
            </ScrollRow>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            fill={false}
            icon="search-outline"
            title="Ingen annonser matcher søket"
            actionLabel="Nullstill søk"
            // Everything that narrows the list, Gratis too (item 10: the
            // list could stay empty after «Nullstill søk»).
            onAction={() => {
              setQuery("");
              setType(null);
              setFreeOnly(false);
            }}
          />
        }
        renderItem={({ item }) => (
          <ListingCard
            listing={item}
            onPress={() => router.push(`/marketplace/${item.id}` as Href)}
          />
        )}
      />
    </Screen>
  );
}

/**
 * A listing as a photo card (Marketplace, Mine listings): the 88 px photo
 * sets the height; beside it the type as an eyebrow, the title, the terms
 * and the owner. `footer` adds a row under a hairline inside the same card
 * (Mine listings' Venteliste); `owner={false}` leaves the owner out where
 * every listing is the viewer's own.
 */
export function ListingCard({
  listing,
  onPress,
  owner = true,
  footer,
}: {
  listing: MockListing;
  onPress: () => void;
  owner?: boolean;
  footer?: ReactNode;
}) {
  const cover = listingCover(listing);
  const body = (
    <>
      {/* A listing made here shows its own photo, or a plain tile when it
          has none (controls review 2026-12-24, item 2). */}
      {cover ? (
        <Image
          source={libThumb(cover)}
          contentFit="cover"
          transition={150}
          style={{ height: 88, width: 88, borderRadius: 14 }}
          className="bg-surfaceMuted"
          accessibilityLabel={listing.title}
        />
      ) : (
        <View
          style={{ height: 88, width: 88 }}
          className="items-center justify-center rounded-md bg-surfaceMuted"
        >
          <Icon name="pricetags-outline" size="lg" tone="muted" />
        </View>
      )}
      <View className="flex-1 gap-1">
        <Text variant="micro" tone="muted" numberOfLines={1}>
          {listing.type}
        </Text>
        <Text variant="body" weight="semibold" numberOfLines={2}>
          {listing.title}
        </Text>
        {listing.terms ? (
          <Text variant="label" weight="regular" numberOfLines={1}>
            {listing.terms}
          </Text>
        ) : null}
        {owner ? (
          <Text variant="label" weight="regular" tone="muted" numberOfLines={1}>
            {listing.owner}
          </Text>
        ) : null}
      </View>
    </>
  );
  if (!footer)
    return (
      <UIPressable
        accessibilityRole="button"
        onPress={onPress}
        contentClassName={`${cardClass} flex-row gap-3 p-3`}
        press="card"
      >
        {body}
      </UIPressable>
    );
  return (
    <Card padding="none" className="overflow-hidden">
      <UIPressable
        accessibilityRole="button"
        onPress={onPress}
        feedback="fill"
        press="card"
        // 16 at the sides, the footer row's inset, so photo and row line up.
        contentClassName="flex-row gap-3 px-4 py-3"
      >
        {body}
      </UIPressable>
      <Divider />
      {footer}
    </Card>
  );
}
