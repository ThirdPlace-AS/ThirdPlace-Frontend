import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, type Href } from "expo-router";
import { useMemo, useState } from "react";
import {
  Animated,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
} from "react-native";

import { planCountdown } from "@/components/CountdownChip";
import { Stars } from "@/components/reviews/ReviewCard";
import { GoingLine } from "@/components/GoingLine";
import {
  Header,
  Icon,
  IconButton,
  type IconButtonVariant,
  type IconName,
  ListRow,
  Pressable as UIPressable,
  Screen,
  Text,
  LINK_SLOP,
} from "@/components/ui";
import { LockedState } from "@/components/GuestPage";
import { AccountSheet } from "@/components/AccountSwitcher";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { tagIcon } from "@/components/swipe/SwipeCard";
import { experienceById, placeById, sessionsFor } from "@/fixtures";
import { useCreatedVersion } from "@/fixtures/created";
import { myHostedPublic } from "@/features/people/myHosted";
import {
  COVER_BAR_H,
  type CoverBarTone,
  CoverTopBar,
  useCoverInset,
} from "@/features/people/CoverTopBar";
import {
  PersonProfileBody,
  type PublicExperience,
} from "@/features/people/PersonProfileBody";
import { ownFollowsHref, ProfileCounts } from "@/features/people/ProfileCounts";
import { resetTo } from "@/lib/navigation";
import { HOSTING_NOTE, useMyPlans } from "@/lib/myPlans";
import { useViewer } from "@/lib/newAccount";
import { rememberSignInReturn } from "@/lib/signInReturn";
import { useProfileCounts } from "@/lib/following";
import {
  openComposer,
  useProfileStories,
} from "@/components/stories/StoryRows";
import { profileVitals } from "@/lib/profileVitals";
import { ME } from "@/lib/stories";
import {
  photoSource,
  publicMeta,
  publicName,
  useMyProfile,
  type MyProfile,
} from "@/lib/myProfile";
import { openProfileSteps, PROFILE_STEP_COUNT } from "@/lib/profileSteps";
import { useStarterSteps, type StarterStep } from "@/lib/starterSteps";
import { clock, dayLabel, monthShort, weekdayShort } from "@/lib/dates";
import { whenLabel } from "@/lib/whenLabel";
import { coverForPlace, libThumb } from "@/fixtures/images";
import {
  PagerPages,
  PagerTabBar,
  useTabPager,
} from "@/features/profile/ProfileTabPager";
import { media } from "@/theme/media";

type Tab = "experiences" | "hosting" | "places" | "reviews";
// Icons, as Instagram's profile tabs (user 2026-12-18): outline at rest,
// filled while open; the name stays for screen readers.
const TABS: { key: Tab; label: string; icon: IconName; iconOn: IconName }[] = [
  {
    key: "experiences",
    label: "Opplevelser",
    icon: "grid-outline",
    iconOn: "grid",
  },
  // What you host (user 2026-12-19: «The arranger section in the profile
  // should be moved into the tabs section»); was a photo rail under the
  // bio. A person page keeps its rail: it has no tabs.
  {
    key: "hosting",
    label: "Arrangerer",
    icon: "megaphone-outline",
    iconOn: "megaphone",
  },
  {
    key: "places",
    label: "Steder",
    icon: "location-outline",
    iconOn: "location",
  },
  {
    key: "reviews",
    label: "Anmeldelser",
    icon: "star-outline",
    iconOn: "star",
  },
];

// Profile, laid out per the design (PDF p12): header with name +
// age and bio, Følgere / Følger / Venner, interest chips, the "Veien til
// Skaper" card, and Opplevelser / Steder / Anmeldelser tabs. Settings sit
// behind the gear. Følgere / Følger / Venner are counted from the fixture
// follow lists and open them (PDF p13). BLOCKED_CONTRACT_GAP: no account,
// follow graph, review or creator-progression backend; everything is MOCK.
export default function ProfileScreen() {
  const { isGuest } = useGuestMode();
  const me = useMyProfile();
  // What you host; the subscription re-renders the tab (it stays mounted)
  // when you publish.
  useCreatedVersion();
  const hosted = myHostedPublic();
  const counts = useProfileCounts();
  const stories = useProfileStories(ME);
  const pager = useTabPager(TABS.length);
  // The page's scroll offset drives the cover's pull-down stretch.
  const [scrollY] = useState(() => new Animated.Value(0));
  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: true,
      }),
    [scrollY],
  );
  // The cover runs up behind the status bar and the bar row (@handle ·
  // •••), as on a person page (0888: «same size as other users profile»;
  // 0889: «Position the @ on the profile like the other users profile»).
  // The tab row sticks under that bar, so it keeps that much room above it.
  const coverInset = useCoverInset(true);

  if (isGuest) {
    return (
      <Screen edges={["top"]}>
        <ScrollView contentContainerClassName="grow gap-6 px-gutter pb-12">
          <Header
            title="Profil"
            size="large"
            inset={false}
            trailing={<SettingsButton variant="ghost" />}
          />
          <GuestProfile />
        </ScrollView>
      </Screen>
    );
  }

  const coverSource = photoSource(me.cover);
  return (
    <Screen edges={[]}>
      {/* Bytt konto: a long press on the Profil tab opens it (PR-08, 0526;
          the chip that also did is gone, user 2026-11-26). */}
      <AccountSheet />
      <Animated.ScrollView
        // Plain style: className on an animated component is dropped on a
        // cold start (CLAUDE.md).
        contentContainerStyle={PAGE_CONTENT}
        // The tab row stays at the top while the lists scroll (0861).
        stickyHeaderIndices={[1]}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        <View className="gap-6">
          {/* Your profile exactly as others see it (user 2026-12-18, 0860),
              laid out «Cover + overlap» (0861): the person page's body,
              with Rediger profil and the page's three icons over the
              cover. */}
          <PersonProfileBody
            name={publicName(me)}
            avatar={photoSource(me.avatar)}
            cover={coverSource}
            vitals={profileVitals(me)}
            socials={me.socials}
            {...stories}
            onAddStory={openComposer}
            bio={me.bio}
            interests={me.interests}
            // «Arrangerer» is a tab below (2026-12-19), not a rail here.
            hosted={NO_HOSTED}
            scrollY={scrollY}
            coverInset={coverInset}
            onPressCover={() => router.push("/profile/edit" as Href)}
            onOpenExperience={(eid) =>
              router.push(`/experience/${eid}` as Href)
            }
            counts={
              // Counted from the follow lists (src/lib/following.ts); each
              // opens its list (PDF p13). Others see theirs too (0870).
              <ProfileCounts
                {...counts}
                who="Du"
                onOpen={(t) => router.push(ownFollowsHref(t))}
              />
            }
          />

          <View className="gap-6 px-gutter">
            <ChecklistCard me={me} />
            <NextPlanCard />
          </View>
        </View>

        <View
          // The room for the top bar once the row sticks; see-through and
          // pulled up by the bar row's height, so before it sticks the gap
          // above the tabs is the status bar's, not 80 dp of empty band.
          pointerEvents="box-none"
          style={{ paddingTop: coverInset, marginTop: -COVER_BAR_H }}
        >
          {/* Full width, as Instagram's tab row. */}
          <View className="bg-background">
            <PagerTabBar tabs={TABS} pager={pager} />
          </View>
        </View>

        {/* The four lists side by side, swiped or tapped to (2026-12-19). */}
        <PagerPages pager={pager}>
          {[
            <ActivityList key="experiences" />,
            <HostingList key="hosting" hosted={hosted} />,
            <PlacesList key="places" />,
            <ReviewsList key="reviews" />,
          ]}
        </PagerPages>
      </Animated.ScrollView>
      {/* The status bar's backdrop once the cover has scrolled away. */}
      {/* The handle on top and the one menu button, as on a person page
          (0889); white over a photo, ink over the band, solid once the
          cover has scrolled away. */}
      <CoverTopBar
        scrollY={scrollY}
        photo={coverSource != null}
        bar={(tone) => (
          <>
            <Text
              variant="title"
              weight="semibold"
              tone={tone}
              numberOfLines={1}
              accessibilityRole="header"
              testID="profile-handle"
              className="flex-1 pl-2"
            >
              {publicMeta(me)}
            </Text>
            <SettingsButton variant="ghost" tone={tone} />
          </>
        )}
      />
    </Screen>
  );
}

const PAGE_CONTENT = { flexGrow: 1, paddingBottom: 48 } as const;

// Innstillinger, the one button on Profil's top (user 2026-12-18, 0870):
// Rediger profil, Mine planer and Lagret are its first rows. A dark disc
// over a photo, a raised one over the plain band, in the header for a guest.
// In Profil's top bar since 0889, plain like a person page's •••.
function SettingsButton({
  variant,
  tone,
}: {
  variant: IconButtonVariant;
  tone?: CoverBarTone;
}) {
  return (
    <IconButton
      // A «more» glyph (user 2026-12-19: «Make the hamburger menu into a more
      // icon»), the same ••• as on someone else's page; opens Innstillinger.
      icon="ellipsis-horizontal"
      label="Innstillinger"
      variant={variant}
      tone={tone}
      onPress={() => router.push("/settings" as Href)}
    />
  );
}

// Both go straight to their screen and land back on Profil (0641: the note
// asks for an account, so «Opprett konto» sits under Logg inn, no sheet in
// between).
function goToAuth(href: "/login" | "/register") {
  rememberSignInReturn();
  resetTo(href);
}

function GuestProfile() {
  // The same locked state as the pages a guest cannot open (0608–0610),
  // filling the tab below its header. The note is split at its first full
  // stop into the heading and the line under it (same words).
  return (
    <LockedState
      illustration="guestProfile"
      title="Du utforsker som gjest."
      message="Opprett en konto for å få en profil, lagre steder og bli med på opplevelser."
      onSignIn={() => goToAuth("/login")}
      onCreateAccount={() => goToAuth("/register")}
    />
  );
}

// One checklist at a time (review PR-06, 0524): «Kom i gang» while any of
// its three first steps is open, then "Fullfør profilen" (Phase 18) for the
// Rediger profil fields still empty. Both are gone once everything is done.
function ChecklistCard({ me }: { me: MyProfile }) {
  const starter = useStarterSteps();
  const startOpen = starter.filter((s) => !s.done);
  if (startOpen.length > 0) {
    return (
      <StepsCard
        title="Kom i gang"
        done={starter.length - startOpen.length}
        total={starter.length}
        rows={startOpen.map((s: StarterStep) => ({
          key: s.key,
          icon: s.icon,
          label: s.label,
          href: s.href,
        }))}
      />
    );
  }
  const open = openProfileSteps(me);
  if (open.length === 0) return null;
  return (
    <StepsCard
      title="Fullfør profilen"
      done={PROFILE_STEP_COUNT - open.length}
      total={PROFILE_STEP_COUNT}
      rows={open.map((s) => ({
        key: s.key,
        icon: s.icon,
        label: s.label,
        href: "/profile/edit" as Href,
      }))}
    />
  );
}

// One small row until tapped (user 2026-12-18, 0870: «smaller and not show
// everything before it's clicked on»): the title, how many are done and a
// thin bar; a tap opens the open steps under it, a second tap folds them.
function StepsCard({
  title,
  done,
  total,
  rows,
}: {
  title: string;
  done: number;
  total: number;
  rows: { key: string; icon: IconName; label: string; href: Href }[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <View className="rounded-md border border-line bg-surface">
      <UIPressable
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${done} av ${total} er på plass`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((o) => !o)}
        feedback="none"
        contentClassName="min-h-11 flex-row items-center gap-3 px-4 py-3"
      >
        <View className="flex-1 gap-2">
          <View className="flex-row items-center justify-between gap-2">
            <Text variant="label" weight="semibold" accessibilityRole="header">
              {title}
            </Text>
            <Text variant="caption" tone="muted">
              {done} av {total}
            </Text>
          </View>
          <View
            accessibilityRole="progressbar"
            accessibilityLabel={title}
            accessibilityValue={{ min: 0, max: total, now: done }}
            className="h-1 overflow-hidden rounded-full bg-surfaceMuted"
          >
            <View
              className="h-full rounded-full bg-ink"
              style={{ width: `${(done / total) * 100}%` }}
            />
          </View>
        </View>
        <Icon
          name={open ? "chevron-up" : "chevron-down"}
          size="sm"
          tone="muted"
        />
      </UIPressable>
      {open ? (
        <View className="border-t border-line px-2 pb-1">
          {rows.map((r) => (
            <ListRow
              key={r.key}
              icon={r.icon}
              title={r.label}
              onPress={() => router.push(r.href)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

// "Neste plan" (approved addition, 2026-11-06): the first upcoming plan from
// the same fixture Mine planer reads (no second attendance truth, spec §11),
// with its "when" label as written. Phase 16 (founder, after the section
// benchmark) adds the countdown chip from Mine planer; still no reminder copy.
function NextPlanCard() {
  // Mine planer's list, this session's joins included (J1).
  const next = useMyPlans().find((p) => p.state === "upcoming");
  const exp = next ? experienceById(next.experienceId) : undefined;
  if (!exp) return null;
  const now = new Date();
  const start = sessionsFor(exp, now).find(
    (s) => s.start.getTime() > now.getTime(),
  )?.start;
  const countdown = planCountdown(exp, now);
  const place = placeById(exp.placeId)?.name;
  // The stub carries the day, so the line says the time and the place.
  const time = start ? clock(start) : whenLabel(exp);
  const line = place ? `${time} · ${place}` : time;
  const spoken = [
    start ? `${dayLabel(start, now)} ${clock(start)}` : whenLabel(exp),
    place,
    countdown?.toLowerCase(),
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between">
        <Text variant="label" weight="semibold">
          Neste plan
        </Text>
        <UIPressable
          accessibilityRole="link"
          hitSlop={LINK_SLOP}
          onPress={() => router.push("/plans")}
        >
          <Text variant="label" weight="semibold" tone="ember">
            Alle planer
          </Text>
        </UIPressable>
      </View>
      {/* A ticket (user 2026-12-19: «the other ticket style option»): the
          day on a stub at the left, a perforated edge with a notch top and
          bottom, then the title, time and place, the countdown and the
          faces of who's going (the opted-in ones, src/lib/going.ts). */}
      <UIPressable
        testID="next-plan-card"
        accessibilityRole="button"
        accessibilityLabel={`Neste plan: ${exp.title}, ${spoken}`}
        onPress={() => router.push(`/experience/${exp.id}` as Href)}
        contentClassName="flex-row overflow-hidden rounded-md bg-surfaceMuted"
      >
        {start ? <TicketStub start={start} /> : null}
        <View className="flex-1 justify-center gap-1 p-4">
          <Text variant="title" weight="bold" numberOfLines={2}>
            {exp.title}
          </Text>
          <Text variant="label" tone="muted" numberOfLines={1}>
            {line}
          </Text>
          <View className="min-h-8 flex-row items-center justify-between gap-2 pt-1">
            {countdown ? (
              <Text variant="caption" weight="semibold" tone="ember">
                {countdown}
              </Text>
            ) : (
              <View />
            )}
            <GoingLine id={exp.id} part="faces" />
          </View>
        </View>
      </UIPressable>
    </View>
  );
}

// The ticket's stub: weekday, the day's number big, the month. Its right
// edge is the perforation: a dotted line with a notch cut top and bottom in
// the page's colour. Decorative for screen readers (the card says the day).
const STUB_W = 80;
const NOTCH = 16;
const PERF_DOTS = 9;
function TicketStub({ start }: { start: Date }) {
  return (
    <View
      testID="next-plan-stub"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      className="items-center justify-center py-4"
      style={{ width: STUB_W }}
    >
      <Text variant="caption" tone="muted">
        {weekdayShort(start)}
      </Text>
      <Text variant="h1" weight="bold">
        {start.getDate()}
      </Text>
      <Text variant="caption" tone="muted">
        {monthShort(start)}
      </Text>
      <View
        pointerEvents="none"
        className="absolute bottom-4 right-0 top-4 justify-between"
      >
        {Array.from({ length: PERF_DOTS }, (_, i) => (
          <View key={i} className="bg-line" style={styles.perfDot} />
        ))}
      </View>
      <View
        pointerEvents="none"
        className="absolute rounded-full bg-background"
        style={[styles.notch, { top: -NOTCH / 2 }]}
      />
      <View
        pointerEvents="none"
        className="absolute rounded-full bg-background"
        style={[styles.notch, { bottom: -NOTCH / 2 }]}
      />
    </View>
  );
}

// The tile icon names what the experience is (camera for a photo walk, cup for
// coffee), not the user's role in it. Broad tags only win when nothing more
// specific maps.
const BROAD_TAGS = new Set(["Sosialt", "Kultur", "Diskusjon"]);
function experienceIcon(tags: readonly string[]): IconName {
  const mapped = tags.filter((t) => tagIcon(t) !== "pricetag-outline");
  const pick = mapped.find((t) => !BROAD_TAGS.has(t)) ?? mapped[0];
  return pick ? tagIcon(pick) : "tp-experience";
}

// A new account has nothing here yet (0637): one plain line says so.
function EmptyLine({ text }: { text: string }) {
  return (
    <Text variant="label" tone="muted" className="px-gutter py-4 text-center">
      {text}
    </Text>
  );
}

type GridItem = {
  key: string;
  /** Where a tap goes. */
  href: Href;
  title: string;
  photo?: ImageSourcePropType;
  /** Shown when there is no photo (an experience you just made). */
  icon: IconName;
  meta: string;
  upcoming: boolean;
};

function ActivityList() {
  const { activity } = useViewer();
  // What is ahead comes first: published and joined this session or in the
  // account's plans (J1 + A4), then the history the account already has.
  const ahead = useMyPlans().filter(
    (p) =>
      p.state === "upcoming" &&
      !activity.some((a) => a.experienceId === p.experienceId),
  );
  if (activity.length === 0 && ahead.length === 0)
    return (
      <EmptyLine text="Opplevelser du blir med på eller arrangerer, vises her." />
    );
  const items: GridItem[] = [
    ...ahead.flatMap((p) => {
      const exp = experienceById(p.experienceId);
      return exp
        ? [
            {
              key: `plan-${exp.id}`,
              href: `/experience/${exp.id}` as Href,
              title: exp.title,
              photo: exp.photos[0],
              icon: experienceIcon(exp.tags),
              meta: `${p.note === HOSTING_NOTE ? "Arrangerer" : "Påmeldt"} · ${exp.when}`,
              upcoming: true,
            },
          ]
        : [];
    }),
    ...activity.flatMap((a) => {
      const exp = experienceById(a.experienceId);
      return exp
        ? [
            {
              key: a.experienceId,
              href: `/experience/${exp.id}` as Href,
              title: exp.title,
              photo: exp.photos[0],
              icon: experienceIcon(exp.tags),
              meta: `${a.role} · ${a.meta}`,
              upcoming: false,
            },
          ]
        : [];
    }),
  ];
  return <PhotoGrid items={items} />;
}

const NO_HOSTED: PublicExperience[] = [];

// «Arrangerer»: everything you host, in the same grid, newest plans first as
// `myHostedPublic` lists them.
function HostingList({ hosted }: { hosted: readonly PublicExperience[] }) {
  if (hosted.length === 0)
    return <EmptyLine text="Opplevelser du arrangerer, vises her." />;
  return (
    <PhotoGrid
      items={hosted.map((h) => ({
        key: `host-${h.id}`,
        href: `/experience/${h.id}` as Href,
        title: h.title,
        photo: h.photo as ImageSourcePropType | undefined,
        icon: "tp-experience",
        meta: `Arrangerer · ${h.when}`,
        upcoming: false,
      }))}
    />
  );
}

// Instagram's profile grid (user 2026-12-19: «Make the tabs content the same
// size as Instagram»): edge to edge, 2 px between tiles, square corners,
// 3:4 portrait tiles.
const GRID_GAP = 2;

// Three photos a row, as Instagram's profile grid (user 2026-12-18), for the
// two experience tabs; Steder and Anmeldelser have their own layout since
// 2026-12-19 («fits their content»). Each tile opens what it shows; what is
// ahead has a clock in its corner, and the title sits on the photo's foot.
function PhotoGrid({ items }: { items: readonly GridItem[] }) {
  const { width } = useWindowDimensions();
  // A hair under a third, so rounding never wraps the third tile.
  const tile = (width - 2 * GRID_GAP) / 3 - 0.1;
  return (
    <View className="flex-row flex-wrap" style={{ gap: GRID_GAP }}>
      {items.map((it) => (
        <UIPressable
          key={it.key}
          accessibilityRole="button"
          accessibilityLabel={`${it.title}, ${it.meta}`}
          onPress={() => router.push(it.href)}
          pressedScale={0.97}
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
          {it.upcoming ? (
            <View className="absolute right-1 top-1">
              <Icon name="time" size="sm" tone="onMedia" />
            </View>
          ) : null}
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

const styles = StyleSheet.create({
  notch: { width: NOTCH, height: NOTCH, right: -NOTCH / 2 },
  perfDot: { width: 2, height: 4 },
  thumb: { width: 56, height: 56 },
  thumbSmall: { width: 44, height: 44 },
  gridFade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "55%",
  },
});

// Steder as rows (user 2026-12-19: «displayed in a way that fits their
// content»): a place is its name, kind and when you were there, so each row
// shows the photo small with those two lines and opens the place.
function PlacesList() {
  const { visited } = useViewer();
  if (visited.length === 0)
    return <EmptyLine text="Steder du har vært på, vises her." />;
  return (
    <View testID="profile-places">
      {visited.flatMap((v) => {
        const place = placeById(v.placeId);
        return place
          ? [
              <ListRow
                key={`place-${v.placeId}`}
                title={place.name}
                subtitle={`${place.category} · ${v.when}`}
                subtitleTone="muted"
                accessibilityLabel={`${place.name}, ${place.category}, ${v.when}`}
                leading={
                  <Thumb source={libThumb(coverForPlace(place))} size="md" />
                }
                onPress={() => router.push(`/place/${place.id}` as Href)}
              />,
            ]
          : [];
      })}
    </View>
  );
}

// Anmeldelser as the reviews themselves (2026-12-19): the place small with
// its name, your stars and when, then what you wrote; a tap opens the
// place's reviews. One stop for a screen reader per review.
function ReviewsList() {
  const { reviews } = useViewer();
  if (reviews.length === 0)
    return <EmptyLine text="Anmeldelsene dine vises her." />;
  return (
    <View testID="profile-reviews" className="gap-6 px-gutter py-2">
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
                pressedScale={0.98}
                contentClassName="gap-2"
              >
                <View className="flex-row items-center gap-3">
                  <Thumb source={libThumb(coverForPlace(place))} size="sm" />
                  <View className="flex-1 gap-1">
                    <Text variant="label" weight="semibold" numberOfLines={1}>
                      {place.name}
                    </Text>
                    <View className="flex-row items-center gap-2">
                      <Stars rating={r.stars} decorative />
                      <Text variant="caption" tone="muted">
                        {r.when}
                      </Text>
                    </View>
                  </View>
                </View>
                <Text variant="body" numberOfLines={4}>
                  {r.text}
                </Text>
              </UIPressable>,
            ]
          : [];
      })}
    </View>
  );
}

// A place's photo, small and square with the inputs' corner.
function Thumb({
  source,
  size,
}: {
  source: ImageSourcePropType;
  size: "sm" | "md";
}) {
  return (
    <View className="overflow-hidden rounded-sm bg-surfaceMuted">
      <Image
        source={source}
        style={size === "md" ? styles.thumb : styles.thumbSmall}
        contentFit="cover"
        accessible={false}
      />
    </View>
  );
}
