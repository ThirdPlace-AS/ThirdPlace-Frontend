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

import { CountdownChip, planCountdown } from "@/components/CountdownChip";
import {
  LINK_TARGET,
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
import { experienceById, placeById } from "@/fixtures";
import { useCreatedVersion } from "@/fixtures/created";
import { myHostedPublic } from "@/features/people/myHosted";
import { PersonProfileBody } from "@/features/people/PersonProfileBody";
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
import { whenLabel } from "@/lib/whenLabel";
import { coverForPlace, libThumb, smallImage } from "@/fixtures/images";
import { gutterPx } from "@/theme";
import { media } from "@/theme/media";

type Tab = "experiences" | "places" | "reviews";
// Icons, as Instagram's profile tabs (user 2026-12-18): outline at rest,
// filled while open; the name stays for screen readers.
const TABS: { key: Tab; label: string; icon: IconName; iconOn: IconName }[] = [
  {
    key: "experiences",
    label: "Opplevelser",
    icon: "grid-outline",
    iconOn: "grid",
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
  const [tab, setTab] = useState<Tab>("experiences");
  // The page's scroll offset drives the cover's pull-down stretch.
  const [scrollY] = useState(() => new Animated.Value(0));
  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: true,
      }),
    [scrollY],
  );

  if (isGuest) {
    return (
      <Screen edges={["top"]}>
        <ScrollView contentContainerClassName="grow gap-6 px-gutter pb-12">
          <Header
            title="Profil"
            size="large"
            inset={false}
            trailing={<ProfileIcons variant="ghost" />}
          />
          <GuestProfile />
        </ScrollView>
      </Screen>
    );
  }

  const coverSource = photoSource(me.cover);
  return (
    <Screen edges={["top"]}>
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
            meta={publicMeta(me)}
            vitals={profileVitals(me)}
            {...stories}
            onAddStory={openComposer}
            bio={me.bio}
            interests={me.interests}
            hosted={hosted}
            scrollY={scrollY}
            onOpenExperience={(eid) =>
              router.push(`/experience/${eid}` as Href)
            }
            // Rediger profil as a pencil over the cover's top left (user
            // 2026-12-18, 0862), the page's three icons on its right.
            topLeft={
              <IconButton
                icon="create-outline"
                label="Rediger profil"
                variant={coverSource ? "media" : "floating"}
                onPress={() => router.push("/profile/edit" as Href)}
              />
            }
            topRight={
              <ProfileIcons variant={coverSource ? "media" : "floating"} />
            }
            counts={
              // Only you see these: counted from the follow lists
              // (src/lib/following.ts); each opens its list (PDF p13).
              <View className="flex-row items-end justify-around gap-2">
                <Stat
                  value={counts.followers}
                  label="følgere"
                  onPress={() => router.push("/profile/followers" as Href)}
                />
                <Stat
                  value={counts.following}
                  label="følger"
                  // "3 følger" is ambiguous read aloud (TalkBack pass, 0257).
                  spoken={`Du følger ${counts.following}`}
                  onPress={() =>
                    router.push("/profile/followers?tab=following" as Href)
                  }
                />
                <Stat
                  value={counts.friends}
                  label="venner"
                  onPress={() => router.push("/profile/friends" as Href)}
                />
              </View>
            }
          />

          <View className="gap-6 px-gutter">
            <ChecklistCard me={me} />
            <NextPlanCard />
          </View>
        </View>

        <View className="bg-background px-gutter pt-4">
          <TabBar tab={tab} onChange={setTab} />
        </View>

        <View className="px-gutter pt-4">
          {tab === "experiences" ? <ActivityList /> : null}
          {tab === "places" ? <PlacesList /> : null}
          {tab === "reviews" ? <ReviewsList /> : null}
        </View>
      </Animated.ScrollView>
    </Screen>
  );
}

const PAGE_CONTENT = { flexGrow: 1, paddingBottom: 48 } as const;

// Mine planer, Lagret and Innstillinger: over the cover on your profile
// (0861; a dark disc over a photo, a raised one over the plain band), in
// the header for a guest.
function ProfileIcons({ variant }: { variant: IconButtonVariant }) {
  return (
    <>
      <IconButton
        icon="calendar-outline"
        label="Mine planer"
        variant={variant}
        onPress={() => router.push("/plans")}
      />
      <IconButton
        icon="bookmark-outline"
        label="Lagret"
        variant={variant}
        onPress={() => router.push("/saved")}
      />
      <IconButton
        icon="settings-outline"
        label="Innstillinger"
        variant={variant}
        onPress={() => router.push("/settings" as Href)}
      />
    </>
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

function Stat({
  value,
  label,
  spoken,
  onPress,
}: {
  value: number;
  label: string;
  /** What a screen reader says, when "<value> <label>" is unclear. */
  spoken?: string;
  onPress: () => void;
}) {
  // A column beside the photo, as Instagram shows them (user 2026-12-18:
  // "following and followers in a more interesting way"): the number big,
  // its word under it.
  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? `${value} ${label}`}
      onPress={onPress}
      hitSlop={LINK_SLOP}
      contentClassName="min-h-11 items-center justify-center px-1"
    >
      <Text variant="title" weight="bold">
        {value}
      </Text>
      <Text variant="caption" tone="muted" numberOfLines={1}>
        {label}
      </Text>
    </UIPressable>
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
  return (
    <View className="gap-3 rounded-md border border-line bg-surface p-4">
      <View className="gap-1">
        <Text variant="body" weight="semibold" accessibilityRole="header">
          {title}
        </Text>
        <Text variant="caption" tone="muted">
          {done} av {total} er på plass
        </Text>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={title}
        accessibilityValue={{ min: 0, max: total, now: done }}
        className="h-1.5 overflow-hidden rounded-full bg-surfaceMuted"
      >
        <View
          className="h-full rounded-full bg-ink"
          style={{ width: `${(done / total) * 100}%` }}
        />
      </View>
      <View>
        {rows.map((r) => (
          <ListRow
            key={r.key}
            icon={r.icon}
            title={r.label}
            onPress={() => router.push(r.href)}
          />
        ))}
      </View>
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
  const countdown = planCountdown(exp);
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
      <ListRow
        variant="card"
        title={exp.title}
        subtitle={whenLabel(exp)}
        accessibilityLabel={`Neste plan: ${exp.title}, ${whenLabel(exp)}${
          countdown ? `, ${countdown.toLowerCase()}` : ""
        }`}
        leading={
          <Image
            source={smallImage(exp.photos[0])}
            contentFit="cover"
            style={{ height: 44, width: 44, borderRadius: 8 }}
            accessible={false}
          />
        }
        trailing={<CountdownChip exp={exp} />}
        onPress={() => router.push(`/experience/${exp.id}` as Href)}
      />
    </View>
  );
}

function TabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <View accessibilityRole="tablist" className="flex-row border-b border-line">
      {TABS.map((t) => {
        const active = t.key === tab;
        return (
          <UIPressable
            key={t.key}
            accessibilityRole="tab"
            accessibilityLabel={t.label}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(t.key)}
            feedback="none"
            className="flex-1"
            // A 44 pt tab with the line at its foot (HIG review, 0836).
            contentStyle={LINK_TARGET}
            contentClassName={`items-center justify-center pb-2 ${
              active ? "border-b-2 border-ink" : ""
            }`}
          >
            <Icon
              name={active ? t.iconOn : t.icon}
              size="md"
              tone={active ? "ink" : "muted"}
            />
          </UIPressable>
        );
      })}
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
    <Text variant="label" tone="muted" className="py-4 text-center">
      {text}
    </Text>
  );
}

type GridItem = {
  key: string;
  id: string;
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
              id: exp.id,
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
              id: exp.id,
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

const GRID_GAP = 4;

// Three photos a row, as Instagram's profile grid (user 2026-12-18): each
// opens its experience; what is ahead has a clock in its corner, and the
// title sits on the photo's foot.
function PhotoGrid({ items }: { items: readonly GridItem[] }) {
  const { width } = useWindowDimensions();
  const tile = Math.floor((width - 2 * gutterPx - 2 * GRID_GAP) / 3);
  return (
    <View className="flex-row flex-wrap" style={{ gap: GRID_GAP }}>
      {items.map((it) => (
        <UIPressable
          key={it.key}
          accessibilityRole="button"
          accessibilityLabel={`${it.title}, ${it.meta}`}
          onPress={() => router.push(`/experience/${it.id}` as Href)}
          pressedScale={0.97}
          contentClassName="overflow-hidden rounded-xs bg-surfaceMuted"
          contentStyle={{ width: tile, height: Math.round(tile * 1.25) }}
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
          <Text
            variant="caption"
            weight="semibold"
            tone="onMedia"
            numberOfLines={2}
            // Break at a written hyphen, not mid-letter (0844).
            android_hyphenationFrequency="normal"
            className="absolute inset-x-0 bottom-0 p-2"
          >
            {it.title}
          </Text>
        </UIPressable>
      ))}
    </View>
  );
}

const GRID_FADE = [media.statusFadeNight[1], media.statusFadeNight[0]] as const;

const styles = StyleSheet.create({
  gridFade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "55%",
  },
});

function PlacesList() {
  const { visited } = useViewer();
  if (visited.length === 0)
    return <EmptyLine text="Steder du har vært på, vises her." />;
  return (
    <View className="gap-2">
      {visited.map((v) => {
        const place = placeById(v.placeId);
        if (!place) return null;
        return (
          <ListRow
            key={v.placeId}
            variant="card"
            title={place.name}
            subtitle={`${place.category} · ${v.when}`}
            onPress={() => router.push(`/place/${place.id}` as Href)}
            leading={
              <Image
                source={libThumb(coverForPlace(place))}
                contentFit="cover"
                transition={150}
                style={{ height: 40, width: 40, borderRadius: 8 }}
                accessible={false}
              />
            }
          />
        );
      })}
    </View>
  );
}

function ReviewsList() {
  const { reviews } = useViewer();
  if (reviews.length === 0)
    return <EmptyLine text="Anmeldelsene dine vises her." />;
  return (
    <View className="gap-2">
      {reviews.map((r) => {
        const place = placeById(r.placeId);
        if (!place) return null;
        return (
          <View
            key={r.placeId}
            className="gap-1 rounded-md border border-line bg-surface p-3"
          >
            <View className="flex-row items-center justify-between">
              <Text variant="body" weight="semibold">
                {place.name}
              </Text>
              <Text variant="caption" tone="muted">
                {r.when}
              </Text>
            </View>
            <Text
              variant="caption"
              tone="ink"
              accessibilityLabel={`${r.stars} av 5 stjerner`}
            >
              {"★".repeat(r.stars)}
              {"☆".repeat(5 - r.stars)}
            </Text>
            <Text variant="label" weight="regular">
              {r.text}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
