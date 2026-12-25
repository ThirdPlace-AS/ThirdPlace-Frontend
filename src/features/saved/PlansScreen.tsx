import { type Href, router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, ScrollView, View } from "react-native";

import { RateSheet, SpotOfferSheet } from "@/components/actions/ActionSheets";
import {
  Button,
  Card,
  Chip,
  Header,
  IconButton,
  LoadingImage,
  pageBody,
  Pressable as UIPressable,
  Screen,
  Text,
} from "@/components/ui";
import { AddToCalendarLink } from "@/components/AddToCalendarLink";
import { QuickAction } from "@/components/QuickAction";
import { CountdownChip, planCountdown } from "@/components/CountdownChip";
import { EmptyState } from "@/components/states/StateView";
import {
  CalendarRow,
  CalendarSheet,
  DayHeader,
  EmptyDay,
  WeekStrip,
} from "@/components/calendar/WeekCalendar";
import { isoDay, timeRange } from "@/lib/dates";
import { goingFor, useShowMeAsAttendee } from "@/lib/going";
import { myRatingLabel, saveMyRating, useMyRatings } from "@/lib/myRatings";
import { joinChat } from "@/lib/joinedChats";
import { JOINED_NOTE, useMyPlans, WAITLIST_NOTE } from "@/lib/myPlans";
import {
  chatForExperience,
  experienceById,
  placeById,
  sessionsFor,
  type MockExperience,
  type MockPlanState,
} from "@/fixtures";
import { Illustration } from "@/components/illustrations/Illustration";
import { gutterPx } from "@/theme";
import { GuestPage } from "@/components/GuestPage";

const TABS: { key: MockPlanState; label: string }[] = [
  { key: "upcoming", label: "Kommende" },
  { key: "waitlisted", label: "Venteliste" },
  { key: "past", label: "Tidligere" },
  { key: "cancelled", label: "Avlyst" },
];

// A note that only repeats the open tab is left out (layout review
// 2026-12-24: shown once, in the tab); «Avlyst av verten» and «Du
// arrangerer» add a fact.
const TAB_NOTE: Partial<Record<MockPlanState, string>> = {
  upcoming: JOINED_NOTE,
  waitlisted: WAITLIST_NOTE,
  past: "Du deltok",
};

const EMPTY_TITLE: Record<MockPlanState, string> = {
  upcoming: "Ingen kommende planer",
  waitlisted: "Du står ikke på noen venteliste",
  past: "Ingen tidligere planer",
  cancelled: "Ingen avlyste planer",
};

function planMeta(when: string, plan: { state: MockPlanState; note: string }) {
  return plan.note === TAB_NOTE[plan.state] ? when : `${when} · ${plan.note}`;
}

// Mine planer — REQUIRED_V1 (master spec §11, REG §4): upcoming, past,
// cancelled and waitlisted plans. No PDF page of its own; it follows the
// Lagret layout (p14). BLOCKED_CONTRACT_GAP: there is no attendance or join
// lifecycle — the plans are fixture examples.
// The next time of a plan (the one its countdown and calendar link use).
function nextStart(exp: MockExperience, now: Date): Date | undefined {
  return sessionsFor(exp, now).find((s) => s.start.getTime() > now.getTime())
    ?.start;
}

export default function PlansScreen() {
  return (
    <GuestPage
      title="Mine planer"
      illustration="emptyPlans"
      message="Logg inn for å se planene dine."
      action="se planene dine"
    >
      <PlansContent />
    </GuestPage>
  );
}

function PlansContent() {
  const [tab, setTab] = useState<MockPlanState>("upcoming");
  // Phase 18 (screen benchmark: Google Calendar, Apple Calendar), restyled
  // 2026-12-25 after the user's reference shot: upcoming plans as a week
  // strip and one day at a time on a sheet (WeekCalendar).
  const [view, setView] = useState<"list" | "month">("list");
  const [now] = useState(() => new Date());
  const [day, setDay] = useState(now);
  const showMe = useShowMeAsAttendee();
  // The account's plans with this session's joins and published experiences
  // (J1 + A4, phone review 2026-12-15).
  const plans = useMyPlans();
  // Upcoming plans by the day of their next time, earliest first.
  const byDay = useMemo(() => {
    const m = new Map<string, { exp: MockExperience; start: Date }[]>();
    for (const p of plans) {
      if (p.state !== "upcoming") continue;
      const exp = experienceById(p.experienceId);
      const start = exp ? nextStart(exp, now) : undefined;
      if (!exp || !start) continue;
      const key = isoDay(start);
      m.set(key, [...(m.get(key) ?? []), { exp, start }]);
    }
    for (const list of m.values())
      list.sort((a, b) => a.start.getTime() - b.start.getTime());
    return m;
  }, [now, plans]);
  const monthView = tab === "upcoming" && view === "month";
  const rows = plans.filter((p) => p.state === tab);
  const dayPlans = byDay.get(isoDay(day)) ?? [];
  // Lifecycle sheets (PDF p24–p25), per plan state.
  const [sheet, setSheet] = useState<{
    kind: "rate" | "offer";
    title: string;
    id: string;
  } | null>(null);
  // Phase 18: a sent "Hvordan var det?" stays on its plan row.
  const myRatings = useMyRatings();

  const tabChips = (
    <>
      {/* One scrolling row (like the map chips) instead of a wrap that
          left "Avlyst" alone on a second line. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityRole="radiogroup"
        // -mx-gutter generates nothing for the custom token; bleed explicitly.
        style={{ marginHorizontal: -gutterPx }}
        contentContainerClassName="gap-2 px-gutter"
      >
        {TABS.map((t) => (
          <Chip
            key={t.key}
            label={t.label}
            size="sm"
            role="radio"
            selected={tab === t.key}
            onPress={() => {
              // A day picked under another tab or month narrows
              // nothing here (review 2026-12-19, Profil #23).
              setTab(t.key);
            }}
          />
        ))}
      </ScrollView>
    </>
  );

  return (
    <Screen edges={["top"]} tone={monthView ? "muted" : "default"}>
      {/* List or month (Phase 18) as one icon beside the title (user
          2026-12-18, 0863), on Kommende only. */}
      <Header
        title="Mine planer"
        size="page"
        trailing={
          tab === "upcoming" ? (
            <IconButton
              icon={view === "list" ? "calendar-outline" : "list-outline"}
              label={view === "list" ? "Vis som kalender" : "Vis som liste"}
              onPress={() => {
                setView((v) => (v === "list" ? "month" : "list"));
                setDay(now);
              }}
            />
          ) : undefined
        }
      />
      {monthView ? (
        <>
          <WeekStrip
            selected={day}
            today={now}
            minDay={now}
            photoFor={(iso) => byDay.get(iso)?.[0]?.exp.photos[0]}
            countFor={(iso) => byDay.get(iso)?.length ?? 0}
            countLabel={(n) => `${n} ${n === 1 ? "plan" : "planer"}`}
            onSelect={setDay}
          />
          <CalendarSheet>
            <DayHeader day={day} today={now} minDay={now} onSelect={setDay} />
            {/* The tabs sit on the sheet, as the reference's chips do: grey
                chips need the white under them. */}
            <View className="px-gutter pb-2">{tabChips}</View>
            <ScrollView contentContainerClassName="grow pb-8">
              {dayPlans.length === 0 ? (
                <EmptyDay text="Ingen planer denne dagen." />
              ) : null}
              {dayPlans.map(({ exp, start }) => {
                const end = new Date(
                  start.getTime() + exp.durationMin * 60_000,
                );
                const place = exp.placeId
                  ? placeById(exp.placeId)?.name
                  : undefined;
                const going = goingFor(exp.id, { joined: true, showMe });
                return (
                  <CalendarRow
                    key={exp.id}
                    photo={exp.photos[0]}
                    title={exp.title}
                    meta={[
                      { icon: "time-outline", text: timeRange(start, end) },
                      ...(place
                        ? [{ icon: "location-outline" as const, text: place }]
                        : []),
                    ]}
                    faces={going.faces}
                    going={going.count}
                    accessibilityLabel={`${exp.title}, ${timeRange(start, end)}${
                      place ? `, ${place}` : ""
                    }`}
                    onPress={() => router.push(`/experience/${exp.id}` as Href)}
                  />
                );
              })}
            </ScrollView>
          </CalendarSheet>
        </>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(p) => `${p.state}-${p.experienceId}`}
          contentContainerClassName={pageBody.blocks}
          ListHeaderComponent={<View className="gap-3 pb-2">{tabChips}</View>}
          ListEmptyComponent={
            <EmptyState
              icon="calendar-outline"
              illustration={<Illustration name="emptyPlans" />}
              // The title names the open tab, and the line under it shows
              // only on Kommende: «Opplevelser du blir med på dukker opp her»
              // under Avlyst read as if joining fills that tab.
              title={EMPTY_TITLE[tab]}
              message={
                tab === "upcoming"
                  ? "Opplevelser du blir med på dukker opp her."
                  : undefined
              }
              actionLabel="Utforsk kartet"
              onAction={() => router.navigate("/map")}
            />
          }
          renderItem={({ item }) => {
            const exp = experienceById(item.experienceId);
            if (!exp) return null;
            // Upcoming plans count down (Phase 16): "I morgen", "Om 4 dager".
            const countdown =
              item.state === "upcoming" ? planCountdown(exp) : null;
            const photo = exp.photos[0];
            const upcoming = item.state === "upcoming";
            return (
              // Upcoming plans as photo cards with the countdown on the photo
              // (user 2026-12-18, 0863: as Airbnb's Reiser and Luma); the
              // rest as rows with a small photo.
              <Card className="overflow-hidden" padding="none">
                {/* The photo, title and time open the experience page; the
                  plan actions below stay separate buttons. */}
                <UIPressable
                  accessibilityRole="link"
                  accessibilityLabel={`${exp.title}, ${exp.when}${
                    countdown ? `, ${countdown.toLowerCase()}` : ""
                  }`}
                  onPress={() => router.push(`/experience/${exp.id}` as Href)}
                  press="card"
                  contentClassName={
                    upcoming ? undefined : "flex-row items-center gap-3 p-3"
                  }
                >
                  {upcoming ? (
                    <>
                      <View
                        className="bg-surfaceMuted"
                        style={{ aspectRatio: 2 }}
                      >
                        {photo ? (
                          <LoadingImage
                            source={photo}
                            contentFit="cover"
                            transition={150}
                            accessible={false}
                            style={{ flex: 1 }}
                          />
                        ) : null}
                        <View className="absolute left-3 top-3">
                          <CountdownChip exp={exp} />
                        </View>
                      </View>
                      <View className="gap-1 px-4 pt-3">
                        <Text variant="title">{exp.title}</Text>
                        <Text variant="caption" tone="muted">
                          {planMeta(exp.when, item)}
                        </Text>
                      </View>
                    </>
                  ) : (
                    <>
                      <View className="h-16 w-16 overflow-hidden rounded-sm bg-surfaceMuted">
                        {photo ? (
                          <LoadingImage
                            source={photo}
                            contentFit="cover"
                            accessible={false}
                            style={{ flex: 1 }}
                          />
                        ) : null}
                      </View>
                      <View className="flex-1 gap-1">
                        <Text variant="title">{exp.title}</Text>
                        <Text variant="caption" tone="muted">
                          {planMeta(exp.when, item)}
                        </Text>
                      </View>
                    </>
                  )}
                </UIPressable>
                <View
                  className={upcoming ? "px-4 pb-4 pt-3" : "px-3 pb-3"}
                  style={upcoming ? undefined : ROW_ACTIONS}
                >
                  {item.state === "past" ? (
                    <View className="flex-row flex-wrap items-center gap-2">
                      {myRatings[exp.id] ? (
                        <Text
                          variant="caption"
                          weight="medium"
                          accessibilityLabel={`Din vurdering: ${myRatings[exp.id]!.stars} av 5 stjerner`}
                        >
                          Din vurdering: {myRatingLabel(myRatings[exp.id]!)}
                        </Text>
                      ) : (
                        <PlanAction
                          label="Vurder opplevelsen"
                          onPress={() =>
                            setSheet({
                              kind: "rate",
                              title: exp.title,
                              id: exp.id,
                            })
                          }
                        />
                      )}
                      <HelpAction id={exp.id} />
                    </View>
                  ) : item.state === "waitlisted" ? (
                    <PlanAction
                      label="Se venteliste-tilbud"
                      onPress={() =>
                        setSheet({
                          kind: "offer",
                          title: exp.title,
                          id: exp.id,
                        })
                      }
                    />
                  ) : null}
                  {item.state === "cancelled" ? (
                    <HelpAction id={exp.id} />
                  ) : null}
                  {/* PDF p25 "Del regningen" is hidden: split payments are a V1
                  non-goal in the spec (founder 2026-11-07, Phase 15). */}
                  {/* Approved addition (2026-11-06): a plan links to the example
                  chat pinned to its experience, where one exists. A link only:
                  joining does not grant chat membership (spec §12). */}
                  {item.state === "upcoming"
                    ? (() => {
                        const chat = chatForExperience(exp.id);
                        const now = new Date();
                        const next = sessionsFor(exp, now).find(
                          (s) => s.start.getTime() > now.getTime(),
                        );
                        return (
                          // Three equal tiles, icon over a word (0863, as
                          // Airbnb's trip card); the labels say the whole action.
                          <View className="flex-row gap-2">
                            {chat ? (
                              <QuickAction
                                icon="chatbubble-outline"
                                label="Samtale"
                                accessibilityLabel="Til samtalen"
                                onPress={() => {
                                  // Choosing it joins it (J2, spec §12).
                                  joinChat(chat.id);
                                  router.push(`/chat/${chat.id}` as Href);
                                }}
                              />
                            ) : null}
                            {/* Phase 16: the plan's next time in the phone's
                            calendar app. */}
                            <AddToCalendarLink
                              exp={exp}
                              session={next}
                              button
                            />
                            <QuickAction
                              icon="help-buoy-outline"
                              label="Hjelp"
                              accessibilityLabel="Få hjelp"
                              onPress={() => openHelp(exp.id)}
                            />
                          </View>
                        );
                      })()
                    : null}
                </View>
              </Card>
            );
          }}
        />
      )}
      {sheet?.kind === "rate" ? (
        <RateSheet
          title={sheet.title}
          onClose={() => setSheet(null)}
          onSent={(r) => saveMyRating(sheet.id, r)}
        />
      ) : null}
      {sheet?.kind === "offer" ? (
        <SpotOfferSheet title={sheet.title} onClose={() => setSheet(null)} />
      ) : null}
    </Screen>
  );
}

/** A row's actions start under its text: the 56 px photo, 12 gap, 12 padding. */
const ROW_ACTIONS = { paddingLeft: 80 };

// A card's own actions are small secondary buttons, not pink text links
// (design audit 2026-12-25; DESIGN_SYSTEM §4 «No underlined links inside
// rows or cards»).
function PlanAction({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Button
      label={label}
      variant="secondary"
      size="sm"
      fullWidth={false}
      onPress={onPress}
    />
  );
}

// Phase 18: help that starts from the plan (Uber, Amazon), with the
// experience filled in on the support form.
function openHelp(id: string) {
  router.push({ pathname: "/settings/support", params: { about: id } });
}

function HelpAction({ id }: { id: string }) {
  return <PlanAction label="Få hjelp" onPress={() => openHelp(id)} />;
}
