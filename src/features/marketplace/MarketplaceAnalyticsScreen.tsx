// Marketplace-analyse (PDF p18), for your own listings: Uke / Måned / Total,
// six figures, the shape of requests over the period, your most viewed
// listings and the average rating you have given partners. Every figure is
// computed from the fixture lists (marketplaceStats.ts), so it agrees with
// Mine listings and Samarbeidshistorikk. BLOCKED_CONTRACT_GAP: no analytics
// backend; the numbers are MOCK, like the workspace Analyse page.
import { router, type Href } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import {
  Card,
  Chart,
  ChipGroup,
  Icon,
  ListRow,
  Page,
  Pressable,
  Section,
  Text,
} from "@/components/ui";
import { requestBars, STATS_RANGES, type StatsRange } from "@/fixtures";
import { formatDecimal, formatRating } from "@/lib/format";

import {
  averageCollabRating,
  marketplaceStats,
  topListings,
} from "./marketplaceStats";

const CHART_TITLE: Record<StatsRange, string> = {
  Uke: "Forespørsler siste 7 dager",
  Måned: "Forespørsler siste 30 dager",
  Total: "Forespørsler over tid",
};

export default function MarketplaceAnalyticsScreen() {
  const [range, setRange] = useState<StatsRange>("Måned");
  const s = marketplaceStats(range);
  const rating = averageCollabRating();
  const tiles: [string, string][] = [
    [String(s.views), "Listing-visninger"],
    [String(s.requests), "Forespørsler"],
    [`${formatDecimal(s.conversion)} %`, "Konverteringsrate"],
    [`${s.replyHours} t`, "Snitt svartid"],
    [String(s.started), "Samarbeid initiert"],
    [String(s.completed), "Fullførte"],
  ];
  const bars = requestBars[range];

  return (
    <Page title="Marketplace-analyse">
      <ChipGroup
        label="Periode"
        options={STATS_RANGES}
        value={range}
        onChange={(r) => setRange(r as StatsRange)}
      />

      <View className="flex-row flex-wrap gap-3">
        {tiles.map(([value, label]) => (
          <View
            key={label}
            accessible
            accessibilityLabel={`${label}: ${value}`}
            // Two to a row that reflow at large text, as Arbeidsflate's
            // Analyse tiles do (a fixed 48 % clipped at «Større tekst»).
            className="min-w-[40%] flex-1 gap-1 rounded-md bg-surfaceMuted p-4"
          >
            <Text variant="h1">{value}</Text>
            <Text variant="caption" tone="muted">
              {label}
            </Text>
          </View>
        ))}
      </View>

      <Section title={CHART_TITLE[range]}>
        <Chart
          values={bars}
          height={150}
          accessibilityLabel={`${CHART_TITLE[range]}: stolpediagram`}
        />
      </Section>

      <Section title="Topplistinger">
        <Card padding="none" className="overflow-hidden">
          {topListings(range).map(({ listing, views, requests }) => (
            <ListRow
              key={listing.id}
              title={listing.title}
              subtitle={`${views} visn. · ${requests} foresp.`}
              onPress={() => router.push(`/marketplace/${listing.id}` as Href)}
            />
          ))}
        </Card>
      </Section>

      {rating.count > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Gjennomsnittlig samarbeidsrating ${formatRating(rating.score)} av 5. Se samarbeidshistorikk`}
          onPress={() => router.push("/collab/history" as Href)}
          contentClassName="flex-row items-center gap-2 rounded-md border border-line bg-surface p-4"
          press="card"
        >
          <Text variant="label" weight="regular" className="flex-1 pr-3">
            Gjennomsnittlig samarbeidsrating
          </Text>
          <Text variant="h1">{formatRating(rating.score)}</Text>
          {/* It opens Samarbeidshistorikk: say so, as a row would. */}
          <Icon name="chevron-forward" size="md" tone="muted" />
        </Pressable>
      ) : null}
    </Page>
  );
}
