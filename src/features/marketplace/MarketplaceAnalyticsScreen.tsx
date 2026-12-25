// Marketplace-analyse (PDF p18), for your own listings: Uke / Måned / Total,
// six figures, the shape of requests over the period, your most viewed
// listings and the average rating you have given partners. Every figure is
// computed from the fixture lists (marketplaceStats.ts), so it agrees with
// Mine listings and Samarbeidshistorikk. BLOCKED_CONTRACT_GAP: no analytics
// backend; the numbers are MOCK, like the workspace Analyse page.
import { router, type Href } from "expo-router";
import { Fragment, useState } from "react";
import { View } from "react-native";

import {
  Card,
  cardClass,
  Chart,
  Divider,
  Icon,
  ListRow,
  Page,
  Pressable,
  Section,
  Segmented,
  Text,
} from "@/components/ui";
import { chartPeriodLabels, type ChartPeriod } from "@/components/ui/Chart";
import { requestBars, STATS_RANGES, type StatsRange } from "@/fixtures";
import { formatDecimal, formatRating } from "@/lib/format";

import {
  averageCollabRating,
  marketplaceStats,
  topListings,
} from "./marketplaceStats";

// Each bar is named by its period (business review B-10, as on Analyse):
// days for a week, weeks for a month, months over time.
const CHART_TITLE: Record<StatsRange, string> = {
  Uke: "Forespørsler per dag",
  Måned: "Forespørsler per uke",
  Total: "Forespørsler per måned",
};
const PERIOD: Record<StatsRange, ChartPeriod> = {
  Uke: "day",
  Måned: "week",
  Total: "month",
};
// The month's bars as weeks: the last five of the fixture's shape (about
// the 30 days the figures cover), so each bar can be named.
const barsFor = (range: StatsRange) =>
  range === "Måned" ? requestBars.Måned.slice(-5) : requestBars[range];

export default function MarketplaceAnalyticsScreen() {
  const [range, setRange] = useState<StatsRange>("Måned");
  const s = marketplaceStats(range);
  const rating = averageCollabRating();
  // One hero figure over its chart, the rest as tiles of one style, the
  // rating among them (business review B-35, as Analyse's B-13).
  const tiles: [string, string][] = [
    [String(s.views), "Listing-visninger"],
    [`${formatDecimal(s.conversion)} %`, "Konverteringsrate"],
    [`${s.replyHours} t`, "Snitt svartid"],
    [String(s.started), "Samarbeid initiert"],
    [String(s.completed), "Fullførte"],
  ];
  const bars = barsFor(range);
  const labels = chartPeriodLabels(PERIOD[range], bars.length);

  return (
    // Opened from Marketplace (a hub), so the title sits in the bar.
    <Page title="Marketplace-analyse">
      {/* The period switch (B-11): one of three, on a sliding thumb. */}
      <Segmented
        label="Periode"
        options={STATS_RANGES}
        index={STATS_RANGES.indexOf(range)}
        onChange={(i) => setRange(STATS_RANGES[i] ?? "Måned")}
      />

      <View className="gap-3">
        <View
          accessible
          accessibilityLabel={`Forespørsler: ${s.requests}`}
          className="gap-1"
        >
          <Text variant="label" tone="muted">
            Forespørsler
          </Text>
          <Text variant="display">{String(s.requests)}</Text>
        </View>
        <View className="gap-2">
          <Text variant="caption" tone="muted">
            {CHART_TITLE[range]}
          </Text>
          <Chart
            values={bars}
            labels={labels}
            accessibilityLabel={`${CHART_TITLE[range]}: stolpediagram`}
          />
        </View>
      </View>

      <View className="flex-row flex-wrap gap-3">
        {tiles.map(([value, label]) => (
          <Card
            key={label}
            muted
            padding="compact"
            accessible
            accessibilityLabel={`${label}: ${value}`}
            // Two to a row that reflow at large text, as Arbeidsflate's
            // Analyse tiles do (a fixed 48 % clipped at «Større tekst»).
            className="min-w-[40%] flex-1 gap-1 border-0"
          >
            <Text variant="title">{value}</Text>
            <Text variant="caption" tone="muted">
              {label}
            </Text>
          </Card>
        ))}
        {rating.count > 0 ? (
          // The rating is a tile like the rest; it still opens
          // Samarbeidshistorikk, and its chevron says so.
          <Pressable
            className="min-w-[40%] flex-1"
            accessibilityRole="button"
            accessibilityLabel={`Gjennomsnittlig samarbeidsrating ${formatRating(rating.score)} av 5. Se samarbeidshistorikk`}
            onPress={() => router.push("/collab/history" as Href)}
            contentClassName={`${cardClass} flex-1 gap-1 p-3`}
            press="card"
          >
            <View className="flex-row items-center justify-between gap-2">
              <Text variant="title">{formatRating(rating.score)}</Text>
              <Icon name="chevron-forward" size="sm" tone="muted" />
            </View>
            <Text variant="caption" tone="muted">
              Samarbeidsrating
            </Text>
          </Pressable>
        ) : null}
      </View>

      <Section title="Topplistinger">
        <Card padding="none" className="overflow-hidden">
          {topListings(range).map(({ listing, views, requests }, i) => (
            <Fragment key={listing.id}>
              {i > 0 ? <Divider inset={16} /> : null}
              <ListRow
                title={listing.title}
                subtitle={`${views} visn. · ${requests} foresp.`}
                onPress={() =>
                  router.push(`/marketplace/${listing.id}` as Href)
                }
              />
            </Fragment>
          ))}
        </Card>
      </Section>
    </Page>
  );
}
