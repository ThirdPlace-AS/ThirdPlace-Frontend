// Venteliste for a listing you own (PDF p18): who waits for a spot, in the
// order they joined, with the listing's capacity on top and "Tilby" per row
// (opens Nytt samarbeid with that partner filled in). The count shown is the
// list length. Left out: the PDF's "Auto-godta" tag, an acceptance rule that
// is not specified. BLOCKED_CONTRACT_GAP: no listing, waitlist or offer
// backend; the list is MOCK and nothing is sent until the offer page's own
// confirm.
import { router, useLocalSearchParams, type Href } from "expo-router";
import { View } from "react-native";

import { Avatar, Button, Card, EmptyState, Page, Text } from "@/components/ui";
import { listingById } from "@/fixtures";
import { libImage } from "@/fixtures/images";
import { goBackOr } from "@/lib/navigation";

export default function ListingWaitlistScreen() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const listing = listingById(id);
  const waitlist = listing?.waitlist ?? [];

  if (!listing) {
    return (
      <Page title="Venteliste">
        <EmptyState
          icon="pricetags-outline"
          title="Fant ikke listingen"
          actionLabel="Til Mine listings"
          onAction={() => goBackOr("/my-listings" as Href)}
        />
      </Page>
    );
  }

  const { capacity, taken } = listing;
  const full =
    capacity !== undefined && taken !== undefined && taken >= capacity;

  return (
    <Page title="Venteliste">
      <Text variant="caption" tone="muted">
        {listing.title} · {waitlist.length} på venteliste
      </Text>

      {capacity !== undefined && taken !== undefined ? (
        <Card className="gap-2">
          <View className="flex-row items-center justify-between">
            <Text variant="label">Kapasitet</Text>
            <Text variant="label" tone={full ? "warning" : "ink"}>
              {full
                ? `Fullt (${taken} av ${capacity} samarbeid)`
                : `${taken} av ${capacity} samarbeid`}
            </Text>
          </View>
          <View className="h-2 overflow-hidden rounded-full bg-surfaceMuted">
            <View
              className={`h-2 rounded-full ${full ? "bg-warning" : "bg-ink"}`}
              style={{
                width: `${Math.min(100, Math.round((taken / Math.max(1, capacity)) * 100))}%`,
              }}
            />
          </View>
        </Card>
      ) : null}

      {waitlist.length === 0 ? (
        <EmptyState
          icon="hourglass-outline"
          title="Ingen på ventelisten"
          message="Når listingen er full, kan andre melde seg på her."
        />
      ) : (
        waitlist.map((w, i) => (
          <Card
            key={w.name}
            className="flex-row items-center gap-3"
            padding="compact"
          >
            {/* The place in line as quiet text: an ink square on every row
                outweighed «Tilby», the row's one action. */}
            <Text variant="label" tone="muted" className="w-8 text-center">
              #{i + 1}
            </Text>
            <Avatar
              name={w.name}
              source={libImage(w.avatar)}
              size="md"
              decorative
            />
            <View className="flex-1">
              <Text variant="label" numberOfLines={1}>
                {w.name}
              </Text>
              <Text variant="caption" tone="muted" numberOfLines={1}>
                {w.role} · {w.joined}
              </Text>
            </View>
            <Button
              label="Tilby"
              size="sm"
              variant="secondary"
              fullWidth={false}
              accessibilityLabel={`Tilby samarbeid til ${w.name}`}
              onPress={() =>
                router.push(
                  `/collab/new?listing=${listing.id}&partner=${encodeURIComponent(w.name)}` as Href,
                )
              }
            />
          </Card>
        ))
      )}
    </Page>
  );
}
