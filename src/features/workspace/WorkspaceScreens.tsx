import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { Fragment, useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import {
  Avatar,
  Badge,
  Button,
  Card,
  cardClass,
  Chart,
  Divider,
  EmptyState,
  Header,
  Icon,
  IconButton,
  LINK_SLOP,
  ListRow,
  LoadingImage,
  pageBody,
  ProgressBar,
  Pressable as UIPressable,
  ROW_TARGET,
  Screen,
  Section,
  Segmented,
  Text,
} from "@/components/ui";
import { chartPeriodLabels, type ChartPeriod } from "@/components/ui/Chart";
import { openAccountSheet } from "@/components/AccountSwitcher";
import { byStart } from "@/features/workspace/calendarOrder";
import {
  CalendarRow,
  CalendarSheet,
  DayHeader,
  EmptyDay,
  WeekStrip,
} from "@/components/calendar/WeekCalendar";
import { goingFor } from "@/lib/going";
import { hubToday } from "@/features/workspace/hubToday";
import { clock, isoDay, startOfDay, timeRange } from "@/lib/dates";
import {
  placeById,
  sessionsFor,
  type MockBusiness,
  type MockExperience,
} from "@/fixtures";
import { coverForPlace, libThumb } from "@/fixtures/images";
import { useBusinessAccount, useOwnedBusinesses } from "@/lib/ownedBusinesses";

import { photoSource, useMyProfile } from "@/lib/myProfile";
import { GuestPage } from "@/components/GuestPage";
import { ownExperiences } from "@/features/workspace/ownExperiences";
import {
  businessSteps,
  useBusinessVerified,
  type BusinessStep,
} from "@/features/workspace/businessSteps";
import { useDevSimulation } from "@/lib/devSimulation";
import { touchTarget } from "@/theme";

// Business workspace, per the design (PDF p13–p15): the business
// profile hub (Dashbord, Marketplace, linked personal account, "Kom i gang"),
// Analyse, Kalender and Lokasjoner. BLOCKED_CONTRACT_GAP: no business
// account, analytics, scheduling, location billing or subscription contract —
// every number is an example and is badged as such.

// Each list page adds from a «+» in its header (business review X-02); the
// experience flow is the one Kalender's empty state opens.
const addExperience = () =>
  router.navigate({
    pathname: "/add",
    params: { kind: "experience", at: String(Date.now()) },
  });

// The business this person runs (0638): the active one, else the first. A
// business set up in onboarding this session is new: waiting on
// verification, nothing published or measured, so no Analyse.
// Layout (business review B-01–B-07, after Shopify Home and Airbnb Today):
// what is left to do, today, three figures, one primary action, then the
// pages as one grouped list. The personal account is the header's avatar.
function WorkspaceHubContent({ tabRoot }: { tabRoot?: boolean }) {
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
  const pages: {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    hint: string;
    href: Href;
  }[] = [
    // One name for the row and the page it opens (B-06), the hint in the
    // page's own words.
    ...(isNew
      ? []
      : [
          {
            icon: "trending-up-outline" as const,
            title: "Analyse",
            hint: "Visninger, følgere, chat og vurdering",
            href: "/workspace/analytics" as Href,
          },
        ]),
    {
      icon: "calendar-outline",
      title: "Kalender",
      hint: "Kommende opplevelser",
      href: "/workspace/calendar",
    },
    {
      icon: "location-outline",
      title: "Lokasjoner",
      hint: "Steder bedriften driver",
      href: "/workspace/locations",
    },
    {
      icon: "wallet-outline",
      title: "Utbetalinger",
      // What the page holds (B-25): no payout plan is on it.
      hint: "Bankkonto og valuta",
      href: "/payouts",
    },
    {
      icon: "people-outline",
      title: "Markedsplass",
      hint: "Samarbeid med skapere og bedrifter",
      href: "/marketplace" as Href,
    },
  ];
  return (
    <Screen edges={["top"]}>
      <Header
        title={acct?.title ?? "Bedrift"}
        size="page"
        // In the Profil tab (B-08) the hub is the tab root: no back arrow.
        back={!tabRoot}
        trailing={<AccountButton />}
      />
      <ScrollView contentContainerClassName={pageBody.sections}>
        {/* Verification shows only while it is news (B-07); Lokasjoner
            carries it per place. */}
        {verified ? null : (
          <View className="-mt-2 flex-row">
            <Badge
              kind="status"
              tone="warning"
              label="Venter på verifisering"
            />
          </View>
        )}
        {/* What is left to do comes first (review PR-09, 0527), and goes
            once everything is done. */}
        <StartSteps steps={steps} />
        <TodayCard />
        <Card padding="none" className="overflow-hidden">
          {pages.map((p, i) => (
            <Fragment key={p.title}>
              {/* Hairlines run the card's full width, as in Innstillinger
                  (design audit 2026-12-25). */}
              {i > 0 ? <Divider /> : null}
              <ListRow
                icon={p.icon}
                title={p.title}
                subtitle={p.hint}
                onPress={() => router.push(p.href)}
              />
            </Fragment>
          ))}
        </Card>
      </ScrollView>
    </Screen>
  );
}

// The personal account (B-04): your photo at the header's end opens the
// account sheet, as Instagram's professional view does. The bottom «Bytt
// til» card repeated that sheet.
function AccountButton() {
  const me = useMyProfile();
  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={`Bytt konto, ${me.name}`}
      accessibilityHint="Åpner kontoene dine"
      onPress={openAccountSheet}
      press="control"
      contentClassName="items-center justify-center"
      contentStyle={{ minWidth: touchTarget, minHeight: touchTarget }}
    >
      <Avatar
        name={me.name}
        source={photoSource(me.avatar)}
        size="sm"
        decorative
      />
    </UIPressable>
  );
}

// «Kom i gang» (review PR-09, 0527): one row per step, each with its own
// state (a single ✓ in front of both read as both done). An open step leads
// to where it is done (R30); one waiting on someone else says so instead.
// A bar under the title shows how far along it is (B-05).
function StartSteps({ steps }: { steps: BusinessStep[] }) {
  const done = steps.filter((s) => s.done).length;
  if (steps.length === 0 || done === steps.length) return null;
  const progress = `${done} av ${steps.length} er på plass`;
  return (
    <Card className="gap-1">
      <Text variant="title" accessibilityRole="header">
        Kom i gang
      </Text>
      <Text variant="caption" tone="muted">
        {progress}
      </Text>
      {/* The line above says it; the bar is not read a second time. */}
      <View
        className="pb-2 pt-2"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        <ProgressBar
          fill={done / steps.length}
          label={progress}
          valueText={null}
          inset={0}
        />
      </View>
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
          // A full-width row: the ink wash, not a card's scale.
          feedback="fill"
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
// hubToday.ts). Today's times lead; on a day with none, the next one on
// Kalender's list takes their place (B-03, as Airbnb Today turns to
// «Upcoming»). The week and the waitlist are figures under it (B-01), each
// opening its page, then the one primary action.
function TodayCard() {
  const now = new Date();
  // The dev-only «Ny bedrift» switch shows a business with nothing yet:
  // no experiences, so nobody on a waitlist either (the count comes from
  // Mine listings, not from the experiences passed in).
  const { newBusiness } = useDevSimulation();
  const acct = useBusinessAccount();
  const isNew = newBusiness || !!acct?.isNew;
  const owned = useOwnedBusinesses();
  const list = newBusiness ? [] : ownExperiences();
  const hub = hubToday(list, now);
  const { today, week } = hub;
  const waiting = newBusiness ? 0 : hub.waiting;
  const next =
    today.length === 0
      ? byStart(
          list.filter((e) => e.status !== "cancelled"),
          now,
        )[0]
      : undefined;
  const tiles: StatTileProps[] = [
    {
      value: week,
      label: "Kommende",
      spoken: `${week} ${week === 1 ? "opplevelse" : "opplevelser"} de neste 7 dagene. Kalender`,
      href: "/workspace/calendar",
    },
    // Nobody waiting is no news: the tile goes, as its row did (0529).
    ...(waiting > 0
      ? [
          {
            value: waiting,
            label: "På venteliste",
            spoken: `${waiting} på venteliste i Mine annonser`,
            href: "/my-listings" as Href,
          },
        ]
      : []),
    {
      value: owned.length,
      label: owned.length === 1 ? "Lokasjon" : "Lokasjoner",
      spoken: `${owned.length} ${owned.length === 1 ? "lokasjon" : "lokasjoner"}. Lokasjoner`,
      href: "/workspace/locations",
    },
  ];
  return (
    <View className="gap-3">
      {/* «Neste» when nothing is on today and the next time stands in
          (walk 4 2026-12-25 #40: «I dag» headed «Neste: I morgen 19.00»). */}
      <Section title={next ? "Neste" : "I dag"}>
        {today.length === 0 && !next ? (
          <Text variant="label" weight="regular" tone="muted">
            Ingen opplevelser i dag.
          </Text>
        ) : (
          <Card padding="none" className="overflow-hidden">
            {today.map(({ exp, start }, i) => (
              <Fragment key={exp.id}>
                {i > 0 ? <Divider /> : null}
                <ListRow
                  icon="time-outline"
                  title={exp.title}
                  subtitle={clock(start)}
                  accessibilityLabel={`${clock(start)} · ${exp.title}`}
                  onPress={() => router.push(`/experience/${exp.id}` as Href)}
                />
              </Fragment>
            ))}
            {next ? (
              <ListRow
                icon="arrow-forward-circle-outline"
                title={next.title}
                subtitle={next.when}
                accessibilityLabel={`Neste: ${next.when} · ${next.title}`}
                onPress={() => router.push(`/experience/${next.id}` as Href)}
              />
            ) : null}
          </Card>
        )}
      </Section>
      <View className="flex-row gap-3">
        {tiles.map((t) => (
          <StatTile key={t.label} {...t} />
        ))}
      </View>
      {/* The one primary action (B-01); a new business gets it from Kom i
          gang's own step instead. */}
      {isNew ? null : (
        <Button
          variant="ink"
          icon="add"
          label="Legg til opplevelse"
          onPress={addExperience}
        />
      )}
    </View>
  );
}

type StatTileProps = {
  value: number;
  label: string;
  /** The whole tile for a screen reader, with where it leads. */
  spoken: string;
  href: Href;
};

function StatTile({ value, label, spoken, href }: StatTileProps) {
  return (
    <UIPressable
      className="flex-1"
      accessibilityRole="button"
      accessibilityLabel={spoken}
      onPress={() => router.push(href)}
      press="card"
      contentClassName={`${cardClass} flex-1 gap-1 p-3`}
    >
      <Text variant="h1">{String(value)}</Text>
      <Text variant="caption" tone="muted" numberOfLines={2}>
        {label}
      </Text>
    </UIPressable>
  );
}

const RANGES = ["Uke", "Måned", "Total"] as const;
type Range = (typeof RANGES)[number];
const STATS: Record<Range, [string, string][]> = {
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
// switch like the tiles above; all numbers are examples): one bar per day
// of the week, per week of the month (the last five of the earlier twelve)
// and per month over time, each named under its bar (B-10).
const BARS: Record<Range, number[]> = {
  Uke: [48, 62, 55, 70, 66, 81, 74],
  Måned: [74, 69, 80, 77, 88],
  Total: [20, 28, 35, 33, 46, 52, 58, 63, 71, 76, 84, 92],
};
const PERIOD: Record<Range, ChartPeriod> = {
  Uke: "day",
  Måned: "week",
  Total: "month",
};
const UNIT: Record<Range, string> = {
  Uke: "dag",
  Måned: "uke",
  Total: "måned",
};

// Analyse (B-10–B-13, after Stripe and Shopify Home): the period as a
// segmented control, Visninger as the one hero figure over its chart, the
// other three in a row of smaller tiles.
function WorkspaceAnalyticsContent() {
  const [range, setRange] = useState<Range>("Måned");
  const [hero, ...rest] = STATS[range];
  const bars = BARS[range];
  const labels = useMemo(
    () => chartPeriodLabels(PERIOD[range], bars.length),
    [range, bars.length],
  );
  const chartTitle = `Visninger per ${UNIT[range]}`;
  return (
    <Screen edges={["top"]}>
      <Header title="Analyse" />
      <ScrollView contentContainerClassName={pageBody.sections}>
        {/* One view at a time: a radio group (HIG review ACCOUNT-17, 0856),
            drawn as the period switch Stripe and Shopify use (B-11). */}
        <Segmented
          label="Periode"
          options={RANGES}
          index={RANGES.indexOf(range)}
          onChange={(i) => setRange(RANGES[i] ?? "Måned")}
        />
        {hero ? (
          <View className="gap-3">
            <View
              accessible
              accessibilityLabel={`${hero[1]}: ${hero[0]}`}
              className="gap-1"
            >
              <Text variant="label" tone="muted">
                {hero[1]}
              </Text>
              <Text variant="display">{hero[0]}</Text>
            </View>
            <View className="gap-2">
              <Text variant="caption" tone="muted">
                {chartTitle}
              </Text>
              <Chart
                values={bars}
                labels={labels}
                accessibilityLabel={`${chartTitle}: stolpediagram`}
              />
            </View>
          </View>
        ) : null}
        <View className="flex-row gap-3">
          {rest.map(([v, l]) => (
            <Card
              key={l}
              muted
              padding="compact"
              accessible
              accessibilityLabel={`${l}: ${v}`}
              className="flex-1 gap-1 border-0"
            >
              <Text variant="title">{v}</Text>
              <Text variant="caption" tone="muted" numberOfLines={2}>
                {l}
              </Text>
            </Card>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

// Kalender (B-14–B-17; restyled 2026-12-25 after the user's reference
// shot of an events app): the week strip, the picked day with ‹ ›, and that
// day's times on a sheet over the grey page, each with its photo, time,
// place and seats left. Every session counts (an Arrangement runs on each
// of its days), from `sessionsFor`. Rows open the experience; editing is
// the pen at the row's end; the header's «+» adds one.
type Slot = {
  exp: MockExperience;
  start: Date;
  end: Date;
  spotsLeft: number;
  first: boolean;
};

const timesLabel = (n: number) => `${n} ${n === 1 ? "tid" : "tider"}`;

function WorkspaceCalendarContent() {
  const today = useMemo(() => new Date(), []);
  const upcoming = useMemo(
    () => ownExperiences().filter((e) => e.status !== "cancelled"),
    [],
  );
  const byDay = useMemo(() => {
    const from = startOfDay(today).getTime();
    const m = new Map<string, Slot[]>();
    for (const exp of upcoming) {
      sessionsFor(exp, today).forEach((s, i) => {
        if (s.start.getTime() < from) return;
        const key = isoDay(s.start);
        const list = m.get(key) ?? [];
        list.push({ exp, ...s, first: i === 0 });
        m.set(key, list);
      });
    }
    for (const list of m.values())
      list.sort((x, y) => x.start.getTime() - y.start.getTime());
    return m;
  }, [upcoming, today]);
  // Opens on today, or on the next day with a time when today has none
  // (walk 4 2026-12-25 #36, as Mine planer's calendar).
  const [day, setDay] = useState(() => {
    if (byDay.has(isoDay(today))) return today;
    const firstKey = [...byDay.keys()].sort()[0];
    return (firstKey && byDay.get(firstKey)?.[0]?.start) || today;
  });
  const slots = byDay.get(isoDay(day)) ?? [];

  return (
    <Screen edges={["top"]} tone="muted">
      <Header
        title="Kalender"
        trailing={
          <IconButton
            icon="add"
            label="Legg til opplevelse"
            onPress={addExperience}
          />
        }
      />
      {upcoming.length === 0 ? (
        <CalendarSheet>
          {/* A way on from the empty list (controls review 2026-12-24,
              item 72): straight to the experience flow. */}
          <EmptyState
            icon="calendar-outline"
            title="Ingen kommende opplevelser"
            message="Opplevelser du legger til, vises her."
            actionLabel="Legg til en opplevelse"
            onAction={addExperience}
          />
        </CalendarSheet>
      ) : (
        <>
          <WeekStrip
            selected={day}
            today={today}
            minDay={today}
            photoFor={(iso) => byDay.get(iso)?.[0]?.exp.photos[0]}
            countFor={(iso) => byDay.get(iso)?.length ?? 0}
            countLabel={timesLabel}
            onSelect={setDay}
          />
          <CalendarSheet>
            <DayHeader
              day={day}
              today={today}
              minDay={today}
              onSelect={setDay}
            />
            <ScrollView contentContainerClassName="grow pb-8">
              {slots.length === 0 ? (
                <EmptyDay text="Ingenting denne dagen." />
              ) : null}
              {slots.map((slot) => (
                <WorkspaceSlotRow
                  key={`${slot.exp.id}-${slot.start.getTime()}`}
                  slot={slot}
                />
              ))}
            </ScrollView>
          </CalendarSheet>
        </>
      )}
    </Screen>
  );
}

function WorkspaceSlotRow({ slot }: { slot: Slot }) {
  const { exp, start, end, spotsLeft, first } = slot;
  const place = exp.placeId ? placeById(exp.placeId)?.name : undefined;
  const seats =
    spotsLeft > 0 ? `${spotsLeft} plasser igjen` : "ingen ledige plasser";
  // The faces belong to the next time: later times have no list yet.
  const going = first ? goingFor(exp.id) : undefined;
  return (
    <CalendarRow
      photo={exp.photos[0]}
      title={exp.title}
      meta={[
        { icon: "time-outline", text: timeRange(start, end) },
        ...(place ? [{ icon: "location-outline" as const, text: place }] : []),
        { icon: "people-outline", text: seats },
      ]}
      faces={going?.faces}
      going={going?.count}
      accessibilityLabel={`${exp.title}, ${timeRange(start, end)}${
        place ? `, ${place}` : ""
      }, ${seats}`}
      onPress={() => router.push(`/experience/${exp.id}` as Href)}
      trailing={
        // Editing is an icon at the row's end, not an underlined link
        // (B-15, X-03).
        <IconButton
          icon="create-outline"
          label={`Rediger ${exp.title}`}
          onPress={() =>
            router.navigate({
              pathname: "/add",
              params: { edit: exp.id, at: String(Date.now()) },
            })
          }
        />
      }
    />
  );
}

// Lokasjoner (B-18–B-20, after Airbnb Listings and Google Business
// Profile): one grouped list, each place with its photo; the row opens the
// place's page, its status badge opens Verifisering (PDF p7, the owner's own
// screen; user 2026-11-10: a business has one public profile). Another
// location comes from the header's «+».
function WorkspaceLocationsContent() {
  const owned = useOwnedBusinesses();
  return (
    <Screen edges={["top"]}>
      <Header
        title="Lokasjoner"
        trailing={
          // Another location runs the business wizard's place steps (0638):
          // it waits on verification like the first.
          <IconButton
            icon="add"
            label="Legg til lokasjon"
            onPress={() => router.push("/business-onboarding?add=1" as Href)}
          />
        }
      />
      <ScrollView contentContainerClassName={pageBody.list}>
        {/* layout review 2026-12-24: one card needs no count. */}
        {owned.length > 1 ? (
          <Text variant="caption" tone="muted">
            {`${owned.length} lokasjoner`}
          </Text>
        ) : null}
        <Card padding="none" className="overflow-hidden">
          {owned.map((b, i) => (
            <Fragment key={b.id}>
              {i > 0 ? <Divider /> : null}
              <LocationRow business={b} />
            </Fragment>
          ))}
        </Card>
      </ScrollView>
    </Screen>
  );
}

const THUMB = 56;
const THUMB_FILL = { width: "100%", height: "100%" } as const;

function LocationRow({ business: b }: { business: MockBusiness }) {
  const verified = useBusinessVerified(b);
  const place = placeById(b.placeId);
  const openPlace = () => router.push(`/place/${b.placeId}` as Href);
  return (
    <View className="flex-row gap-3 px-gutter py-3">
      {/* The photo opens the place too; the name below is the one target a
          screen reader meets. */}
      <UIPressable
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        onPress={openPlace}
        press="card"
        contentClassName="overflow-hidden rounded-sm bg-surfaceMuted"
        contentStyle={{ width: THUMB, height: THUMB }}
      >
        {place ? (
          <LoadingImage
            source={libThumb(coverForPlace(place))}
            contentFit="cover"
            accessible={false}
            style={THUMB_FILL}
          />
        ) : null}
      </UIPressable>
      <View className="flex-1 items-start gap-2">
        <UIPressable
          className="self-stretch"
          accessibilityRole="button"
          accessibilityLabel={`${b.name}, ${b.address}`}
          accessibilityHint="Åpner stedet"
          onPress={openPlace}
          press="card"
          contentClassName="gap-1"
        >
          {/* The name keeps the full width; the status sits under it
              (B-19). */}
          <Text variant="body" weight="semibold">
            {b.name}
          </Text>
          <Text variant="label" weight="regular" tone="muted">
            {b.address}
          </Text>
        </UIPressable>
        <UIPressable
          hitSlop={LINK_SLOP}
          accessibilityRole="button"
          accessibilityLabel={`Verifisering for ${b.name}: ${
            verified ? "verifisert" : "venter på verifisering"
          }`}
          onPress={() => router.push(`/workspace/verification/${b.id}` as Href)}
          press="small"
        >
          <Badge
            kind="status"
            label={verified ? "✓ Verifisert" : "Venter på verifisering"}
            tone={verified ? "success" : "warning"}
          />
        </UIPressable>
      </View>
    </View>
  );
}

// Account-only (review 2026-11-18, IJ2): a guest sees the lock.
export function WorkspaceHub({ tabRoot }: { tabRoot?: boolean } = {}) {
  return (
    <GuestPage
      title="Bedrift"
      illustration="guestShop"
      message="Logg inn for å se arbeidsflaten."
      action="se arbeidsflaten"
    >
      <WorkspaceHubContent tabRoot={tabRoot} />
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
