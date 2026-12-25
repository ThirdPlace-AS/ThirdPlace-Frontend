// Venteliste for a listing you own (PDF p18): who waits for a spot, in the
// order they joined, with the listing's capacity on top and "Tilby" per row
// (opens Nytt samarbeid with that partner filled in). The count shown is the
// list length. Left out: the PDF's "Auto-godta" tag, an acceptance rule that
// is not specified. BLOCKED_CONTRACT_GAP: no listing, waitlist or offer
// backend; the list is MOCK and nothing is sent until the offer page's own
// confirm. Business review 2026-12-25 (B-39): the people wait in one grouped
// list with hairlines. Opened from Mine listings, so the title sits in the
// bar (design audit 2026-12-25: hubs are reached from a tab or Profil).
import { router, useLocalSearchParams, type Href } from "expo-router";
import { Fragment } from "react";
import { View } from "react-native";

import {
  Avatar,
  Button,
  Card,
  Divider,
  EmptyState,
  ListRow,
  Page,
  ProgressBar,
  Text,
} from "@/components/ui";
import { listingById } from "@/fixtures";
import { libImage } from "@/fixtures/images";
import { goBackOr } from "@/lib/navigation";

// Rank (32) + gap (12) + avatar (40) + gap (12) past the row's 16 inset: the
// hairlines start under the names.
const ROW_INSET = 16 + 32 + 12 + 40 + 12;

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
      <Text variant="body" tone="muted">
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
          {/* The one bar primitive as a meter; the figures are in the
              line above, so a screen reader hears them once. */}
          <ProgressBar
            fill={Math.min(1, taken / Math.max(1, capacity))}
            tone={full ? "warning" : "ink"}
            size="md"
            inset={0}
            decorative
          />
        </Card>
      ) : null}

      {waitlist.length === 0 ? (
        <EmptyState
          icon="hourglass-outline"
          title="Ingen på ventelisten"
          message="Når listingen er full, kan andre melde seg på her."
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          {waitlist.map((w, i) => (
            <Fragment key={w.name}>
              {i > 0 ? <Divider inset={ROW_INSET} /> : null}
              <ListRow
                leading={
                  <View className="flex-row items-center gap-3">
                    {/* The place in line as quiet text: an ink square on
                        every row outweighed «Tilby», the row's one action. */}
                    <Text
                      variant="label"
                      tone="muted"
                      className="w-8 text-center"
                    >
                      #{i + 1}
                    </Text>
                    <Avatar
                      name={w.name}
                      source={libImage(w.avatar)}
                      size="md"
                      decorative
                    />
                  </View>
                }
                title={w.name}
                subtitle={`${w.role} · ${w.joined}`}
                trailing={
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
                }
              />
            </Fragment>
          ))}
        </Card>
      )}
    </Page>
  );
}
