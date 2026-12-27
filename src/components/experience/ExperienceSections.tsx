// Experience page sections from the founder's reference video (Phase 12 H4b):
// "Hva dere skal gjøre" (steps → step carousel), "Ledige tider" (time
// cards → "Velg tidspunkt" sheet that drives the join card), "Hvor vi møtes"
// (map card + "Har du spørsmål?" → ask-host sheet), "Samtalen" (the
// experience's chat) and "Ting å vite" (rows → detail sheets). Every value
// comes from what the creator entered (MOCK fixtures); no policy is invented.
import { Image } from "expo-image";
import type { Href } from "expo-router";
import { useMemo, useState } from "react";
import {
  FlatList,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
// Rails in the map page sheet scroll with Gesture Handler: its pan gesture
// took the horizontal drag from the core ScrollView on Android (phone
// 2026-11-26).
import { ScrollView as RailScrollView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddToCalendarLink } from "@/components/AddToCalendarLink";
import { DirectionsButton } from "@/components/DirectionsButton";
import { useExperienceJoin } from "@/components/map/hooks/useExperienceJoin";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { SignInPrompt } from "@/components/SignInPrompt";
import { showToastAfterSheet } from "@/components/Toast";
import {
  LINK_SLOP,
  LINK_TARGET,
  Avatar,
  Card,
  Icon,
  IconButton,
  LoadingImage,
  Overlay,
  Pressable,
  Sheet,
  SheetActions,
  StatusBarStyle,
  Section,
  Text,
  type IconName,
  Button,
  useLargeText,
  useTitleWrap,
} from "@/components/ui";
import {
  ACCESSIBILITY_ICONS,
  CHAT_ACCESS_LABEL,
  placeById,
  sessionsFor,
  type MockChat,
  type MockExperience,
  type MockItineraryStep,
  type MockSession,
} from "@/fixtures";
import { chatMessagesFor } from "@/lib/chatThreads";
import { dayLabel, isoDay, shortSessionLabel, timeRange } from "@/lib/dates";
import { goingLabel } from "@/lib/going";
import { FaceStack } from "@/components/FaceStack";
import { MonthGrid } from "@/components/MonthGrid";
import { useGoing } from "@/components/map/hooks/useGoing";
import { env } from "@/lib/env";
import { isMember, joinChat, useJoinedChats } from "@/lib/joinedChats";
import { useScheme, media, presentation } from "@/theme";
import { membersLabel } from "@/lib/format";

import { useExperienceSession } from "./useExperienceSession";

// ── Hva dere skal gjøre ──────────────────────────────────────────────────

export function ItinerarySection({ exp }: { exp: MockExperience }) {
  const [open, setOpen] = useState<number | null>(null);
  const steps = exp.itinerary;
  if (steps.length === 0) return null;
  return (
    <Section
      size="large"
      // An Arrangement shows its steps as the program (Phase 19).
      title={exp.format === "event" ? "Program" : "Hva dere skal gjøre"}
    >
      <View>
        {steps.map((s, i) => (
          <Pressable
            key={s.title}
            accessibilityRole="button"
            accessibilityLabel={`Steg ${i + 1} av ${steps.length}: ${s.title}`}
            onPress={() => setOpen(i)}
            press="card"
            contentClassName="flex-row gap-4"
          >
            <View className="items-center">
              <LoadingImage
                thumb
                source={s.photo}
                contentFit="cover"
                style={{ width: 80, height: 80, borderRadius: 14 }}
              />
              {/* The thin line joining the steps, as in the reference. */}
              {i < steps.length - 1 ? (
                <View
                  className="w-px flex-1 bg-line"
                  style={{ minHeight: 20 }}
                />
              ) : null}
            </View>
            {/* Airbnb's steps: an 80 px photo, the title and text both
                14 px, the text muted, from the photo's top (Airbnb app,
                2026-11-29). */}
            <View className="flex-1 pb-6 pt-1">
              <Text variant="label" weight="medium">
                {s.title}
              </Text>
              <Text
                variant="label"
                weight="regular"
                tone="muted"
                numberOfLines={3}
              >
                {s.text}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
      <StepCarousel
        steps={steps}
        index={open}
        onClose={() => setOpen(null)}
        title={exp.format === "event" ? "Program" : "Hva dere skal gjøre"}
      />
    </Section>
  );
}

/** The steps as swipeable cards ("2 av 4"), opened at the tapped step. */
function StepCarousel({
  steps,
  index,
  onClose,
  title,
}: {
  steps: readonly MockItineraryStep[];
  index: number | null;
  onClose: () => void;
  title: string;
}) {
  const [shown, setShown] = useState(index ?? 0);
  if (index !== null && index !== shown) setShown(index);
  const dark = useScheme() === "dark";
  return (
    <Overlay
      visible={index !== null}
      onClose={onClose}
      enter="zoom"
      // The page stays in view, dimmed, behind the cards (Airbnb tap-through
      // 2026-11-26; it was a full-screen page of its own).
      backdrop={dark ? media.scrimStrong : media.scrim}
      statusBarTranslucent
      accessibilityLabel={title}
    >
      <StepCards steps={steps} start={shown} onClose={onClose} />
    </Overlay>
  );
}

function StepCards({
  steps,
  start,
  onClose,
}: {
  steps: readonly MockItineraryStep[];
  start: number;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const card = width - 48;
  const step = card + 12;
  const [current, setCurrent] = useState(start);
  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    setCurrent(Math.round(e.nativeEvent.contentOffset.x / step));
  return (
    // Below the dimmed page's top bar (PAGE_BAR_ROW, 52), so the counter and
    // ✕ do not sit on its title and buttons.
    <View className="flex-1" style={{ paddingTop: insets.top + 52 }}>
      <StatusBarStyle style="light" />
      <View className="flex-row items-center justify-between px-gutter py-2">
        <View className="w-9" />
        <Text variant="label" tone="onMedia">
          {`${current + 1} av ${steps.length}`}
        </Text>
        <IconButton
          icon="close"
          label="Lukk"
          variant="mediaSubtle"
          onPress={onClose}
        />
      </View>
      <FlatList
        data={steps as MockItineraryStep[]}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        initialScrollIndex={Math.min(start, steps.length - 1)}
        getItemLayout={(_, i) => ({ length: step, offset: step * i, index: i })}
        onMomentumScrollEnd={onEnd}
        contentContainerStyle={{ paddingHorizontal: 24, gap: 12 }}
        keyExtractor={(s) => s.title}
        renderItem={({ item, index: i }) => (
          <View
            // Hug the content (a horizontal list stretches items to its height).
            style={{ width: card, alignSelf: "flex-start" }}
            className="mt-2 overflow-hidden rounded-lg border border-line bg-surface"
            accessible
            accessibilityLabel={`Steg ${i + 1} av ${steps.length}: ${item.title}. ${item.text}`}
          >
            <LoadingImage
              source={item.photo}
              contentFit="cover"
              style={{ width: card, height: card }}
            />
            <View className="gap-2 p-6">
              <Text variant="h2">{item.title}</Text>
              <Text variant="body" tone="muted">
                {item.text}
              </Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

// ── Ledige tider (availability) ───────────────────────────────────────────

/** Sessions shown on the page and in the time sheet (stable per mount). */
export function useSessions(exp: MockExperience, count = 8) {
  const now = useMemo(() => new Date(), []);
  const sessions = useMemo(
    () => sessionsFor(exp, now, count),
    [exp, now, count],
  );
  return { now, sessions };
}

// One rule for a full time on the rail and in the sheet (controls review
// 2026-12-24, item 16): it can be picked, and says it goes to the waiting list.
export const placesLeft = (s: Pick<MockSession, "spotsLeft">) =>
  s.spotsLeft > 0
    ? `${s.spotsLeft} ${s.spotsLeft === 1 ? "plass" : "plasser"} igjen`
    : "Fullt · venteliste";

const joinStateOf = (exp: MockExperience) =>
  exp.status === "joined" ? ("joined" as const) : ("none" as const);

/**
 * «Velg tidspunkt» with one rule wherever a time is picked (the rail, «Se
 * alle tider», the join card's time): before you are in, a pick just
 * chooses the time; once you are in or on the waiting list, a different
 * time asks «Bytte tid?» first (controls review 2026-12-24, item 4). Joined: the
 * place moves to the new time, or to its waiting list when that time is
 * full. Waiting list: you leave it and the new time is picked, to join
 * from the card.
 */
export function SessionPicker({
  exp,
  sessions,
  now,
  visible,
  initial,
  onClose,
}: {
  exp: MockExperience;
  sessions: readonly MockSession[];
  now: Date;
  visible: boolean;
  initial: string | null;
  onClose: () => void;
}) {
  const [chosenId, choose] = useExperienceSession(exp.id);
  const [user, setUser] = useExperienceJoin(exp.id, joinStateOf(exp));
  const [pending, setPending] = useState<MockSession | null>(null);
  const current = sessions.find((s) => s.id === chosenId) ?? sessions[0];
  const currentWhen = current ? shortSessionLabel(current.start, now) : "";
  const pendingWhen = pending ? shortSessionLabel(pending.start, now) : "";
  const pendingFull = (pending?.spotsLeft ?? 1) <= 0;
  const question =
    user === "waitlisted"
      ? `Du står på venteliste ${currentWhen}. Bytter du, går du ut av ventelisten og kan bli med ${pendingWhen} i stedet.`
      : pendingFull
        ? `Du er med ${currentWhen}. ${pendingWhen} er fullt, så du står på venteliste der i stedet.`
        : `Du er med ${currentWhen}. Vil du bytte til ${pendingWhen}?`;
  return (
    <>
      <SessionSheet
        exp={exp}
        sessions={sessions}
        now={now}
        visible={visible}
        initial={initial}
        onClose={onClose}
        onPick={(id) => {
          const next = sessions.find((s) => s.id === id);
          onClose();
          if (user === "none" || !next || next.id === current?.id) {
            choose(id);
            return;
          }
          // One Modal at a time: the question opens once the sheet is gone.
          setTimeout(() => setPending(next), presentation.afterExit);
        }}
      />
      <Sheet
        visible={pending !== null}
        onClose={() => setPending(null)}
        title="Bytte tid?"
        description={question}
      >
        {(close) => (
          <SheetActions>
            <Button
              label={`Bytt til ${pendingWhen}`}
              variant="ink"
              onPress={() => {
                if (!pending) return;
                choose(pending.id);
                const when = pendingWhen;
                if (user === "waitlisted") setUser("none");
                else if (pendingFull) setUser("waitlisted");
                close();
                showToastAfterSheet({
                  title:
                    user === "waitlisted"
                      ? `Tiden er byttet til ${when}`
                      : pendingFull
                        ? `Du står på venteliste ${when}`
                        : `Du er med ${when}`,
                  icon: "checkmark-circle-outline",
                });
              }}
            />
            <Button
              label={`Behold ${currentWhen}`}
              variant="secondary"
              onPress={close}
            />
          </SheetActions>
        )}
      </Sheet>
    </>
  );
}

export function AvailabilitySection({ exp }: { exp: MockExperience }) {
  const { now, sessions } = useSessions(exp);
  const [chosenId] = useExperienceSession(exp.id);
  const [user] = useExperienceJoin(exp.id, joinStateOf(exp));
  const [sheetAt, setSheetAt] = useState<string | null>(null);
  const { isGuest } = useGuestMode();
  // The time you are in (or waiting for): the picked one, else the next.
  // A guest is in none.
  const yoursId =
    user === "none" || isGuest ? null : (chosenId ?? sessions[0]?.id);
  // Who is going belongs to the next time (the join card's «N skal»), so
  // only its card shows faces; later times keep their places left.
  const going = useGoing(exp.id);
  // «Onsdag 30. desember» runs past the 200 px card with Større tekst on, so
  // the day wraps to two lines there (emulator walk 2026-12-27, 1127).
  const dayWrap = useTitleWrap();
  if (sessions.length === 0) return null;
  return (
    <Section
      size="large"
      title="Ledige tider"
      // No duration (layout review 2026-12-24: shown once, in its row).
      subtitle={
        exp.format === "event"
          ? (exp.days ?? 1) > 1
            ? `${exp.days} dager`
            : "Én dag"
          : exp.repeat
      }
    >
      <RailScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={212}
        decelerationRate="fast"
        contentContainerStyle={{ gap: 12 }}
      >
        {sessions.slice(0, 4).map((s, i) => {
          const on = s.id === chosenId;
          const social = i === 0 && going.count > 0;
          // The joined time says so on its card (item 4).
          const yours =
            s.id === yoursId
              ? user === "joined"
                ? "Din tid"
                : "På venteliste"
              : null;
          return (
            <Pressable
              key={s.id}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${dayLabel(s.start, now)}, ${timeRange(s.start, s.end)}, ${yours ?? placesLeft(s)}${social ? `, ${goingLabel(going.count)}` : ""}`}
              onPress={() => setSheetAt(s.id)}
              style={{ width: 200 }}
              // Same height as the first card with its faces (phone walk
              // 2026-12-24: the others were 60 px shorter).
              fill
              contentClassName={`gap-1 rounded-md p-4 ${
                on ? "border-2 border-ink" : "border border-line"
              }`}
            >
              <Text variant="label" {...dayWrap}>
                {dayLabel(s.start, now)}
              </Text>
              <Text variant="label" weight="regular" tone="muted">
                {timeRange(s.start, s.end)}
              </Text>
              <Text
                variant="caption"
                tone={yours || s.spotsLeft <= 0 ? "ink" : "muted"}
                weight={yours || s.spotsLeft <= 0 ? "semibold" : "regular"}
              >
                {yours ?? placesLeft(s)}
              </Text>
              {social ? (
                <View className="mt-2 flex-row items-center">
                  <FaceStack faces={going.faces} count={going.count} />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </RailScrollView>
      <View className="flex-row flex-wrap items-center gap-x-6 gap-y-2">
        <Pressable
          accessibilityRole="button"
          onPress={() => setSheetAt(chosenId ?? sessions[0]?.id ?? null)}
          hitSlop={LINK_SLOP}
          feedback="dim"
          style={LINK_TARGET}
        >
          {/* The same 48 dp link box as «Legg til i kalender» beside it, so
              the two sit on one line (walk 2026-12-25: they were staggered). */}
          <Text variant="label">Se alle tider</Text>
        </Pressable>
        {/* Phase 16: the chosen time (or the next one) in the phone's
            calendar app; once you're in, «Du er med» has it (info walk C2). */}
        {user === "joined" && !isGuest ? null : (
          <AddToCalendarLink
            exp={exp}
            session={sessions.find((s) => s.id === chosenId) ?? sessions[0]}
          />
        )}
      </View>
      <SessionPicker
        exp={exp}
        sessions={sessions}
        now={now}
        visible={sheetAt !== null}
        initial={sheetAt}
        onClose={() => setSheetAt(null)}
      />
    </Section>
  );
}

/** "Velg tidspunkt": every upcoming time grouped by day; a full one can be
 *  picked for its waiting list (item 16). */
export function SessionSheet({
  exp,
  sessions,
  now,
  visible,
  initial,
  onClose,
  onPick,
}: {
  exp: MockExperience;
  sessions: readonly MockSession[];
  now: Date;
  visible: boolean;
  initial: string | null;
  onClose: () => void;
  onPick: (sessionId: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(initial);
  const [shown, setShown] = useState(visible);
  // A month with the days that have a time (Airbnb tap-through 2026-11-26:
  // its date picker is a calendar); a tap on a day narrows the list to it.
  const [month, setMonth] = useState<Date>(() => sessions[0]?.start ?? now);
  const [day, setDay] = useState<string | null>(null);
  if (visible !== shown) {
    setShown(visible);
    if (visible) {
      setDraft(initial);
      setDay(null);
      setMonth(sessions[0]?.start ?? now);
    }
  }
  const marked = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of sessions) {
      const k = isoDay(s.start);
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [sessions]);
  const days = useMemo(() => {
    const map = new Map<string, MockSession[]>();
    for (const s of sessions) {
      const k = dayLabel(s.start, now);
      map.set(k, [...(map.get(k) ?? []), s]);
    }
    return [...map.entries()];
  }, [sessions, now]);
  const picked = sessions.find((s) => s.id === draft) ?? null;
  const pickedDay = picked ? isoDay(picked.start) : null;
  const price = exp.priceNok ? `${exp.priceNok} kr per person` : "Gratis";
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Velg tidspunkt"
      fullHeight
    >
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-6 pb-4"
        showsVerticalScrollIndicator={false}
      >
        {marked.size > 1 ? (
          <MonthGrid
            bare
            disablePast
            month={month}
            marked={marked}
            // The picked time’s day is filled while no day narrows the
            // list, so today’s ring no longer reads as the pick (sheets
            // review 2026-12-24). A tap on that day narrows to it.
            selected={day ?? pickedDay}
            onSelect={(iso) => setDay(iso ?? (day ? null : pickedDay))}
            onMonthChange={(d) =>
              setMonth((m) => new Date(m.getFullYear(), m.getMonth() + d, 1))
            }
            today={now}
            countLabel={(n) => `${n} ${n === 1 ? "tid" : "tider"}`}
          />
        ) : null}
        {days
          .filter(([, list]) => !day || isoDay(list[0]!.start) === day)
          .map(([label, list]) => (
            <View key={label} className="gap-3">
              <Text variant="title" accessibilityRole="header">
                {label}
              </Text>
              {list.map((s) => {
                const full = s.spotsLeft <= 0;
                const on = s.id === draft;
                return (
                  <Pressable
                    key={s.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${label}, ${timeRange(s.start, s.end)}, ${placesLeft(s)}`}
                    onPress={() => setDraft(s.id)}
                    contentClassName={`flex-row items-center justify-between rounded-md p-4 ${
                      on ? "border-2 border-ink" : "border border-line"
                    }`}
                  >
                    {/* The price shows once, in the footer (sheets review
                        2026-12-24: it repeated on every row). */}
                    <Text variant="body" weight="semibold">
                      {timeRange(s.start, s.end)}
                    </Text>
                    <Text
                      variant="caption"
                      tone={full ? "ink" : "muted"}
                      weight={full ? "semibold" : "regular"}
                    >
                      {placesLeft(s)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
      </ScrollView>
      {/* Sticky footer, as in the reference: the picked time and "Velg". */}
      <View className="flex-row items-center gap-3 border-t border-line bg-background pt-3">
        <View className="flex-1 gap-1">
          <Text variant="label">
            {picked ? shortSessionLabel(picked.start, now) : "Velg en tid"}
          </Text>
          <Text variant="label" weight="regular" tone="muted">
            {price}
          </Text>
        </View>
        <View style={{ minWidth: 120 }}>
          <Button
            label="Velg"
            variant="ink"
            disabled={!picked}
            onPress={() => picked && onPick(picked.id)}
          />
        </View>
      </View>
    </Sheet>
  );
}

// ── Hvor vi møtes ────────────────────────────────────────────────────────

// The host is messaged from Om verten only (founder 2026-12-25, controls
// review: one way to message the host; the «Har du spørsmål?» row here is
// gone).
export function MeetingSection({
  exp,
  onShowOnMap,
}: {
  exp: MockExperience;
  onShowOnMap: () => void;
}) {
  const mp = exp.meetingPoint;
  return (
    <Section size="large" title="Hvor vi møtes">
      <AddressRow name={mp.name} address={mp.address} coord={mp.coord} />
      <MeetingMap coord={mp.coord} onShowOnMap={onShowOnMap} />
    </Section>
  );
}

/** Static map card (Mapbox Static Images with the public token; a calm
 *  placeholder without one) with our own pin, like the reference's map card.
 *  No second live map: the page sits in a sheet/Modal over the real map.
 *  A tap opens the map full screen with ✕ (Airbnb tap-through 2026-11-26:
 *  it used to leave for the map tab and drop the page). */
export function MeetingMap({
  coord,
  label = "Møtested",
  onShowOnMap,
}: {
  coord: [number, number];
  /** Pin label (experiences: "Møtested"; a place: its name). */
  label?: string;
  onShowOnMap: () => void;
}) {
  const { width } = useWindowDimensions();
  const w = Math.min(640, Math.round(width - 48));
  // As tall as wide, like the Airbnb app's meeting map (phone, 2026-11-29).
  const h = w;
  const uri = useStaticMap(coord, w, h, 14.5);
  const [full, setFull] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}. Åpne kartet`}
        onPress={() => setFull(true)}
        press="card"
        contentClassName="overflow-hidden rounded-lg border border-line bg-surfaceMuted"
        contentStyle={{ height: h }}
      >
        {uri ? (
          <>
            <Image
              source={{ uri }}
              contentFit="cover"
              cachePolicy="memory-disk"
              style={StyleSheet.absoluteFill}
              accessible={false}
            />
            <MapCredit />
          </>
        ) : (
          <View style={StyleSheet.absoluteFill} className="bg-surfaceMuted" />
        )}
        <View
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          className="items-center justify-center"
        >
          <MapPin label={label} />
        </View>
        <View className="absolute right-3 top-3" pointerEvents="none">
          <View className="h-8 w-8 items-center justify-center rounded-full bg-surface">
            <Icon name="expand-outline" size="md" tone="ink" />
          </View>
        </View>
      </Pressable>
      <MapFullScreen
        visible={full}
        coord={coord}
        label={label}
        onClose={() => setFull(false)}
        onShowOnMap={() => {
          setFull(false);
          // After the Overlay's exit, so no Modal is left over the map.
          setTimeout(onShowOnMap, presentation.afterExit);
        }}
      />
    </>
  );
}

/** Mapbox Static Images URL for a spot (null without the public token). */
function useStaticMap(
  coord: [number, number],
  w: number,
  h: number,
  zoom: number,
): string | null {
  const scheme = useScheme();
  const token = env.mapboxToken;
  const style = scheme === "dark" ? "dark-v11" : "light-v11";
  // The image's own credit box is light grey on either style (hard to read
  // on the dark map, walk 2026-12-25): `attribution=false` drops it and
  // `MapCredit` draws the same credit in the theme. The wordmark stays.
  return token
    ? `https://api.mapbox.com/styles/v1/mapbox/${style}/static/${coord[0]},${coord[1]},${zoom},0/${w}x${h}@2x?attribution=false&access_token=${token}`
    : null;
}

/** Mapbox's text credit over a static map (its terms ask for it whenever
 *  the image's own is turned off). */
function MapCredit({ bottom = 8 }: { bottom?: number }) {
  return (
    <View
      pointerEvents="none"
      className="absolute right-2 rounded-xs bg-surface/90 px-1"
      style={{ bottom }}
    >
      <Text variant="caption" tone="muted">
        © Mapbox © OpenStreetMap
      </Text>
    </View>
  );
}

function MapPin({ label }: { label: string }) {
  return (
    <>
      <View className="h-8 w-8 items-center justify-center rounded-full border-2 border-surface bg-ink">
        <View className="h-2 w-2 rounded-full bg-surface" />
      </View>
      <View className="mt-1 rounded-full bg-surface px-2 py-1">
        <Text variant="caption" weight="semibold" numberOfLines={1}>
          {label}
        </Text>
      </View>
    </>
  );
}

/** A name and its address beside «Veibeskrivelse» (Phase 16: the route in
 *  the phone's maps app). With larger text the button moves under the
 *  address so the address keeps the width (HIG review PHONE-14), and the
 *  address can be selected and copied (PAGES-18). */
export function AddressRow({
  name,
  address,
  coord,
}: {
  name: string;
  address: string;
  coord: readonly [number, number];
}) {
  const large = useLargeText();
  return (
    <View className={large ? "gap-3" : "flex-row items-start gap-3"}>
      <View className={large ? "gap-1" : "flex-1 gap-1"}>
        <Text variant="label">{name}</Text>
        <Text variant="label" weight="regular" tone="muted" selectable>
          {address}
        </Text>
      </View>
      <View className="self-start">
        <DirectionsButton coord={coord} name={name} />
      </View>
    </View>
  );
}

/** The meeting point's map over the whole screen: ✕ top right, the route in
 *  the phone's maps app and «Vis på kartet» (the app's own map) below. */
function MapFullScreen({
  visible,
  coord,
  label,
  onClose,
  onShowOnMap,
}: {
  visible: boolean;
  coord: [number, number];
  label: string;
  onClose: () => void;
  onShowOnMap: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Mapbox Static Images allows up to 1280 per side.
  const uri = useStaticMap(
    coord,
    Math.min(1280, Math.round(width)),
    Math.min(1280, Math.round(height)),
    15,
  );
  return (
    <Overlay
      visible={visible}
      onClose={onClose}
      enter="zoom"
      className="bg-surfaceMuted"
      statusBarTranslucent
      accessibilityLabel={`Kart: ${label}`}
    >
      <View className="flex-1">
        {uri ? (
          <>
            <Image
              source={{ uri }}
              contentFit="cover"
              cachePolicy="memory-disk"
              style={StyleSheet.absoluteFill}
              accessible={false}
            />
            <MapCredit bottom={insets.bottom + 4} />
          </>
        ) : null}
        <View
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          className="items-center justify-center"
        >
          <MapPin label={label} />
        </View>
        <View
          pointerEvents="box-none"
          className="absolute right-4"
          style={{ top: insets.top + 8 }}
        >
          <IconButton
            icon="close"
            label="Lukk"
            variant="floating"
            onPress={onClose}
          />
        </View>
        <View
          pointerEvents="box-none"
          className="absolute inset-x-0 flex-row justify-center gap-3 px-gutter"
          style={{ bottom: insets.bottom + 24 }}
        >
          <View className="flex-1">
            <DirectionsButton coord={coord} name={label} />
          </View>
          <View className="flex-1">
            <Button
              label="Vis på kartet"
              variant="outline"
              size="sm"
              onPress={onShowOnMap}
            />
          </View>
        </View>
      </View>
    </Overlay>
  );
}

// ── Samtalen ─────────────────────────────────────────────────────────────

export function ChatSection({
  chat,
  onNavigate,
  size = "large",
}: {
  /** The experience's or the place's chat (none: no section). */
  chat: MockChat | undefined;
  onNavigate: (href: Href) => void;
  /** The page's section size (the group page: "medium"). */
  size?: "medium" | "large";
}) {
  const joined = useJoinedChats();
  const { isGuest } = useGuestMode();
  const [prompt, setPrompt] = useState(false);
  if (!chat) return null;
  const member = isMember(chat, joined);
  const last = chatMessagesFor(chat.id).at(-1);
  const open = () => {
    if (!member) {
      if (isGuest) {
        setPrompt(true);
        return;
      }
      joinChat(chat.id);
    }
    onNavigate(`/chat/${chat.id}` as Href);
  };
  return (
    <Section size={size} title="Samtalen">
      <Card className="gap-3">
        <View className="flex-row items-center gap-3">
          <Avatar name={chat.name} icon="chatbubbles-outline" size="md" />
          <View className="flex-1">
            <Text variant="label" numberOfLines={1}>
              {chat.name}
            </Text>
            <Text variant="label" weight="regular" tone="muted">
              {/* Catalogue place and experience chats carry no count
                  (Phase 19): the access mode alone, never "0 medlemmer". */}
              {chat.members != null
                ? `${membersLabel(chat.members)} · ${CHAT_ACCESS_LABEL[chat.access]}`
                : CHAT_ACCESS_LABEL[chat.access]}
            </Text>
          </View>
        </View>
        {last ? (
          <Text variant="label" weight="regular" numberOfLines={2}>
            <Text variant="label">{`${last.author}: `}</Text>
            {last.text}
          </Text>
        ) : null}
        <Button
          label={member ? "Åpne samtalen" : "Bli med i samtalen"}
          // Outlined, joined or not: the page's floating card holds its one
          // primary («Bli med»; design audit 2026-12-25), and a grey fill on
          // the white card read as disabled (HIG review PHONE-23).
          variant="outline"
          onPress={open}
        />
      </Card>
      <SignInPrompt
        visible={prompt}
        onClose={() => setPrompt(false)}
        action="bli med i samtalen"
      />
    </Section>
  );
}

// ── Ting å vite ──────────────────────────────────────────────────────────

export type Know = {
  key: string;
  icon: IconName;
  title: string;
  summary: string;
  detail: { icon: IconName; text: string }[];
  /** The sheet adds to the row (a list, or facts the summary leaves out).
   *  Otherwise the row is plain text: a sheet that only repeats the row is
   *  a dead end (Airbnb tap-through 2026-11-26). */
  more?: boolean;
};

const ACCESS_TEXT: Record<MockExperience["access"], string> = {
  Alle: "Alle kan melde seg på.",
  "Godkjennes av deg": "Verten godkjenner påmeldingene.",
  "Kun invitasjon": "Bare de som er invitert, kan bli med.",
};

/** The creator's choices behind "Ting å vite" (no rules beyond them). */
export function thingsToKnow(exp: MockExperience): Know[] {
  const place = placeById(exp.placeId);
  const a11y = place?.accessibility ?? exp.accessibility ?? [];
  const items: Know[] = [
    {
      key: "krav",
      icon: "people-outline",
      title: "Krav til deltakere",
      summary: `Fra 18 år. ${ACCESS_TEXT[exp.access]}`,
      detail: [
        {
          icon: "id-card-outline",
          text: "ThirdPlace er for deg som er 18 år eller eldre.",
        },
        { icon: "people-outline", text: ACCESS_TEXT[exp.access] },
      ],
    },
    {
      key: "aktivitet",
      icon: "pulse-outline",
      title: "Aktivitetsnivå",
      summary: `${exp.energy} aktivitetsnivå`,
      detail: [
        {
          icon: "pulse-outline",
          text: `Verten har satt aktivitetsnivået til ${exp.energy.toLowerCase()}.`,
        },
      ],
    },
    {
      key: "avbestilling",
      icon: "calendar-clear-outline",
      title: "Avbestilling",
      summary: exp.cancellation,
      detail: [
        {
          icon: "calendar-clear-outline",
          text: `Verten har valgt: ${exp.cancellation.toLowerCase()}.`,
        },
      ],
    },
    {
      key: "tilgjengelighet",
      icon: "accessibility-outline",
      title: "Tilgjengelighet",
      summary: a11y.length > 0 ? a11y.join(", ") : "Utendørs møtested",
      more: a11y.length > 1,
      detail:
        a11y.length > 0
          ? a11y.map((t) => ({
              icon: (ACCESSIBILITY_ICONS[t] ?? "checkmark-outline") as IconName,
              text: t,
            }))
          : [
              {
                icon: "leaf-outline",
                text: "Møtestedet er utendørs. Spør verten om tilrettelegging.",
              },
            ],
    },
  ];
  // Refund terms say nothing for a free experience (Add review 2026-12-15:
  // Legg til asks for them only when it costs money). A level the host left
  // open, and access facts with no place to take them from, are left out
  // rather than guessed (critique 2026-12-16).
  return items.filter(
    (k) =>
      !(k.key === "avbestilling" && !exp.priceNok) &&
      !(k.key === "aktivitet" && exp.energyUnset) &&
      !(k.key === "tilgjengelighet" && exp.accessUnknown),
  );
}

export function ThingsToKnowSection({ exp }: { exp: MockExperience }) {
  return <KnowSection items={thingsToKnow(exp)} />;
}

/** "Ting å vite": rows, each opening a short sheet when it has more to say
 *  (experiences and places). Its text is the page's fact rows' (InfoRow:
 *  label medium over label muted; design audit 2026-12-25). */
export function KnowSection({ items }: { items: Know[] }) {
  const [open, setOpen] = useState<Know | null>(null);
  return (
    <Section size="large" title="Ting å vite" rows>
      {items.map((k) =>
        k.more ? (
          <Pressable
            key={k.key}
            accessibilityRole="button"
            accessibilityLabel={`${k.title}, ${k.summary}`}
            onPress={() => setOpen(k)}
            press="card"
            contentClassName="flex-row items-center gap-4 py-3"
          >
            <Icon name={k.icon} size="xl" tone="ink" />
            <View className="flex-1 gap-1">
              <Text variant="label" weight="medium">
                {k.title}
              </Text>
              <Text
                variant="label"
                weight="regular"
                tone="muted"
                numberOfLines={2}
              >
                {k.summary}
              </Text>
            </View>
            <Icon name="chevron-forward" size="md" tone="muted" />
          </Pressable>
        ) : (
          <View
            key={k.key}
            accessible
            accessibilityLabel={`${k.title}, ${k.summary}`}
            className="flex-row items-center gap-4 py-3"
          >
            <Icon name={k.icon} size="xl" tone="ink" />
            <View className="flex-1 gap-1">
              <Text variant="label" weight="medium">
                {k.title}
              </Text>
              <Text variant="label" weight="regular" tone="muted">
                {k.summary}
              </Text>
            </View>
          </View>
        ),
      )}
      <Sheet
        visible={open !== null}
        onClose={() => setOpen(null)}
        title={open?.title}
      >
        <View className="gap-4">
          {open?.detail.map((d) => (
            <View key={d.text} className="flex-row items-center gap-3">
              <Icon name={d.icon} size="lg" tone="ink" />
              <Text variant="body" className="flex-1">
                {d.text}
              </Text>
            </View>
          ))}
        </View>
      </Sheet>
    </Section>
  );
}
