import { router, type Href } from "expo-router";
import { Fragment, useState } from "react";
import { ScrollView, View } from "react-native";

import {
  Badge,
  Card,
  Chip,
  Divider,
  Header,
  IconButton,
  IconDisc,
  Icon,
  ListRow,
  LoadingImage,
  Page,
  pageBody,
  Screen,
  ScrollRow,
  Section,
  Text,
} from "@/components/ui";
import { EmptyState } from "@/components/states/StateView";
import { submittedPlaceList, useCreatedVersion } from "@/fixtures/created";
import { useIsNewAccount } from "@/lib/newAccount";

import type { PhotoSource } from "@/fixtures/photoSource";
// Utbetalinger (PDF p21) — STRUCTURE ONLY. Shows the payout method slot, the
// currency and an empty history. It never asks for or shows bank or account
// numbers and moves no money (prohibited + BLOCKED_CONTRACT_GAP).
// p21's payout schedule (Automatisk / Ukentlig / Månedlig) is hidden: the
// payout contract defines no schedule and payout timing is a legal review
// item (founder 2026-11-07, Phase 15).
export function PayoutsScreen() {
  // Opened from Arbeidsflate (a hub), so the title sits in the bar.
  return (
    <Page title="Utbetalinger" density="sections">
      {/* HIG review ACCOUNT-20 (0847): «+ Legg til bankkonto» stood
            greyed out with no reason. Business review 2026-12-25 (B-24,
            B-25): no intro promising a setup the page can't offer; the
            method and the currency are read-only facts in one grouped
            card, the method's state as a badge. No input, no rule, no
            date: the payout contract sets none. */}
      <Card padding="none" className="overflow-hidden">
        <ListRow
          icon="wallet-outline"
          title="Bankkonto"
          subtitle="Utbetalingsmetode"
          trailing={<Badge kind="status" label="Ikke tilgjengelig ennå" />}
        />
        <Divider />
        <ListRow
          icon="cash-outline"
          title="NOK · norske kroner"
          subtitle="Valuta"
        />
      </Card>
      <Section title="Utbetalingshistorikk">
        <EmptyState
          icon="wallet-outline"
          title="Ingen utbetalinger ennå"
          message="Når du arrangerer betalte opplevelser, vises utbetalingene her."
        />
      </Section>
    </Page>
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
  /** Why it was turned down, when it was. */
  reason?: string;
  /** What the person sent in (their own submissions only). */
  category?: string | null;
  photos?: PhotoSource[];
  details?: string[];
  /** The place it duplicates: the row opens it. */
  existingPlaceId?: string;
};
// Business review 2026-12-25 (B-27): no sent date on one row and not the
// others; a missing date is left out on every row.
const SUBS: Sub[] = [
  { name: "Skjult hage, Kampen", status: "Godkjent" },
  { name: "Utsiktspunkt, Ekeberg", status: "Ventende" },
  // Controls review 2026-12-24, item 73: the example names a place the app
  // has, and the row opens it.
  {
    name: "Galleri Kveldslys, Bjørvika",
    status: "Avvist",
    reason: "Finnes allerede.",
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
const ADD_LABEL = "Send inn nytt sted";

// Straight to the place flow (controls review 2026-12-24, item 65).
function sendNewPlace() {
  router.navigate({
    pathname: "/add",
    params: { kind: "place", at: String(Date.now()) },
  } as Href);
}

/** One meta line per row: the reason it was turned down, else what was
 *  sent in (category, address, details). */
function subLine(s: Sub): string | undefined {
  if (s.reason) return s.reason;
  const parts = [s.category ?? "", ...(s.details ?? [])].filter(Boolean);
  return parts.length ? parts.join(" · ") : undefined;
}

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
      {/* The list's add is the header's + (business review 2026-12-25,
          B-26 / X-02), not a button that moves as the list grows. Opened
          from Legg til's sent page, not a tab or Profil: the bar title. */}
      <Header
        title="Innleveringer"
        trailing={
          <IconButton icon="add" label={ADD_LABEL} onPress={sendNewPlace} />
        }
      />
      <ScrollView contentContainerClassName={pageBody.list}>
        <Text variant="body" tone="muted">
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
        {list.length > 0 ? (
          // One grouped list, each row the same: photo or pin, name, one
          // meta line, the status at the end (B-27, X-04).
          <Card padding="none" className="overflow-hidden">
            {list.map((s, i) => {
              const place = s.existingPlaceId;
              return (
                <Fragment key={`${i}-${s.name}`}>
                  {i > 0 ? <Divider /> : null}
                  <ListRow
                    leading={<SubThumb photo={s.photos?.[0]} />}
                    title={s.name}
                    // A long place name wraps to a second line instead of
                    // being cut beside the status (fix-all 2026-12-25).
                    titleLines={2}
                    subtitle={subLine(s)}
                    trailing={
                      // In a View so the badge centres on the row, as on
                      // the rows without a reason line (design audit
                      // 2026-12-25: Avvist's sat at the top of its row).
                      <View>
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
                    }
                    onPress={
                      place
                        ? () => router.push(`/place/${place}` as Href)
                        : undefined
                    }
                    accessibilityHint={place ? "Åpner stedet" : undefined}
                  />
                </Fragment>
              );
            })}
          </Card>
        ) : (
          <EmptyState
            icon="location-outline"
            title={EMPTY_TITLE[tab]}
            message="Steder du foreslår fra Legg til, vises her."
            // The first one starts here too; a filtered tab needs none.
            actionLabel={tab === "Alle" ? ADD_LABEL : undefined}
            onAction={tab === "Alle" ? sendNewPlace : undefined}
          />
        )}
      </ScrollView>
    </Screen>
  );
}

/** The row's leading slot, the same size on every row: the first photo
 *  sent in, else a pin. */
function SubThumb({ photo }: { photo?: PhotoSource }) {
  if (!photo)
    return (
      <IconDisc>
        <Icon name="location-outline" size="md" tone="muted" />
      </IconDisc>
    );
  return (
    <View className="h-10 w-10 overflow-hidden rounded-sm bg-surfaceMuted">
      <LoadingImage
        source={photo}
        thumb
        contentFit="cover"
        accessible={false}
        style={FILL}
      />
    </View>
  );
}
