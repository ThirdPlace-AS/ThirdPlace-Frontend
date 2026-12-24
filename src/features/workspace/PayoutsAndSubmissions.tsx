import { router, type Href } from "expo-router";
import { useState } from "react";
import { Image } from "expo-image";
import { ScrollView, View } from "react-native";

import {
  Badge,
  Button,
  Card,
  Chip,
  pageBody,
  Screen,
  ScrollRow,
  Section,
  Text,
} from "@/components/ui";
import { RouteHeader } from "@/components/RouteHeader";
import { EmptyState } from "@/components/states/StateView";
import { submittedPlaceList, useCreatedVersion } from "@/fixtures/created";
import { useIsNewAccount } from "@/lib/newAccount";

import type { PhotoSource } from "@/fixtures/photoSource";
// Utbetalinger (PDF p21) — STRUCTURE ONLY. Shows the payout method slot, the
// payout schedule and an empty history. It never asks for or shows bank or
// account numbers and moves no money (prohibited + BLOCKED_CONTRACT_GAP).
// p21's payout schedule (Automatisk / Ukentlig / Månedlig) is hidden: the
// payout contract defines no schedule and payout timing is a legal review
// item (founder 2026-11-07, Phase 15).
export function PayoutsScreen() {
  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Utbetalinger" />
      <ScrollView contentContainerClassName={pageBody.sections}>
        <Text variant="caption" tone="muted">
          Sett opp hvordan du mottar penger fra opplevelser.
        </Text>

        {/* HIG review ACCOUNT-20 (0847): «+ Legg til bankkonto» stood
            greyed out with no reason. A plain card says what is there and
            why nothing can be added; no rule or date is given, since the
            payout contract sets none. */}
        <Section title="Utbetalingsmetode">
          <Card accessible className="gap-1">
            <Text variant="label">Ingen bankkonto lagt til</Text>
            <Text variant="caption" tone="muted">
              Bankkonto kan ikke legges til ennå.
            </Text>
          </Card>
        </Section>
        <Section title="Valuta">
          <Card>
            <Text variant="label" weight="regular">
              NOK · norske kroner
            </Text>
          </Card>
        </Section>
        <Section title="Utbetalingshistorikk">
          <EmptyState
            icon="wallet-outline"
            title="Ingen utbetalinger ennå"
            message="Når du arrangerer betalte opplevelser, vises utbetalingene her."
          />
        </Section>
      </ScrollView>
    </Screen>
  );
}

// Innleveringer (PDF p12): places the user has submitted for review, with
// Alle / Ventende / Godkjent / Avvist. Examples only — no submission or
// moderation contract exists. Whole-app review 2026-12-19 (honesty): no line
// says how review works or when («Under gjennomgang», «kan sendes på nytt»),
// and a new account sees only what it sent, else the empty state.
type Sub = {
  name: string;
  status: "Ventende" | "Godkjent" | "Avvist";
  meta?: string;
  /** What the person sent in (their own submissions only). */
  category?: string | null;
  about?: string;
  photos?: PhotoSource[];
  details?: string[];
  /** The place it duplicates, opened by «Se stedet». */
  existingPlaceId?: string;
};
const SUBS: Sub[] = [
  { name: "Skjult hage, Kampen", status: "Godkjent", meta: "Sendt 12. juli" },
  { name: "Utsiktspunkt, Ekeberg", status: "Ventende" },
  // Controls review 2026-12-24, item 73: «Se stedet» was text; the example
  // now names a place the app has, and the link opens it.
  {
    name: "Galleri Kveldslys, Bjørvika",
    status: "Avvist",
    meta: "Finnes allerede.",
    existingPlaceId: "p11",
  },
];
const TABS = ["Alle", "Ventende", "Godkjent", "Avvist"] as const;
const FILL = { width: "100%", height: "100%" } as const;
const EMPTY_TITLE: Record<(typeof TABS)[number], string> = {
  Alle: "Ingen innleveringer ennå",
  Ventende: "Ingen ventende innleveringer",
  Godkjent: "Ingen godkjente innleveringer",
  Avvist: "Ingen avviste innleveringer",
};

export function SubmissionsScreen() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Alle");
  // Places sent in from Legg til come first, waiting for review (0464).
  useCreatedVersion();
  const fresh = useIsNewAccount();
  const all: Sub[] = [
    ...submittedPlaceList().map((p) => ({
      name: p.area ? `${p.name}, ${p.area}` : p.name,
      status: "Ventende" as const,
      category: p.category,
      about: p.about,
      photos: p.photos,
      // The address as typed in Legg til, first among the details.
      details: [p.street ?? "", p.season, ...p.features].filter(Boolean),
    })),
    // MOCK examples belong to the demo person, not a new account.
    ...(fresh ? [] : SUBS),
  ];
  const list = tab === "Alle" ? all : all.filter((s) => s.status === tab);
  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Innleveringer" />
      <ScrollView contentContainerClassName={pageBody.list}>
        <Text variant="caption" tone="muted">
          Steder du har foreslått til ThirdPlace.
        </Text>
        <ScrollRow radio>
          {TABS.map((t) => (
            <Chip
              key={t}
              role="radio"
              label={t}
              selected={tab === t}
              onPress={() => setTab(t)}
            />
          ))}
        </ScrollRow>
        {list.map((s, i) => (
          <Card key={`${i}-${s.name}`} className="gap-1">
            {/* layout review 2026-12-24: the status sits beside the name. */}
            <View className="flex-row items-start justify-between gap-3">
              <Text variant="body" weight="semibold" className="flex-1">
                {s.name}
              </Text>
              <Badge
                kind="status"
                label={s.status}
                tone={
                  s.status === "Godkjent"
                    ? "success"
                    : s.status === "Avvist"
                      ? "danger"
                      : "warning"
                }
              />
            </View>
            {s.category ? (
              <Text variant="caption" tone="muted">
                {s.category}
              </Text>
            ) : null}
            {s.photos?.length ? (
              <View className="flex-row gap-2 py-1">
                {s.photos.slice(0, 4).map((src, i) => (
                  <View
                    key={i}
                    className="h-14 w-14 overflow-hidden rounded-sm bg-surfaceMuted"
                  >
                    <Image
                      source={src}
                      contentFit="cover"
                      accessible={false}
                      style={FILL}
                    />
                  </View>
                ))}
              </View>
            ) : null}
            {s.about ? (
              <Text variant="caption" numberOfLines={3}>
                {s.about}
              </Text>
            ) : null}
            {s.details?.length ? (
              <Text variant="caption" tone="muted">
                {s.details.join(" · ")}
              </Text>
            ) : null}
            {s.meta ? (
              <Text variant="caption" tone="muted">
                {s.meta}
              </Text>
            ) : null}
            {s.existingPlaceId ? (
              <Button
                label="Se stedet"
                variant="outline"
                size="sm"
                fullWidth={false}
                onPress={() =>
                  router.push(`/place/${s.existingPlaceId}` as Href)
                }
              />
            ) : null}
          </Card>
        ))}
        {list.length === 0 ? (
          <EmptyState
            icon="location-outline"
            title={EMPTY_TITLE[tab]}
            message="Steder du foreslår fra Legg til, vises her."
          />
        ) : null}

        <Button
          label="Send inn nytt sted"
          variant="ink"
          // Straight to the place flow (controls review 2026-12-24, item 65).
          onPress={() =>
            router.navigate({
              pathname: "/add",
              params: { kind: "place", at: String(Date.now()) },
            } as Href)
          }
        />
      </ScrollView>
    </Screen>
  );
}
