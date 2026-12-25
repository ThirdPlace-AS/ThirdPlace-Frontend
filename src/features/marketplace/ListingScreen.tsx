// A Marketplace listing (PDF p15–p16), a page since Phase 12 H4c (content
// you read): gallery, type, description, terms, tags, owner, and the
// actions "Send forespørsel" / "Lagre" pinned at the bottom. Guests get the
// sign-in prompt. BLOCKED_CONTRACT_GAP: no offers, contracts or payments;
// Lagre toggles locally. Your own listing (Mine listings) shows "Rediger
// listing" instead: no request to yourself, no saving your own (review
// 2026-11-18 #18).
// Business review 2026-12-25 (B-32–B-34): read like Airbnb's listing page,
// the gallery, then the type as an eyebrow over the title in the body, the
// tags as one quiet line, then the owner as a row with their photo that
// opens their profile or place page.
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { Gallery } from "@/components/map/Gallery";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { SignInPrompt } from "@/components/SignInPrompt";
import {
  Avatar,
  BACK_ICON,
  Button,
  Card,
  EmptyState,
  IconButton,
  ListRow,
  Page,
  pageBody,
  Screen,
  StickyFooter,
  Text,
} from "@/components/ui";
import { listingById, people, places, type MockListing } from "@/fixtures";
import { listingPhotos, myListingEntries } from "@/fixtures/created";
import { coverForPlace, libImage, libThumb } from "@/fixtures/images";
import { routeFor } from "@/lib/entityRoutes";
import { goBackOr } from "@/lib/navigation";

const toMarketplace = () => goBackOr("/marketplace" as Href);

/** Who owns a listing, as far as the fixtures name them: a person opens
 *  their profile, a place its page (each with its photo); an owner with no
 *  page of their own (an enterprise named only here, a listing made this
 *  session) shows their initials and opens nothing. */
function ownerOf(listing: MockListing) {
  const person = people.find((p) => p.name === listing.owner);
  if (person)
    return {
      source: libThumb(person.avatar),
      href: `/people/${person.id}` as Href,
    };
  const place = places.find((p) => p.name === listing.owner);
  if (place)
    return {
      source: libThumb(coverForPlace(place)),
      href: routeFor({ kind: "place", id: place.id }),
    };
  return { source: undefined, href: null };
}

export default function ListingScreen() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const listing = listingById(id);
  const { isGuest } = useGuestMode();
  const [saved, setSaved] = useState(false);
  const [signIn, setSignIn] = useState(false);
  if (!listing) {
    return (
      <Page title="Marketplace">
        <EmptyState
          fill={false}
          icon="pricetags-outline"
          title="Fant ikke listingen"
          actionLabel="Til Marketplace"
          onAction={toMarketplace}
        />
      </Page>
    );
  }
  // A listing published this session has no price row or details (H-04).
  const rows = [
    ...(listing.terms ? [{ label: "Pris", value: listing.terms }] : []),
    ...listing.details,
  ];
  const own = !isGuest && myListingEntries().some(([id]) => id === listing.id);
  const photos = listingPhotos(listing).map(libImage);
  const owner = ownerOf(listing);
  const ownerHref = owner.href;
  return (
    <Screen edges={["top"]}>
      {/* Back only: the title is the page's own heading below the photos. */}
      <View className="min-h-12 flex-row items-center px-gutter">
        <IconButton icon={BACK_ICON} label="Tilbake" onPress={toMarketplace} />
      </View>
      <ScrollView
        className="flex-1"
        contentContainerClassName={pageBody.blocks}
      >
        {/* Its own photos; a listing made without any shows none
            (controls review 2026-12-24, item 2). */}
        {photos.length > 0 ? (
          <Gallery photos={photos} height={200} label={listing.title} />
        ) : null}
        <View className="gap-1">
          <Text variant="micro" tone="muted">
            {listing.type}
          </Text>
          <Text variant="h1" accessibilityRole="header">
            {listing.title}
          </Text>
          {listing.tags.length > 0 ? (
            <Text variant="caption" tone="muted">
              {listing.tags.join(" · ")}
            </Text>
          ) : null}
        </View>
        <Card padding="none" className="overflow-hidden">
          <ListRow
            leading={
              <Avatar
                name={listing.owner}
                source={owner.source}
                size="md"
                decorative
              />
            }
            title={listing.owner}
            subtitle={listing.ownerMeta || undefined}
            onPress={ownerHref ? () => router.push(ownerHref) : undefined}
          />
        </Card>
        {listing.description ? (
          <Text variant="body">{listing.description}</Text>
        ) : null}
        {rows.length > 0 ? (
          <Card className="overflow-hidden" padding="none">
            {/* Hairlines between rows only: a line under the last one sat on
                the card's own border. */}
            {rows.map((d, i) => (
              <View
                key={d.label}
                className={`flex-row justify-between gap-3 px-4 py-3 ${
                  i > 0 ? "border-t border-line" : ""
                }`}
              >
                <Text variant="caption" tone="muted">
                  {d.label}
                </Text>
                <Text
                  variant="label"
                  weight="medium"
                  className="shrink text-right"
                >
                  {d.value}
                </Text>
              </View>
            ))}
          </Card>
        ) : null}
      </ScrollView>
      <StickyFooter safeBottom>
        {own ? (
          <Button
            label="Rediger listing"
            variant="ink"
            onPress={() =>
              router.push(`/my-listings/${listing.id}/edit` as Href)
            }
          />
        ) : (
          <View className="flex-row gap-2">
            <View className="flex-1">
              <Button
                label="Send forespørsel"
                variant="ink"
                onPress={() =>
                  isGuest
                    ? setSignIn(true)
                    : router.push({
                        pathname: "/collab/new",
                        params: { listing: listing.id },
                      })
                }
              />
            </View>
            <View className="w-28">
              <Button
                label={saved ? "Lagret" : "Lagre"}
                icon={saved ? "bookmark" : "bookmark-outline"}
                variant="secondary"
                onPress={() =>
                  isGuest ? setSignIn(true) : setSaved((v) => !v)
                }
              />
            </View>
          </View>
        )}
      </StickyFooter>
      <SignInPrompt
        visible={signIn}
        onClose={() => setSignIn(false)}
        action="sende forespørsler i Marketplace"
      />
    </Screen>
  );
}
