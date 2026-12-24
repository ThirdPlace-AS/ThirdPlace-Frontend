import * as ExpoRouter from "expo-router";
import { router, type Href } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  ScrollView,
  View,
  type ScrollViewInstance,
} from "react-native";

import {
  Header,
  IconButton,
  type IconButtonVariant,
  type IconName,
  Screen,
  Text,
} from "@/components/ui";
import { LockedState } from "@/components/GuestPage";
import { AccountSheet } from "@/components/AccountSwitcher";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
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
} from "@/lib/myProfile";
import {
  PagerPages,
  PagerTabBar,
  useTabPager,
} from "@/features/profile/ProfileTabPager";

import { ChecklistCard, NextPlanCard } from "./ProfileCards";
import {
  ActivityList,
  HostingList,
  PlacesList,
  ReviewsList,
} from "./ProfileLists";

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

// A tap on the open Profil tab scrolls back to the top (controls review
// 2026-12-24, item 100). Read off the module: the tests' expo-router mocks leave
// it out.
const useScrollToTop: typeof ExpoRouter.useScrollToTop =
  ExpoRouter.useScrollToTop ?? (() => {});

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
  const pageRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(pageRef);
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

const NO_HOSTED: PublicExperience[] = [];
