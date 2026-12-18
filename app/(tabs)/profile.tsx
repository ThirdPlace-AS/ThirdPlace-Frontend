import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { useMemo, useState } from "react";
import { Animated, ScrollView, View } from "react-native";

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

type Tab = "experiences" | "places" | "reviews";
const TABS: { key: Tab; label: string }[] = [
  { key: "experiences", label: "Opplevelser" },
  { key: "places", label: "Steder" },
  { key: "reviews", label: "Anmeldelser" },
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
              <View className="flex-row flex-wrap items-center gap-4">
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
  // Inline, as X and Instagram show them: the number, then its word.
  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? `${value} ${label}`}
      onPress={onPress}
      hitSlop={LINK_SLOP}
    >
      <Text variant="label" weight="semibold">
        {value}{" "}
        <Text variant="label" weight="regular" tone="muted">
          {label}
        </Text>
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
            accessibilityState={{ selected: active }}
            onPress={() => onChange(t.key)}
            feedback="none"
            className="flex-1"
            // A 44 pt tab with the line at its foot (HIG review, 0836).
            contentStyle={LINK_TARGET}
            contentClassName={`items-center pb-3 ${
              active ? "border-b-2 border-ink" : ""
            }`}
          >
            <Text
              variant="label"
              weight={active ? "semibold" : "medium"}
              tone={active ? "ink" : "muted"}
            >
              {t.label}
            </Text>
          </UIPressable>
        );
      })}
    </View>
  );
}

// Each row opens its page (HIG review ACCOUNT-30, 0856: they were cards
// that looked tappable and opened nothing).
function Row({
  icon,
  title,
  meta,
  onPress,
}: {
  icon: IconName;
  title: string;
  meta: string;
  onPress: () => void;
}) {
  return (
    <ListRow
      variant="card"
      title={title}
      subtitle={meta}
      onPress={onPress}
      leading={
        <View className="h-10 w-10 items-center justify-center rounded-sm bg-surfaceMuted">
          <Icon name={icon} size="md" tone="ink" />
        </View>
      }
    />
  );
}

// The row icon names what the experience is (camera for a photo walk, cup for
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
  return (
    <View className="gap-2">
      {ahead.map((p) => {
        const exp = experienceById(p.experienceId);
        if (!exp) return null;
        return (
          <Row
            key={`plan-${p.experienceId}`}
            icon={experienceIcon(exp.tags)}
            title={exp.title}
            meta={`${p.note === HOSTING_NOTE ? "Arrangerer" : "Påmeldt"} · ${exp.when}`}
            onPress={() => router.push(`/experience/${exp.id}` as Href)}
          />
        );
      })}
      {activity.map((a) => {
        const exp = experienceById(a.experienceId);
        if (!exp) return null;
        return (
          <Row
            key={a.experienceId}
            icon={experienceIcon(exp.tags)}
            title={exp.title}
            meta={`${a.role} · ${a.meta}`}
            onPress={() => router.push(`/experience/${exp.id}` as Href)}
          />
        );
      })}
    </View>
  );
}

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
