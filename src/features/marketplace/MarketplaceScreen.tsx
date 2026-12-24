import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, View } from "react-native";

import {
  Badge,
  EmptyState,
  Icon,
  pageBody,
  Pressable as UIPressable,
  Screen,
  ScrollRow,
  SearchBar,
  Text,
  Button,
  Chip,
  Sheet,
  SheetActions,
} from "@/components/ui";
import { RouteHeader } from "@/components/RouteHeader";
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
export default function MarketplaceScreen() {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<MockListingType | null>(null);
  // Filtre (PDF p16): only facets the fixtures carry — 'Kun gratis' reads
  // the display terms; no invented price logic.
  const [freeOnly, setFreeOnly] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);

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
      <RouteHeader title="Marketplace" />
      <FlatList
        data={data}
        keyExtractor={(l) => l.id}
        contentContainerClassName={pageBody.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View className="gap-3 pb-1">
            <Text variant="caption" tone="muted">
              Her finner skapere og bedrifter hverandre.
            </Text>

            <UIPressable
              hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
              accessibilityRole="button"
              onPress={() => router.push("/my-listings" as Href)}
              className="self-start"
              contentClassName="flex-row items-center gap-2"
            >
              <Icon name="albums-outline" size="sm" tone="ember" />
              <Text variant="label" tone="ember">
                Mine listings
              </Text>
            </UIPressable>
            <View className="flex-row gap-4">
              <UIPressable
                accessibilityRole="button"
                hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
                onPress={() => setFilterOpen(true)}
                contentClassName="flex-row items-center gap-2"
              >
                <Icon name="options-outline" size="sm" tone="ink" />
                <Text variant="label">Filtre{freeOnly ? " (1)" : ""}</Text>
              </UIPressable>
              <UIPressable
                accessibilityRole="button"
                hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
                onPress={() => router.push("/marketplace/analytics" as Href)}
                contentClassName="flex-row items-center gap-2"
              >
                <Icon name="stats-chart-outline" size="sm" tone="ink" />
                <Text variant="label">Analyse</Text>
              </UIPressable>
            </View>
            <SearchBar
              value={query}
              onChangeText={setQuery}
              placeholder="Søk listings, samarbeid …"
              accessibilityLabel="Søk i Marketplace"
            />
            {/* Type lives here only, one at a time (controls review
                2026-12-24, items 66 and 112: it was also in Filtre, as buttons). */}
            <ScrollRow radio>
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
            </ScrollRow>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            fill={false}
            icon="search-outline"
            title="Ingen listings matcher søket"
            actionLabel="Nullstill søk"
            // Everything that narrows the list, Kun gratis too (item 10: the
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

      <Sheet
        visible={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="Filtre"
      >
        {/* Section title, then the button 16 below through the sheet's own
            gap (sheets review 2026-12-24). */}
        <View className="gap-3">
          <Text variant="title">Vilkår</Text>
          <View className="flex-row flex-wrap gap-2">
            <Chip
              role="checkbox"
              label="Kun gratis / eksponering"
              selected={freeOnly}
              onPress={() => setFreeOnly((f) => !f)}
            />
          </View>
        </View>
        <SheetActions>
          <Button
            label={`Vis ${data.length} ${data.length === 1 ? "resultat" : "resultater"}`}
            variant="ink"
            onPress={() => setFilterOpen(false)}
          />
        </SheetActions>
      </Sheet>
    </Screen>
  );
}

function ListingCard({
  listing,
  onPress,
}: {
  listing: MockListing;
  onPress: () => void;
}) {
  const cover = listingCover(listing);
  return (
    <UIPressable
      accessibilityRole="button"
      onPress={onPress}
      contentClassName="flex-row gap-3 rounded-md border border-line bg-surface p-3"
      press="card"
    >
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
        <Text variant="body" weight="semibold" numberOfLines={1}>
          {listing.title}
        </Text>
        <Badge kind="status" label={listing.type} />
        {listing.terms ? <Text variant="label">{listing.terms}</Text> : null}
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {listing.owner}
        </Text>
      </View>
    </UIPressable>
  );
}
