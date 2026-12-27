import { useState } from "react";
import { View } from "react-native";

import { router, type Href } from "expo-router";
import {
  Badge,
  Card,
  Icon,
  IconDisc,
  ListRow,
  Page,
  Section,
  Segmented,
  Text,
  TextLink,
} from "@/components/ui";
import { collabHistory } from "@/fixtures";
import { useCollabDeal } from "@/lib/collabDeal";
import { collabMonth } from "@/features/marketplace/marketplaceStats";
import { RateSheet } from "@/components/actions/ActionSheets";
import { Stepper, type Step } from "@/features/workspace/Stepper";

// Collaboration extras, per the design (PDF p17–p18): Betalingsstatus,
// Samarbeidshistorikk, Vurder samarbeid and the Marketplace venteliste.
// STRUCTURE ONLY for money: no amounts, payouts or invoices are shown or
// moved; history and ratings are fixture examples (BLOCKED_CONTRACT_GAP).

// Same collab and state as the Jazz-samarbeid timeline (PDF p16/p18): the
// contract step follows the session's signature (review 2026-11-18 #9).
function payStepsFor(signed: boolean): Step[] {
  return [
    { label: "Kontrakt signert", state: signed ? "done" : "todo" },
    { label: "Opplevelse gjennomført", state: "todo" },
    { label: "Oppgjør klart", state: "todo" },
    { label: "Utbetalt", state: "todo" },
  ];
}

// Rows of the PDF's Transaksjon block. Values stay "—": money is structure
// only (no amounts, fees or payout timing are shown as real). No
// "Plattformavgift" row: the spec sets no fee (review 2026-11-18 H-06).
const TRANSACTION_ROWS = ["Bruttobeløp", "Netto til deg", "Netto til partner"];

// Betalingsstatus (PDF p18): status card, the steps as a timeline,
// Transaksjon, Utbetaling and Knyttet til, in the PDF's order.
export function PaymentStatusScreen() {
  const deal = useCollabDeal();
  const PAY_STEPS = payStepsFor(deal.signedBy !== null);
  const next = PAY_STEPS.find((s) => s.state !== "done");
  // Opened from Jazz-samarbeid, so the title sits in the bar.
  return (
    <Page title="Betalingsstatus" density="sections">
      <Text variant="label" weight="regular" tone="muted">
        Jazz-samarbeid · Oslo Kaffebar
      </Text>

      <Card className="flex-row items-center gap-3">
        <IconDisc size="md">
          <Icon name="hourglass-outline" size="md" tone="ink" />
        </IconDisc>
        <View className="flex-1">
          <Text variant="body" weight="semibold">
            {deal.signedBy ? "Kontrakten er signert" : "Venter på kontrakt"}
          </Text>
          <Text variant="label" weight="regular" tone="muted">
            {next ? `Neste steg: ${next.label.toLowerCase()}` : "Fullført"}
          </Text>
        </View>
      </Card>

      {/* Each titled block is a Section (title, then its block 12 below). */}
      <Section title="Tidslinje">
        <Stepper steps={PAY_STEPS} />
      </Section>

      <Section title="Transaksjon">
        <Card className="overflow-hidden" padding="none">
          {TRANSACTION_ROWS.map((label, i) => (
            <View
              key={label}
              className={`flex-row items-center justify-between px-4 py-3 ${
                i > 0 ? "border-t border-line" : ""
              }`}
            >
              <Text variant="label" weight="regular">
                {label}
              </Text>
              <Text variant="label" weight="medium" tone="muted">
                —
              </Text>
            </View>
          ))}
        </Card>
      </Section>

      <Section title="Utbetaling">
        <Card className="gap-1">
          <Text variant="label">Ikke planlagt ennå</Text>
          <Text variant="label" weight="regular" tone="muted">
            Til bankkonto
          </Text>
        </Card>
      </Section>

      <Section title="Knyttet til">
        {/* The shared card row; its chevron says it opens, so the
              subtitle no longer adds «Se samarbeidet». */}
        <ListRow
          variant="card"
          icon="musical-notes-outline"
          title="Jazz-samarbeid"
          subtitle="Oslo Kaffebar"
          onPress={() => router.push("/collab" as Href)}
        />
      </Section>
    </Page>
  );
}

// Samarbeidshistorikk (PDF p18): "N fullførte · M avsluttede" from the list,
// Alle / Fullførte / Avsluttede, each collaboration with partner, month and
// status, and "Vurder samarbeid" on a finished one you have not rated. The
// PDF's amounts are left out (money is structure only).
const HISTORY_TABS = ["Alle", "Fullførte", "Avsluttede"] as const;

export function CollabHistoryScreen() {
  const [tabIndex, setTabIndex] = useState(0);
  const tab = HISTORY_TABS[tabIndex] ?? "Alle";
  const [rate, setRate] = useState<string | null>(null);
  // Rated in this session (local only).
  const [ratedHere, setRatedHere] = useState<ReadonlySet<string>>(new Set());
  const done = collabHistory.filter((c) => c.status === "Fullført").length;
  const ended = collabHistory.length - done;
  const rows = collabHistory.filter((c) =>
    tab === "Alle"
      ? true
      : tab === "Fullførte"
        ? c.status === "Fullført"
        : c.status === "Avsluttet",
  );
  // Opened from Jazz-samarbeid and Marketplace-analyse: the bar title.
  return (
    <Page title="Samarbeidshistorikk" density="list">
      <Text variant="caption" tone="muted">
        {done} fullførte · {ended} avsluttede
      </Text>
      {/* Three options: the Segmented switch, as Mine listings
            (design audit 2026-12-25). */}
      <Segmented
        label="Vis"
        options={HISTORY_TABS}
        index={tabIndex}
        onChange={setTabIndex}
      />
      {rows.map((c) => {
        const rated = !!c.rating || ratedHere.has(c.id);
        return (
          <Card key={c.id} className="gap-2">
            <View className="flex-row items-start justify-between gap-3">
              <Text variant="body" weight="semibold" className="flex-1">
                {c.title}
              </Text>
              <Badge
                kind="status"
                tone={c.status === "Fullført" ? "success" : "danger"}
                label={c.status}
              />
            </View>
            <Text variant="label" weight="regular" tone="muted">
              med {c.partner} · {collabMonth(c.daysAgo)}
            </Text>
            {c.status !== "Fullført" ? null : rated ? (
              <Text variant="caption" weight="semibold" tone="success">
                Vurdert
              </Text>
            ) : (
              <TextLink
                accessibilityRole="button"
                onPress={() => setRate(c.id)}
                // The link keeps its 48 dp box, tucked into the card's
                // padding so the card ends as close under it as under
                // «Vurdert» (design audit 2026-12-25).
                className="-my-3 self-start"
              >
                <Text variant="label" tone="ember">
                  Vurder samarbeid
                </Text>
              </TextLink>
            )}
          </Card>
        );
      })}
      {rate ? (
        <RateSheet
          title={collabHistory.find((c) => c.id === rate)?.partner ?? ""}
          heading="Vurder samarbeid"
          chips={TRAITS}
          chipsLabel="Hva fungerte?"
          onClose={() => setRate(null)}
          onSent={() => setRatedHere((r) => new Set(r).add(rate))}
        />
      ) : null}
    </Page>
  );
}

const TRAITS = ["Kommunikasjon", "Pålitelighet", "Profesjonalitet", "Resultat"];
