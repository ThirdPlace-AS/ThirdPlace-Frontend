import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, type Href } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
} from "react-native";

import { planCountdown } from "@/components/CountdownChip";
import { MiniPin } from "@/components/map/MiniPin";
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
import { gutterPx } from "@/theme";
import { media } from "@/theme/media";

type Tab = "experiences" | "hosting" | "places" | "reviews";
// Icons, as Instagram's profile tabs (user 2026-12-18): outline at rest,
// filled while open; the name stays for screen readers. Each names what its
// list holds (user 2026-12-19: «use better icons»): a ticket for what you go
// to, a flag for what you host, a map for places, a star for reviews.
const TABS: { key: Tab; label: string; icon: IconName; iconOn: IconName }[] = [
  {
    key: "experiences",
    label: "Opplevelser",
    icon: "ticket-outline",
    iconOn: "ticket",
  },
  // What you host (user 2026-12-19: «The arranger section in the profile
  // should be moved into the tabs section»); was a photo rail under the
  // bio. A person page keeps its rail: it has no tabs.
  {
    key: "hosting",
    label: "Arrangerer",
    icon: "flag-outline",
    iconOn: "flag",
  },
  {
    key: "places",
    label: "Steder",
    icon: "map-outline",
    iconOn: "map",
  },
  {
    key: "reviews",
    label: "Anmeldelser",
    icon: "star-outline",
    iconOn: "star",
  },
];
const TAB_LABELS = TABS.map((t) => t.label);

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
  // when you publish. Built again only then, not on every scroll render.
  const createdVersion = useCreatedVersion();
  const hosted = useMemo(
    () => myHostedPublic(),
    // Rebuilt when something is created or your name changes: both feed
    // the list from outside React.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [createdVersion, me.name],
  );
  const counts = useProfileCounts();
  const stories = useProfileStories(ME);
  // The page's scroll offset drives the cover's pull-down stretch, the top
  // bar's backdrop and the lists riding down during a tab switch.
  const [scrollY] = useState(() => new Animated.Value(0));
  const pageY = useRef(0);
  const pageRef = useRef<ScrollView>(null);
  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: true,
      }),
    [scrollY],
  );
  // The offset in JS too, for the tab switch's landing below.
  useEffect(() => {
    const id = scrollY.addListener(({ value }) => {
      pageY.current = value;
    });
    return () => scrollY.removeListener(id);
  }, [scrollY]);
  // Where the tab row sticks, how tall it is stuck, and the page's height:
  // the room under the stuck row is the lists' least height.
  const [stick, setStick] = useState<{ y: number; h: number } | null>(null);
  const [viewH, setViewH] = useState(0);
  const stickRef = useRef<number | null>(null);
  // A switch made with the tabs stuck lands on the new list's top, as
  // Instagram does (2026-12-19: «make the switching between tabs work
  // perfectly»); the list already rode there during the switch.
  const onSettle = useCallback(() => {
    const at = stickRef.current;
    if (at != null && pageY.current > at)
      pageRef.current?.scrollTo({ y: at, animated: false });
  }, []);
  const pager = useTabPager(TABS.length, { onSettle, labels: TAB_LABELS });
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
        ref={pageRef}
        onLayout={(e) => setViewH(Math.round(e.nativeEvent.layout.height))}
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
            photoName={me.name}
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
          onLayout={(e) => {
            const { y, height } = e.nativeEvent.layout;
            const next = { y: Math.round(y), h: Math.round(height) };
            stickRef.current = next.y;
            setStick((old) =>
              old && old.y === next.y && old.h === next.h ? old : next,
            );
          }}
        >
          {/* Full width, as Instagram's tab row. */}
          <View className="bg-background">
            <PagerTabBar tabs={TABS} pager={pager} />
          </View>
        </View>

        {/* The four lists side by side, swiped or tapped to (2026-12-19). */}
        <PagerPages
          pager={pager}
          pageScrollY={scrollY}
          stickAt={stick?.y}
          minHeight={
            stick && viewH > 0 ? Math.max(0, viewH - stick.h) : undefined
          }
        >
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
              {publicMeta(me) || me.name}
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
function TicketStub({
  start,
  testID = "next-plan-stub",
}: {
  start: Date;
  testID?: string;
}) {
  return (
    <View
      testID={testID}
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

// A small heading inside a tab.
function TabHeading({ children }: { children: string }) {
  return (
    <Text
      variant="label"
      weight="semibold"
      accessibilityRole="header"
      className="px-gutter pb-2 pt-4"
    >
      {children}
    </Text>
  );
}

type Memory = {
  key: string;
  href: Href;
  title: string;
  photo?: ImageSourcePropType;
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

// Opplevelser: what is ahead as tickets (as Neste plan), then what you have
// been to as a wall of photos, each with how you took part.
function ActivityList() {
  const { activity } = useViewer();
  const plans = useMyPlans();
  // What is ahead comes first: published and joined this session or in the
  // account's plans (J1 + A4), then the history the account already has.
  const ahead = plans.filter(
    (p) =>
      p.state === "upcoming" &&
      !activity.some((a) => a.experienceId === p.experienceId),
  );
  if (activity.length === 0 && ahead.length === 0)
    return (
      <EmptyLine text="Opplevelser du blir med på eller arrangerer, vises her." />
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
            meta: a.meta,
          },
        ]
      : [];
  });
  return (
    <View testID="profile-activity">
      {tickets.length > 0 ? (
        <>
          <TabHeading>Kommende</TabHeading>
          <View className="gap-3 px-gutter">
            {tickets.map((t) => (
              <TicketRow key={t.key} ticket={t} now={now} />
            ))}
          </View>
        </>
      ) : null}
      {memories.length > 0 ? (
        <>
          <TabHeading>Tidligere</TabHeading>
          <MemoryWall items={memories} />
        </>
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
      pressedScale={0.98}
      contentClassName="flex-row overflow-hidden rounded-md bg-surfaceMuted"
    >
      {t.start ? (
        <TicketStub start={t.start} testID="plan-ticket-stub" />
      ) : null}
      <View className="flex-1 justify-center gap-1 px-4 py-3">
        <Text variant="label" weight="semibold" numberOfLines={2}>
          {t.title}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {t.line}
        </Text>
        <View className="flex-row pt-1">
          <View className="rounded-full bg-background px-2 py-1">
            <Text variant="caption" weight="semibold">
              {t.role}
            </Text>
          </View>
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
          <View className="absolute left-1 top-1 flex-row items-center gap-1 rounded-full bg-ink/60 px-2 py-1">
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

const NO_HOSTED: PublicExperience[] = [];

// «Arrangerer»: what you host as posters, two a row, the next date on the
// poster's corner as a calendar leaf; newest plans first as `myHostedPublic`
// lists them.
function HostingList({ hosted }: { hosted: readonly PublicExperience[] }) {
  const w = useCardWidth();
  if (hosted.length === 0)
    return <EmptyLine text="Opplevelser du arrangerer, vises her." />;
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
            pressedScale={0.97}
            contentClassName="gap-2"
            contentStyle={{ width: w }}
          >
            <View
              className="overflow-hidden rounded-md bg-surfaceMuted"
              style={{ width: w, height: Math.round((w * 5) / 4) }}
            >
              {h.photo ? (
                <Image
                  source={h.photo as ImageSourcePropType}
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
              <Text variant="label" weight="semibold" numberOfLines={2}>
                {h.title}
              </Text>
              <Text variant="caption" tone="muted" numberOfLines={1}>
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
function PlacesList() {
  const { visited } = useViewer();
  const w = useCardWidth();
  if (visited.length === 0)
    return <EmptyLine text="Steder du har vært på, vises her." />;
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
                pressedScale={0.97}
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
                  <Text variant="label" weight="semibold" numberOfLines={1}>
                    {place.name}
                  </Text>
                  <Text variant="caption" tone="muted" numberOfLines={1}>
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
function ReviewsList() {
  const { reviews } = useViewer();
  if (reviews.length === 0)
    return <EmptyLine text="Anmeldelsene dine vises her." />;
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
                pressedScale={0.98}
                contentClassName="overflow-hidden rounded-md bg-surfaceMuted"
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
                    <Text
                      variant="title"
                      weight="semibold"
                      tone="onMedia"
                      numberOfLines={1}
                    >
                      {place.name}
                    </Text>
                    <Text variant="caption" tone="onMedia" numberOfLines={1}>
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

const styles = StyleSheet.create({
  notch: { width: NOTCH, height: NOTCH, right: -NOTCH / 2 },
  perfDot: { width: 2, height: 4 },
  reviewPhoto: { height: 120 },
  gridFade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "55%",
  },
});
