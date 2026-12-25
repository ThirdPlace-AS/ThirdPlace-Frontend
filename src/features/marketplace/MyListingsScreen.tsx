import { router, type Href } from "expo-router";
import { useMemo, useState } from "react";
import { ScrollView } from "react-native";

import {
  EmptyState,
  Header,
  IconButton,
  ListRow,
  pageBody,
  Screen,
  Segmented,
} from "@/components/ui";
import { listingById } from "@/fixtures";
import { myListingEntries, useCreatedVersion } from "@/fixtures/created";

import { ListingCard } from "./MarketplaceScreen";

// Mine listings, per the design (PDF p16); Ny / Rediger listing are form
// pages (/my-listings/new, /my-listings/[id]/edit, Phase 12 H4c).
// Tabs Aktive / Utkast / Avsluttede over the user's example listings, each a
// photo card that opens the listing (its owner view pins «Rediger listing»),
// a Venteliste row on a listing with a waitlist (PDF p18) and a "+" in the
// header for a new listing (business review 2026-12-25, B-36–B-38, X-02).
// BLOCKED_CONTRACT_GAP: no listing entity, publishing or pricing contract —
// nothing is published or saved, and no view/request counts are shown (no
// invented social proof).
const TABS = ["Aktive", "Utkast", "Avsluttede"] as const;
const EMPTY_TITLE: Record<(typeof TABS)[number], string> = {
  Aktive: "Ingen aktive annonser",
  Utkast: "Ingen utkast",
  Avsluttede: "Ingen avsluttede annonser",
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

const newListing = () => router.push("/my-listings/new" as Href);

export default function MyListingsScreen() {
  const [tab, setTab] = useState(0);
  const version = useCreatedVersion();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- version marks a change in the fixture lists
  const MINE = useMemo(() => mine(), [version]);
  const current = TABS[tab]!;
  const rows = MINE.filter((l) => l.state === current);
  // A count only where there is something to count (B-37: «Utkast (0)»).
  const options = TABS.map((t) => {
    const n = MINE.filter((l) => l.state === t).length;
    return n > 0 ? `${t} (${n})` : t;
  });
  return (
    <Screen edges={["top"]}>
      {/* Opened from Marketplace or Arbeidsflate (hubs): the bar title. */}
      <Header
        title="Mine annonser"
        trailing={
          <IconButton icon="add" label="Ny annonse" onPress={newListing} />
        }
      />
      <ScrollView contentContainerClassName={pageBody.list}>
        <Segmented
          options={options}
          index={tab}
          onChange={setTab}
          label="Status"
        />
        {rows.length === 0 ? (
          // A button where the text pointed at the unlabelled + (controls
          // review 2026-12-24, item 25); Utkast fills from «Lagre utkast».
          <EmptyState
            fill={false}
            icon="pricetags-outline"
            title={EMPTY_TITLE[current]}
            message={
              current === "Utkast"
                ? "Lagre en annonse som utkast, så finner du den her."
                : current === "Avsluttede"
                  ? "Annonser du har avsluttet, vises her."
                  : "Del det du tilbyr med andre skapere og bedrifter."
            }
            actionLabel="Ny annonse"
            onAction={newListing}
          />
        ) : null}
        {rows.map((l) => (
          <ListingCard
            key={l.id}
            listing={l}
            owner={false}
            onPress={() => router.push(`/marketplace/${l.id}` as Href)}
            footer={
              l.waitlist && l.waitlist.length > 0 ? (
                <ListRow
                  icon="hourglass-outline"
                  title="Venteliste"
                  value={`${l.waitlist.length} venter`}
                  accessibilityLabel={`Venteliste for ${l.title}, ${l.waitlist.length} venter`}
                  onPress={() =>
                    router.push(`/my-listings/${l.id}/waitlist` as Href)
                  }
                />
              ) : undefined
            }
          />
        ))}
      </ScrollView>
    </Screen>
  );
}
