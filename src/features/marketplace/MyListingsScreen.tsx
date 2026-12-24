import { router, type Href } from "expo-router";
import { useMemo, useState } from "react";
import { ScrollView, View } from "react-native";

import {
  Badge,
  Card,
  Chip,
  EmptyState,
  IconButton,
  LINK_SLOP,
  Screen,
  ScrollRow,
  Text,
  Pressable,
} from "@/components/ui";
import { RouteHeader } from "@/components/RouteHeader";
import { listingById } from "@/fixtures";
import { myListingEntries, useCreatedVersion } from "@/fixtures/created";

// Mine listings, per the design (PDF p16); Ny / Rediger listing are form
// pages (/my-listings/new, /my-listings/[id]/edit, Phase 12 H4c).
// Tabs Aktive / Utkast / Avsluttede over the user's example listings, a
// pencil per row to edit, a "Venteliste (n)" link on a full listing (PDF p18)
// and a "+" for a new listing. BLOCKED_CONTRACT_GAP:
// no listing entity, publishing or pricing contract — nothing is published or
// saved, and no view/request counts are shown (no invented social proof).
const TABS = ["Aktive", "Utkast", "Avsluttede"] as const;
const EMPTY_TITLE: Record<(typeof TABS)[number], string> = {
  Aktive: "Ingen aktive listings",
  Utkast: "Ingen utkast",
  Avsluttede: "Ingen avsluttede listings",
};
// The same list Marketplace-analyse counts (fixtures `myListingStates`),
// read again when a listing is published or edited (H-04): newest first.
function mine() {
  return myListingEntries()
    .flatMap(([id, state]) => {
      const l = listingById(id);
      return l ? [{ ...l, state }] : [];
    })
    .sort(
      (a, b) =>
        Number(b.id.startsWith("l-new-")) - Number(a.id.startsWith("l-new-")),
    );
}

export default function MyListingsScreen() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Aktive");
  const version = useCreatedVersion();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- version marks a change in the fixture lists
  const MINE = useMemo(() => mine(), [version]);
  const rows = MINE.filter((l) => l.state === tab);
  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Mine listings" />
      <ScrollView contentContainerClassName="grow gap-3 px-gutter pb-28 pt-4">
        <ScrollRow radio>
          {TABS.map((t) => (
            <Chip
              key={t}
              role="radio"
              label={`${t} (${MINE.filter((l) => l.state === t).length})`}
              selected={tab === t}
              onPress={() => setTab(t)}
            />
          ))}
        </ScrollRow>
        {rows.length === 0 ? (
          // A button where the text pointed at the unlabelled + (controls
          // review 2026-12-24, item 25); Utkast fills from «Lagre utkast».
          <EmptyState
            fill={false}
            icon="pricetags-outline"
            title={EMPTY_TITLE[tab]}
            message={
              tab === "Utkast"
                ? "Lagre en listing som utkast, så finner du den her."
                : tab === "Avsluttede"
                  ? "Listings du har avsluttet, vises her."
                  : "Del det du tilbyr med andre skapere og bedrifter."
            }
            actionLabel="Ny listing"
            onAction={() => router.push("/my-listings/new" as Href)}
          />
        ) : null}
        {rows.map((l) => (
          <Card key={l.id} className="flex-row items-center gap-3">
            <View className="flex-1 gap-1">
              <Text variant="body" weight="semibold">
                {l.title}
              </Text>
              <Badge kind="status" label={l.type} />
              {l.waitlist && l.waitlist.length > 0 ? (
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={`Venteliste for ${l.title}, ${l.waitlist.length} venter`}
                  onPress={() =>
                    router.push(`/my-listings/${l.id}/waitlist` as Href)
                  }
                  hitSlop={LINK_SLOP}
                  className="self-start"
                >
                  <Text
                    variant="caption"
                    weight="semibold"
                    className="underline"
                  >
                    Venteliste ({l.waitlist.length})
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Rediger ${l.title}`}
              onPress={() => router.push(`/my-listings/${l.id}/edit` as Href)}
              hitSlop={LINK_SLOP}
            >
              <Text variant="label" className="underline">
                Rediger
              </Text>
            </Pressable>
          </Card>
        ))}
      </ScrollView>
      <IconButton
        icon="add"
        label="Ny listing"
        variant="ember"
        size="xl"
        onPress={() => router.push("/my-listings/new" as Href)}
        className="absolute bottom-6 right-4"
      />
    </Screen>
  );
}
