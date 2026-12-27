import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, type Href } from "expo-router";
import { StyleSheet, useWindowDimensions, View } from "react-native";

import { MiniPin } from "@/components/map/MiniPin";
import { Stars } from "@/components/reviews/ReviewCard";
import {
  Badge,
  cardClass,
  EmptyState,
  Icon,
  type IconName,
  Pressable as UIPressable,
  Section,
  Text,
} from "@/components/ui";
import { tagIcon } from "@/components/swipe/SwipeCard";
import {
  experienceById,
  type MockExperience,
  placeById,
  sessionsFor,
} from "@/fixtures";
import { type PublicExperience } from "@/features/people/PersonProfileBody";
import { HOSTING_NOTE, useMyPlans } from "@/lib/myPlans";
import { useViewer } from "@/lib/newAccount";
import { clock, dayLabel, monthShort } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { pastSessionStart, whenLabel } from "@/lib/whenLabel";
import { coverForPlace, libThumb } from "@/fixtures/images";
import { gutterPx } from "@/theme";
import { media } from "@/theme/media";

import { styles, TicketStub } from "./ProfileCards";

import type { PhotoSource } from "@/fixtures/photoSource";
// The tile icon names what the experience is (camera for a photo walk, cup for
// coffee), not the user's role in it. Broad tags only win when nothing more
// specific maps.
const BROAD_TAGS = new Set(["Sosialt", "Kultur", "Diskusjon"]);

function experienceIcon(tags: readonly string[]): IconName {
  const mapped = tags.filter((t) => tagIcon(t) !== "pricetag-outline");
  const pick = mapped.find((t) => !BROAD_TAGS.has(t)) ?? mapped[0];
  return pick ? tagIcon(pick) : "tp-experience";
}

// A new account has nothing here yet (0637): the empty state says so, sized
// to its content under the profile's tabs.
function EmptyLine({ icon, text }: { icon: IconName; text: string }) {
  return <EmptyState fill={false} icon={icon} title={text} />;
}

// Each tab laid out for what it holds (user 2026-12-19: «Make each profile
// tab content be displayed in a more interesting way related to the context
// of the content»): plans ahead as tickets and the ones behind you as a
// photo wall, what you host as posters with their date, places as cards with
// their map pin, reviews as cards with the place's photo on top.

// The next start of an experience, if it has one ahead.
function nextStart(expId: string, now: Date): Date | undefined {
  const exp = experienceById(expId);
  return exp
    ? sessionsFor(exp, now).find((x) => x.start.getTime() > now.getTime())
        ?.start
    : undefined;
}

type Memory = {
  key: string;
  href: Href;
  title: string;
  photo?: PhotoSource;
  icon: IconName;
  /** «Arrangert» or «Deltok», on the tile's top left. */
  role: string;
  meta: string;
};

type Ticket = {
  key: string;
  href: Href;
  title: string;
  start?: Date;
  line: string;
  /** «Påmeldt» or «Arrangerer». */
  role: string;
};

/** «17. des.»: the session you went to, as a date (info walk D5: «lørdag»
 *  left open which Saturday), on the experience's own weekday. */
function pastDate(exp: MockExperience, daysAgo: number, now: Date): string {
  const d = pastSessionStart(exp, daysAgo, now);
  return `${d.getDate()}. ${monthShort(d)}`;
}

// Opplevelser: what is ahead as tickets (as Neste plan), then what you have
// been to as a wall of photos, each with how you took part.
export function ActivityList() {
  const { activity } = useViewer();
  const plans = useMyPlans();
  // What is ahead comes first: published and joined this session or in the
  // account's plans (J1 + A4), then the history the account already has.
  const upcoming = plans.filter(
    (p) =>
      p.state === "upcoming" &&
      !activity.some((a) => a.experienceId === p.experienceId),
  );
  // The first upcoming plan is the «Neste plan» card right above (layout
  // review 2026-12-24: shown once, there).
  const next = plans.find((p) => p.state === "upcoming");
  const ahead = upcoming.filter((p) => p.experienceId !== next?.experienceId);
  if (activity.length === 0 && upcoming.length === 0)
    return (
      <EmptyLine
        icon="tp-experience"
        text="Opplevelser du blir med på eller arrangerer, vises her."
      />
    );
  const now = new Date();
  const tickets: Ticket[] = ahead.flatMap((p) => {
    const exp = experienceById(p.experienceId);
    if (!exp) return [];
    const start = nextStart(exp.id, now);
    const place = placeById(exp.placeId)?.name;
    const time = start ? clock(start) : whenLabel(exp);
    return [
      {
        key: `plan-${exp.id}`,
        href: `/experience/${exp.id}` as Href,
        title: exp.title,
        start,
        line: place ? `${time} · ${place}` : time,
        role: p.note === HOSTING_NOTE ? "Arrangerer" : "Påmeldt",
      },
    ];
  });
  const memories: Memory[] = activity.flatMap((a) => {
    const exp = experienceById(a.experienceId);
    return exp
      ? [
          {
            key: a.experienceId,
            href: `/experience/${exp.id}` as Href,
            title: exp.title,
            photo: exp.photos[0],
            icon: experienceIcon(exp.tags),
            role: a.role,
            meta: pastDate(exp, a.daysAgo, now),
          },
        ]
      : [];
  });
  return (
    <View testID="profile-activity">
      {/* Sections of a tab root: title under the profile's h1 (1037). */}
      {tickets.length > 0 ? (
        <Section title="Kommende" className="px-gutter pt-4">
          <View className="gap-3">
            {tickets.map((t) => (
              <TicketRow key={t.key} ticket={t} now={now} />
            ))}
          </View>
        </Section>
      ) : null}
      {memories.length > 0 ? (
        <Section title="Tidligere" className="px-gutter pt-4">
          {/* The wall runs edge to edge under the heading. */}
          <View style={{ marginHorizontal: -gutterPx }}>
            <MemoryWall items={memories} />
          </View>
        </Section>
      ) : null}
    </View>
  );
}

// A plan ahead as a small ticket: the day on the stub, then the title, the
// time and place, and whether you are going or hosting.
function TicketRow({ ticket: t, now }: { ticket: Ticket; now: Date }) {
  const day = t.start ? `${dayLabel(t.start, now)} ` : "";
  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={`${t.title}, ${day}${t.line}, ${t.role}`}
      onPress={() => router.push(t.href)}
      press="card"
      contentClassName="flex-row overflow-hidden rounded-md bg-surfaceMuted"
    >
      {t.start ? (
        <TicketStub start={t.start} testID="plan-ticket-stub" />
      ) : null}
      <View className="flex-1 justify-center gap-1 px-4 py-3">
        <Text variant="title" numberOfLines={2}>
          {t.title}
        </Text>
        <Text variant="label" weight="regular" tone="muted" numberOfLines={1}>
          {t.line}
        </Text>
        <View className="flex-row pt-1">
          <Badge kind="status" label={t.role} />
        </View>
      </View>
    </UIPressable>
  );
}

// Instagram's profile grid (user 2026-12-19: «Make the tabs content the same
// size as Instagram»): edge to edge, 2 px between tiles, square corners,
// 3:4 portrait tiles; each with how you took part on its top left.
const GRID_GAP = 2;

function MemoryWall({ items }: { items: readonly Memory[] }) {
  const { width } = useWindowDimensions();
  // A hair under a third, so rounding never wraps the third tile.
  const tile = (width - 2 * GRID_GAP) / 3 - 0.1;
  return (
    <View className="flex-row flex-wrap" style={{ gap: GRID_GAP }}>
      {items.map((it) => (
        <UIPressable
          key={it.key}
          accessibilityRole="button"
          accessibilityLabel={`${it.title}, ${it.role}, ${it.meta}`}
          onPress={() => router.push(it.href)}
          contentClassName="overflow-hidden bg-surfaceMuted"
          contentStyle={{ width: tile, height: Math.round((tile * 4) / 3) }}
        >
          {it.photo ? (
            <Image
              source={it.photo}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              accessible={false}
            />
          ) : (
            <View className="flex-1 items-center justify-center pb-6">
              <Icon name={it.icon} size="md" tone="muted" />
            </View>
          )}
          <LinearGradient
            colors={GRID_FADE}
            style={styles.gridFade}
            pointerEvents="none"
          />
          {/* The scrim, not ink: ink turns white in dark mode, and the
              white words sat on a white pill. */}
          <View className="absolute left-1 top-1 flex-row items-center gap-1 rounded-full bg-scrim/60 px-2 py-1">
            <Icon
              name={it.role === "Arrangert" ? "flag" : "checkmark"}
              size="sm"
              tone="onMedia"
            />
            <Text variant="caption" weight="semibold" tone="onMedia">
              {it.role}
            </Text>
          </View>
          <View className="absolute inset-x-0 bottom-0 p-2">
            <Text
              variant="caption"
              weight="semibold"
              tone="onMedia"
              numberOfLines={2}
              // Break at a written hyphen, not mid-letter (0844).
              android_hyphenationFrequency="normal"
            >
              {it.title}
            </Text>
          </View>
        </UIPressable>
      ))}
    </View>
  );
}

const GRID_FADE = [media.statusFadeNight[1], media.statusFadeNight[0]] as const;

// Two cards a row inside the page's margins.
const CARD_GAP = 12;

function useCardWidth() {
  const { width } = useWindowDimensions();
  return Math.floor((width - 2 * gutterPx - CARD_GAP) / 2);
}

// «Arrangerer»: what you host as posters, two a row, the next date on the
// poster's corner as a calendar leaf; newest plans first as `myHostedPublic`
// lists them.
export function HostingList({
  hosted,
}: {
  hosted: readonly PublicExperience[];
}) {
  const w = useCardWidth();
  if (hosted.length === 0)
    return (
      <EmptyLine
        icon="flag-outline"
        text="Opplevelser du arrangerer, vises her."
      />
    );
  const now = new Date();
  return (
    <View
      testID="profile-hosting"
      className="flex-row flex-wrap px-gutter pt-4"
      style={{ columnGap: CARD_GAP, rowGap: 20 }}
    >
      {hosted.map((h) => {
        const exp = experienceById(h.id);
        const start = nextStart(h.id, now);
        const place = exp ? placeById(exp.placeId)?.name : undefined;
        const time = start ? clock(start) : h.when;
        const line = place ? `${time} · ${place}` : time;
        const day = start ? `${dayLabel(start, now)} ` : "";
        return (
          <UIPressable
            key={`host-${h.id}`}
            accessibilityRole="button"
            accessibilityLabel={`${h.title}, ${day}${line}`}
            onPress={() => router.push(`/experience/${h.id}` as Href)}
            contentClassName="gap-2"
            contentStyle={{ width: w }}
          >
            <View
              className="overflow-hidden rounded-md bg-surfaceMuted"
              style={{ width: w, height: Math.round((w * 5) / 4) }}
            >
              {h.photo ? (
                <Image
                  source={h.photo as PhotoSource}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  accessible={false}
                />
              ) : (
                <View className="flex-1 items-center justify-center">
                  <Icon name="tp-experience" size="lg" tone="muted" />
                </View>
              )}
              {start ? (
                <View className="absolute left-2 top-2 items-center rounded-sm bg-background px-2 py-1">
                  <Text variant="caption" weight="semibold" tone="ember">
                    {monthShort(start)}
                  </Text>
                  <Text variant="title" weight="bold">
                    {start.getDate()}
                  </Text>
                </View>
              ) : null}
            </View>
            <View className="gap-1">
              <Text variant="title" numberOfLines={2}>
                {h.title}
              </Text>
              <Text
                variant="label"
                weight="regular"
                tone="muted"
                numberOfLines={1}
              >
                {line}
              </Text>
            </View>
          </UIPressable>
        );
      })}
    </View>
  );
}

// Steder as cards, two a row (user 2026-12-19: «related to the context»): the
// place's photo with its map pin on the corner (the same pin as on the map),
// its name, and its kind with when you were there.
export function PlacesList() {
  const { visited } = useViewer();
  const w = useCardWidth();
  if (visited.length === 0)
    return (
      <EmptyLine
        icon="location-outline"
        text="Steder du har vært på, vises her."
      />
    );
  return (
    <View
      testID="profile-places"
      className="flex-row flex-wrap px-gutter pt-4"
      style={{ columnGap: CARD_GAP, rowGap: 20 }}
    >
      {visited.flatMap((v) => {
        const place = placeById(v.placeId);
        return place
          ? [
              <UIPressable
                key={`place-${v.placeId}`}
                accessibilityRole="button"
                accessibilityLabel={`${place.name}, ${place.category}, ${v.when}`}
                onPress={() => router.push(`/place/${place.id}` as Href)}
                contentClassName="gap-2"
                contentStyle={{ width: w }}
              >
                <View
                  className="overflow-hidden rounded-md bg-surfaceMuted"
                  style={{ width: w, height: w }}
                >
                  <Image
                    source={libThumb(coverForPlace(place))}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    accessible={false}
                  />
                  <View className="absolute bottom-2 left-2 rounded-full bg-background p-1">
                    <MiniPin target={{ kind: "place", id: place.id }} />
                  </View>
                </View>
                <View className="gap-1">
                  <Text variant="title" numberOfLines={1}>
                    {place.name}
                  </Text>
                  <Text
                    variant="label"
                    weight="regular"
                    tone="muted"
                    numberOfLines={1}
                  >
                    {`${place.category} · ${v.when}`}
                  </Text>
                </View>
              </UIPressable>,
            ]
          : [];
      })}
    </View>
  );
}

// Anmeldelser as cards (2026-12-19): the place's photo on top with its name
// on it, then your stars and when, then what you wrote; a tap opens the
// place's reviews. One stop for a screen reader per review.
export function ReviewsList() {
  const { reviews } = useViewer();
  if (reviews.length === 0)
    return (
      <EmptyLine icon="star-outline" text="Anmeldelsene dine vises her." />
    );
  return (
    <View testID="profile-reviews" className="gap-4 px-gutter pt-4">
      {reviews.flatMap((r) => {
        const place = placeById(r.placeId);
        return place
          ? [
              <UIPressable
                key={`review-${r.placeId}`}
                accessibilityRole="button"
                accessibilityLabel={`${place.name}, ${r.stars} av 5 stjerner, ${r.when}: ${r.text}`}
                onPress={() =>
                  router.push(`/place/${place.id}/reviews` as Href)
                }
                press="card"
                contentClassName={cn(
                  cardClass,
                  "overflow-hidden bg-surfaceMuted",
                )}
              >
                <View style={styles.reviewPhoto}>
                  <Image
                    source={libThumb(coverForPlace(place))}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    accessible={false}
                  />
                  <LinearGradient
                    colors={GRID_FADE}
                    style={styles.gridFade}
                    pointerEvents="none"
                  />
                  <View className="absolute inset-x-0 bottom-0 px-4 pb-3">
                    <Text variant="title" tone="onMedia" numberOfLines={1}>
                      {place.name}
                    </Text>
                    <Text
                      variant="label"
                      weight="regular"
                      tone="onMedia"
                      numberOfLines={1}
                    >
                      {place.category}
                    </Text>
                  </View>
                </View>
                <View className="gap-2 p-4">
                  <View className="flex-row items-center justify-between gap-2">
                    <Stars rating={r.stars} decorative />
                    <Text variant="caption" tone="muted">
                      {r.when}
                    </Text>
                  </View>
                  <Text variant="body" numberOfLines={4}>
                    {r.text}
                  </Text>
                </View>
              </UIPressable>,
            ]
          : [];
      })}
    </View>
  );
}
