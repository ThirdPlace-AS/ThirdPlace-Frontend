import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import {
  Badge,
  Card,
  Chart,
  EmptyState,
  ChipGroup,
  Icon,
  IconDisc,
  LINK_SLOP,
  pageBody,
  Pressable as UIPressable,
  ROW_TARGET,
  Screen,
  Section,
  Text,
} from "@/components/ui";
import { byStart } from "@/features/workspace/calendarOrder";
import { hubToday } from "@/features/workspace/hubToday";
import { clock } from "@/lib/dates";
import { RouteHeader } from "@/components/RouteHeader";
import { type MockBusiness } from "@/fixtures";
import { useBusinessAccount, useOwnedBusinesses } from "@/lib/ownedBusinesses";

import { switchToPersonal } from "@/lib/activeAccount";
import { useMyProfile } from "@/lib/myProfile";
import { GuestPage } from "@/components/GuestPage";
import { ownExperiences } from "@/features/workspace/ownExperiences";
import {
  businessSteps,
  useBusinessVerified,
  type BusinessStep,
} from "@/features/workspace/businessSteps";
import { useDevSimulation } from "@/lib/devSimulation";

// Business workspace, per the design (PDF p13–p15): the business
// profile hub (Dashbord, Marketplace, linked personal account, "Kom i gang"),
// Analyse, Kalender and Lokasjoner. BLOCKED_CONTRACT_GAP: no business
// account, analytics, scheduling, location billing or subscription contract —
// every number is an example and is badged as such.
// The business this person runs (0638): the active one, else the first. A
// business set up in onboarding this session is new: waiting on
// verification, nothing published or measured, so no Dashbord.
function WorkspaceHubContent() {
  const me = useMyProfile();
  const acct = useBusinessAccount();
  const BIZ = acct?.business;
  const verified = useBusinessVerified(BIZ);
  const { newBusiness } = useDevSimulation();
  const isNew = newBusiness || !!acct?.isNew;
  const steps = BIZ
    ? businessSteps({
        businessId: BIZ.id,
        verified,
        hasExperience: !newBusiness && ownExperiences().length > 0,
      })
    : [];
  return (
    <Screen edges={["top"]}>
      <RouteHeader title={acct?.title ?? "Bedrift"} />
      <ScrollView contentContainerClassName={pageBody.list}>
        <View className="flex-row items-center gap-2">
          <Icon
            name={verified ? "checkmark-circle" : "time-outline"}
            size="sm"
            tone={verified ? "success" : "muted"}
          />
          <Text variant="label">
            {verified ? "Verifisert bedrift" : "Venter på verifisering"}
          </Text>
        </View>
        {/* What is left to do comes first (review PR-09, 0527), and goes
            once everything is done. */}
        <StartSteps steps={steps} />
        <TodayCard />
        {isNew ? null : (
          <HubCard
            icon="trending-up-outline"
            title="Dashbord"
            hint="Visninger, chat, anmeldelser"
            onPress={() => router.push("/workspace/analytics")}
          />
        )}
        <HubCard
          icon="calendar-outline"
          title="Kalender"
          hint="Kommende opplevelser"
          onPress={() => router.push("/workspace/calendar")}
        />
        <HubCard
          icon="location-outline"
          title="Lokasjoner"
          hint="Steder bedriften driver"
          onPress={() => router.push("/workspace/locations")}
        />
        <HubCard
          icon="wallet-outline"
          title="Utbetalinger"
          hint="Utbetalingsmetode og -plan"
          onPress={() => router.push("/payouts")}
        />
        <HubCard
          icon="people-outline"
          title="Marketplace"
          hint="Samarbeid med skapere og bedrifter"
          onPress={() => router.push("/marketplace" as Href)}
        />
        <View className="flex-row items-center gap-3 rounded-md bg-surfaceMuted p-4">
          <Icon name="person-circle-outline" size="xl" tone="ink" />
          <View className="flex-1">
            <Text variant="label">{me.name}</Text>
            <Text variant="caption" tone="muted">
              Personlig konto
            </Text>
          </View>
          <UIPressable
            hitSlop={LINK_SLOP}
            accessibilityRole="button"
            accessibilityLabel={`Bytt til ${me.name}`}
            onPress={() => {
              // Back to the personal account (G-Q8), then its profile.
              switchToPersonal();
              router.navigate("/profile");
            }}
            contentClassName="rounded-full border border-line bg-surface px-3 py-2"
            press="card"
          >
            <Text variant="caption" weight="semibold">
              Bytt til
            </Text>
          </UIPressable>
        </View>
      </ScrollView>
    </Screen>
  );
}

// «Kom i gang» (review PR-09, 0527): one row per step, each with its own
// state (a single ✓ in front of both read as both done). An open step leads
// to where it is done (R30); one waiting on someone else says so instead.
function StartSteps({ steps }: { steps: BusinessStep[] }) {
  const done = steps.filter((s) => s.done).length;
  if (steps.length === 0 || done === steps.length) return null;
  return (
    <Card className="gap-1">
      <Text variant="title" accessibilityRole="header">
        Kom i gang
      </Text>
      <Text variant="caption" tone="muted" className="pb-1">
        {`${done} av ${steps.length} er på plass`}
      </Text>
      {steps.map((step) => (
        <UIPressable
          key={step.key}
          accessibilityRole={step.done ? "text" : "button"}
          accessibilityLabel={`${step.label}: ${
            step.done
              ? "fullført"
              : step.status
                ? step.status.toLowerCase()
                : "gjenstår"
          }`}
          disabled={step.done}
          dimWhenDisabled={false}
          onPress={() => router.push(step.href)}
          contentClassName="flex-row items-center gap-2 py-2"
          contentStyle={ROW_TARGET}
          press="card"
        >
          <Icon
            name={
              step.done
                ? "checkmark-circle"
                : step.status
                  ? "time-outline"
                  : "ellipse-outline"
            }
            size="sm"
            tone={step.done ? "success" : "muted"}
          />
          <Text
            variant="label"
            weight="regular"
            tone={step.done ? "muted" : "ink"}
            className="flex-1"
          >
            {step.label}
          </Text>
          {step.done ? null : step.status ? (
            <Text variant="caption" tone="muted">
              {step.status}
            </Text>
          ) : null}
          {step.done ? null : (
            <Icon name="chevron-forward" size="sm" tone="muted" />
          )}
        </UIPressable>
      ))}
    </Card>
  );
}

// "I dag" (Phase 16, after the section benchmark): what needs the host today,
// from Kalender's list and Mine listings' waitlists (src/features/workspace/
// hubToday.ts). Each line opens where it is handled.
function TodayCard() {
  const now = new Date();
  // The dev-only «Ny bedrift» switch shows a business with nothing yet:
  // no experiences, so nobody on a waitlist either (the count comes from
  // Mine listings, not from the experiences passed in).
  const { newBusiness } = useDevSimulation();
  const hub = hubToday(newBusiness ? [] : ownExperiences(), now);
  const { today, week } = hub;
  const waiting = newBusiness ? 0 : hub.waiting;
  return (
    <Card className="gap-1">
      <Text variant="title" accessibilityRole="header">
        I dag
      </Text>
      {today.length === 0 ? (
        <Text variant="caption" tone="muted" className="py-1">
          Ingen opplevelser i dag.
        </Text>
      ) : (
        today.map(({ exp, start }) => (
          <TodayRow
            key={exp.id}
            icon="time-outline"
            label={`${clock(start)} · ${exp.title}`}
            onPress={() => router.push(`/experience/${exp.id}` as Href)}
          />
        ))
      )}
      <TodayRow
        icon="calendar-outline"
        label={`${week} ${week === 1 ? "opplevelse" : "opplevelser"} de neste 7 dagene`}
        onPress={() => router.push("/workspace/calendar")}
      />
      {waiting > 0 ? (
        <TodayRow
          icon="people-outline"
          label={`${waiting} på venteliste i Mine listings`}
          onPress={() => router.push("/my-listings" as Href)}
        />
      ) : null}
    </Card>
  );
}

function TodayRow({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      contentClassName="flex-row items-center gap-2 py-2"
      contentStyle={ROW_TARGET}
      press="card"
    >
      <Icon name={icon} size="sm" tone="muted" />
      <Text
        variant="label"
        weight="regular"
        className="flex-1"
        numberOfLines={1}
      >
        {label}
      </Text>
      <Icon name="chevron-forward" size="sm" tone="muted" />
    </UIPressable>
  );
}

function HubCard({
  icon,
  title,
  hint,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  hint: string;
  onPress: () => void;
}) {
  return (
    <UIPressable
      accessibilityRole="button"
      onPress={onPress}
      contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-4"
      press="card"
    >
      <IconDisc size="md" square>
        <Icon name={icon} size="md" tone="ink" />
      </IconDisc>
      <View className="flex-1">
        <Text variant="body" weight="semibold">
          {title}
        </Text>
        <Text variant="caption" tone="muted">
          {hint}
        </Text>
      </View>
      <Icon name="chevron-forward" size="md" tone="muted" />
    </UIPressable>
  );
}

const RANGES = ["Uke", "Måned", "Total"] as const;
const STATS: Record<(typeof RANGES)[number], [string, string][]> = {
  Uke: [
    ["812", "Visninger"],
    ["74", "Følgere"],
    ["31", "Ble med i chat"],
    ["4,7", "Vurdering"],
  ],
  Måned: [
    ["3 420", "Visninger"],
    ["312", "Følgere"],
    ["145", "Ble med i chat"],
    ["4,7", "Vurdering"],
  ],
  Total: [
    ["18 900", "Visninger"],
    ["1 204", "Følgere"],
    ["690", "Ble med i chat"],
    ["4,6", "Vurdering"],
  ],
};
// Example bar heights per range (the chart follows the Uke/Måned/Total
// switch like the tiles above; all numbers are examples).
const BARS: Record<(typeof RANGES)[number], number[]> = {
  Uke: [48, 62, 55, 70, 66, 81, 74],
  Måned: [42, 55, 48, 62, 58, 70, 66, 74, 69, 80, 77, 88],
  Total: [20, 28, 35, 33, 46, 52, 58, 63, 71, 76, 84, 92],
};

function WorkspaceAnalyticsContent() {
  const [range, setRange] = useState<(typeof RANGES)[number]>("Måned");
  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Analyse" />
      <ScrollView contentContainerClassName={pageBody.blocks}>
        {/* One view at a time: a radio group, as on Marketplace-analyse
            (HIG review ACCOUNT-17, 0856). */}
        <ChipGroup
          label="Periode"
          options={RANGES}
          value={range}
          onChange={(r) => setRange(r as (typeof RANGES)[number])}
        />
        <View className="flex-row flex-wrap gap-3">
          {STATS[range].map(([v, l]) => (
            <View
              key={l}
              className="min-w-[40%] flex-1 gap-1 rounded-md bg-surfaceMuted p-4"
            >
              <Text variant="h1" accessibilityRole="text">
                {v}
              </Text>
              <Text variant="caption" tone="muted">
                {l}
              </Text>
            </View>
          ))}
        </View>
        <Section title="Visninger siste periode" className="pt-2">
          <Chart
            values={BARS[range]}
            accessibilityLabel="Visninger siste periode: stolpediagram"
          />
        </Section>
      </ScrollView>
    </Screen>
  );
}

// Kalender's Rediger link stretches to its row's height (checked on the
// emulator: 56 dp box).
const STRETCH = { alignSelf: "stretch", justifyContent: "center" } as const;

function WorkspaceCalendarContent() {
  const upcoming = byStart(
    ownExperiences().filter((e) => e.status !== "cancelled"),
  );
  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Kalender" />
      <ScrollView contentContainerClassName={pageBody.list}>
        <Text variant="title" accessibilityRole="header">
          Kommende
        </Text>
        {upcoming.length === 0 ? (
          // A way on from the empty list (controls review 2026-12-24,
          // item 72): straight to the experience flow.
          <EmptyState
            fill={false}
            icon="calendar-outline"
            title="Ingen kommende opplevelser"
            message="Opplevelser du legger til, vises her."
            actionLabel="Legg til en opplevelse"
            onAction={() =>
              router.navigate({
                pathname: "/add",
                params: { kind: "experience", at: String(Date.now()) },
              })
            }
          />
        ) : null}
        {upcoming.map((e) => (
          <Card
            key={e.id}
            className="flex-row items-center gap-3"
            padding="compact"
          >
            {/* The row opens the experience's page (controls review
                2026-12-24, item 72); Rediger stays its own target. */}
            <UIPressable
              className="flex-1"
              accessibilityRole="button"
              accessibilityLabel={`${e.title}, ${e.when}, ${e.capacity} plasser`}
              accessibilityHint="Åpner opplevelsen"
              onPress={() => router.push(`/experience/${e.id}` as Href)}
              press="card"
            >
              <Text variant="caption" tone="muted">
                {e.when}
              </Text>
              <Text variant="body" weight="semibold">
                {e.title}
              </Text>
              <Text variant="caption" tone="muted">
                {e.capacity} plasser
              </Text>
            </UIPressable>
            {/* The link's own box fills the row's height (three lines, over
                48), so the target does not hang on hitSlop alone: on the
                emulator the slop below the text reached only ~11 dp. */}
            <UIPressable
              hitSlop={LINK_SLOP}
              style={STRETCH}
              accessibilityRole="button"
              accessibilityLabel={`Rediger ${e.title}`}
              onPress={() =>
                router.navigate({
                  pathname: "/add",
                  params: { edit: e.id, at: String(Date.now()) },
                })
              }
            >
              <Text variant="label" className="underline">
                Rediger
              </Text>
            </UIPressable>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

function WorkspaceLocationsContent() {
  const owned = useOwnedBusinesses();
  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Lokasjoner" />
      <ScrollView contentContainerClassName={pageBody.list}>
        {/* layout review 2026-12-24: one card needs no count. */}
        {owned.length > 1 ? (
          <Text variant="caption" tone="muted">
            {`${owned.length} lokasjoner`}
          </Text>
        ) : null}
        {owned.map((b) => (
          <LocationCard key={b.id} business={b} />
        ))}
        {/* Another location runs the business wizard's place steps (0638):
            it waits on verification like the first. */}
        <UIPressable
          accessibilityRole="button"
          onPress={() => router.push("/business-onboarding?add=1" as Href)}
          press="card"
          contentClassName="items-center rounded-md border border-dashed border-line py-4"
        >
          <Text variant="label">+ Legg til lokasjon</Text>
        </UIPressable>
      </ScrollView>
    </Screen>
  );
}

// Verifisering (PDF p7) is the owner’s own screen, so it opens from here
// (user 2026-11-10: a business has one public profile).
function LocationCard({ business: b }: { business: MockBusiness }) {
  const verified = useBusinessVerified(b);
  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={`${b.name}, ${
        verified ? "verifisert" : "venter på verifisering"
      }. Verifisering`}
      onPress={() => router.push(`/workspace/verification/${b.id}` as Href)}
      press="card"
      contentClassName="gap-1 rounded-md border border-line bg-surface p-4"
    >
      <View className="flex-row items-start justify-between gap-3">
        <Text variant="body" weight="semibold" className="flex-1">
          {b.name}
        </Text>
        <Badge
          kind="status"
          label={verified ? "✓ Verifisert" : "Venter på verifisering"}
          tone={verified ? "success" : "warning"}
        />
      </View>
      <Text variant="caption" tone="muted">
        {b.address}
      </Text>
      {/* layout review 2026-12-24: no «Verifisering» footer row; the badge
          says it and the card opens it. */}
    </UIPressable>
  );
}

// Account-only (review 2026-11-18, IJ2): a guest sees the lock.
export function WorkspaceHub() {
  return (
    <GuestPage
      title="Bedrift"
      illustration="guestShop"
      message="Logg inn for å se arbeidsflaten."
      action="se arbeidsflaten"
    >
      <WorkspaceHubContent />
    </GuestPage>
  );
}

// Account-only (review 2026-11-18, IJ2): a guest sees the lock.
export function WorkspaceAnalytics() {
  return (
    <GuestPage
      title="Analyse"
      illustration="guestShop"
      message="Logg inn for å se analysen."
      action="se analysen"
    >
      <WorkspaceAnalyticsContent />
    </GuestPage>
  );
}

// Account-only (review 2026-11-18, IJ2): a guest sees the lock.
export function WorkspaceCalendar() {
  return (
    <GuestPage
      title="Kalender"
      illustration="emptyPlans"
      message="Logg inn for å se kalenderen."
      action="se kalenderen"
    >
      <WorkspaceCalendarContent />
    </GuestPage>
  );
}

// Account-only (review 2026-11-18, IJ2): a guest sees the lock.
export function WorkspaceLocations() {
  return (
    <GuestPage
      title="Lokasjoner"
      illustration="guestShop"
      message="Logg inn for å se lokasjonene."
      action="se lokasjonene"
    >
      <WorkspaceLocationsContent />
    </GuestPage>
  );
}
