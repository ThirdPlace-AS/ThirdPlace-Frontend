// Person page (/people/[id]), the one page per person (review 2026-11-18
// PR-10, 0528: a host's experiences show under «Arrangerer» here; /creator/[id]
// redirects here). /people/me is your own page as others see it, without
// Følg, Melding or the ••• menu. Laid out per PDF p13 ("other user"): photo,
// name, handle and area, bio, interest chips with the ones you share marked,
// "Offentlige opplevelser", then Følg + Melding. Rapporter and Blokker sit
// behind the ••• in the header. A page since Phase 12 H4c (content you read).
// BLOCKED_CONTRACT_GAP: no person entity, follow or messaging backend.
// Following is the shared in-memory store; Melding opens the direct message
// with this person or starts an empty one (src/fixtures/created.ts); guests
// get the sign-in prompt.
import { router, useLocalSearchParams, type Href } from "expo-router";
import { GuestPage } from "@/components/GuestPage";
import { useMemo, useState } from "react";
import { Animated, ScrollView, View } from "react-native";

import { BlockSheet, ReportSheet } from "@/components/actions/ActionSheets";
import { SignInPrompt } from "@/components/SignInPrompt";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import {
  Badge,
  EmptyState,
  FollowButton,
  BACK_ICON,
  Divider,
  Header,
  IconButton,
  Text,
  ListRow,
  Screen,
  Button,
  Sheet,
} from "@/components/ui";
import { experiencesHostedBy, people } from "@/fixtures";
import { whenLabel } from "@/lib/whenLabel";
import { directChatFor } from "@/fixtures/created";
import { libImage } from "@/fixtures/images";
import {
  isFollower,
  removeFollower,
  toggleFollow,
  useFollowing,
  usePersonCounts,
  useProfileCounts,
  useRemovedFollowers,
} from "@/lib/following";
import { setBlocked, useBlocked } from "@/lib/blocked";
import { showToast, showToastAfterSheet } from "@/components/Toast";
import { followerRemovedToast } from "@/copy";
import {
  photoSource,
  publicMeta,
  publicName,
  useMyProfile,
} from "@/lib/myProfile";
import { viewer } from "@/lib/newAccount";
import { goBackOr } from "@/lib/navigation";

import { useProfileStories } from "@/components/stories/StoryRows";
import { profileVitals } from "@/lib/profileVitals";
import { ME } from "@/lib/stories";

import { myHostedPublic } from "./myHosted";
import { CoverTopBar, useCoverInset } from "./CoverTopBar";
import { PersonProfileBody } from "./PersonProfileBody";
import { ownFollowsHref, ProfileCounts, type FollowTab } from "./ProfileCounts";
import { presentation } from "@/theme";

// The body draws its cover edge to edge and keeps the gutter itself (0861).
const PROFILE_PAGE = "grow pb-12";
const PROFILE_PAGE_STYLE = { flexGrow: 1, paddingBottom: 48 } as const;

// Sheets close in 200 ms; the next one opens after that (one Modal at a time).
const SHEET_SWAP_MS = presentation.afterExit;

type SubSheet = "report" | "block";

export default function PersonScreen() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const person = people.find((p) => p.id === id);
  const following = useFollowing();
  const me = useMyProfile();
  const { isGuest } = useGuestMode();
  const [menu, setMenu] = useState(false);
  const [sub, setSub] = useState<SubSheet | null>(null);
  const [signIn, setSignIn] = useState<string | null>(null);
  // The page's scroll offset: the cover stretches by it and the bar over
  // the cover turns solid once it has scrolled away (0873).
  const [scrollY] = useState(() => new Animated.Value(0));
  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: true,
      }),
    [scrollY],
  );
  const coverInset = useCoverInset(true);
  const stories = useProfileStories(person?.id ?? "");
  const counts = usePersonCounts(person?.id ?? "");
  // Blocked from here or Blokkerte brukere (controls review 2026-12-24 item 20):
  // Følg and Melding give way to «Opphev blokkering».
  const blocked = useBlocked().some((e) => e.key === id && e.blocked);
  // «Fjern følger» while they follow you (item 88).
  useRemovedFollowers();

  // Your own page; a guest has none and gets the lock, not «Fant ikke
  // personen» (whole-app review 2026-12-19, Profil item 6).
  if (id === "me")
    return (
      <GuestPage
        title="Profil"
        message="Logg inn for å se profilen din."
        action="se profilen din"
      >
        <OwnPublicPage />
      </GuestPage>
    );

  if (!person) {
    return (
      <Screen edges={["top", "bottom"]}>
        <Header title="Profil" />
        <EmptyState
          icon="person-outline"
          title="Fant ikke personen"
          actionLabel="Til Oppdag folk"
          onAction={() => goBackOr("/people" as Href)}
        />
      </Screen>
    );
  }

  // Everything the person hosts (catalogue hosts run several, Phase 19).
  const hosted = experiencesHostedBy(person.id).map((e) => ({
    id: e.id,
    title: e.title,
    when: whenLabel(e),
    photo: e.photos[0],
  }));
  const isFollowing = following.has(person.id);
  const shared = new Set(
    person.interests.filter((i) => me.interests.includes(i)),
  );

  const openSub = (next: SubSheet) => {
    setMenu(false);
    // Reporting and blocking are personal (founder 2026-11-19 Q1): a guest
    // gets the sign-in sheet in their place, after the menu has closed.
    setTimeout(() => {
      if (isGuest) setSignIn(next === "report" ? "rapportere" : "blokkere");
      else setSub(next);
    }, SHEET_SWAP_MS);
  };

  const firstName = person.name.split(" ")[0] ?? person.name;
  const followsYou = isFollower(person.id);
  const unblock = (fromSheet = false) => {
    setBlocked(person.id, false);
    const toast = { title: `${firstName} er ikke lenger blokkert` };
    if (fromSheet) showToastAfterSheet(toast);
    else showToast(toast);
  };
  const dropFollower = () => {
    setMenu(false);
    removeFollower(person.id);
    showToastAfterSheet(followerRemovedToast(firstName));
  };

  const message = () => {
    if (isGuest) {
      setSignIn("sende meldinger");
      return;
    }
    router.push(`/chat/${directChatFor(person)}` as Href);
  };

  const photo = person.cover != null;
  return (
    <Screen edges={["bottom"]}>
      <Animated.ScrollView
        // Plain style: className on an animated component is dropped on a
        // cold start (CLAUDE.md).
        contentContainerStyle={PROFILE_PAGE_STYLE}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        <PersonProfileBody
          scrollY={scrollY}
          coverInset={coverInset}
          name={person.name}
          avatar={libImage(person.avatar)}
          cover={person.cover ? libImage(person.cover) : undefined}
          vitals={profileVitals(person)}
          socials={person.socials}
          {...stories}
          bio={person.bio}
          interests={person.interests}
          shared={shared}
          hosted={hosted}
          onOpenExperience={(eid) => router.push(`/experience/${eid}` as Href)}
          counts={
            <ProfileCounts
              {...counts}
              who={person.name.split(" ")[0] ?? person.name}
              onOpen={(t: FollowTab) =>
                router.push(`/people/${person.id}/follows?tab=${t}` as Href)
              }
            />
          }
          actions={
            blocked ? (
              <View className="flex-1 gap-2">
                <Badge kind="status" label="Blokkert" />
                <Button
                  label="Opphev blokkering"
                  variant="secondary"
                  size="sm"
                  onPress={() => unblock()}
                />
              </View>
            ) : (
              <>
                <View className="flex-1">
                  <FollowButton
                    following={isFollowing}
                    onPress={() =>
                      isGuest
                        ? setSignIn("følge folk")
                        : toggleFollow(person.id)
                    }
                    followLabel={
                      viewer().followerIds.includes(person.id)
                        ? "Følg tilbake"
                        : "Følg"
                    }
                    name={person.name}
                    size="md"
                    fullWidth
                  />
                </View>
                <View className="flex-1">
                  <Button
                    label="Melding"
                    variant="secondary"
                    size="sm"
                    onPress={message}
                  />
                </View>
              </>
            )
          }
        />
      </Animated.ScrollView>
      {/* The handle on top, the name once in the page (0870), as Instagram;
          over the cover, which runs up to the screen's top (0873). */}
      <CoverTopBar
        scrollY={scrollY}
        photo={photo}
        bar={(tone) => (
          <>
            <IconButton
              icon={BACK_ICON}
              label="Tilbake"
              tone={tone}
              onPress={() => goBackOr("/map")}
            />
            <Text
              variant="title"
              tone={tone}
              numberOfLines={1}
              accessibilityRole="header"
              className="flex-1"
            >
              {person.handle}
            </Text>
            <IconButton
              icon="ellipsis-horizontal"
              label="Mer"
              tone={tone}
              onPress={() => setMenu(true)}
            />
          </>
        )}
      />

      <Sheet visible={menu} onClose={() => setMenu(false)} title={person.name}>
        {/* One rule for every ••• menu (design audit 2026-12-25): bare
            icons; what removes or blocks (Fjern følger, Blokker) is red and
            last, under a line, as in Følgere and Varsler; Rapporter takes
            nothing away and stays ink, as on a story or an experience. */}
        <View>
          {blocked ? (
            <ListRow
              variant="sheet"
              icon="ban-outline"
              title="Opphev blokkering"
              chevron={false}
              onPress={() => {
                setMenu(false);
                unblock(true);
              }}
            />
          ) : null}
          <ListRow
            variant="sheet"
            icon="flag-outline"
            title="Rapporter"
            chevron={false}
            onPress={() => openSub("report")}
          />
          {(followsYou && !isGuest) || !blocked ? <Divider /> : null}
          {followsYou && !isGuest ? (
            <ListRow
              variant="sheet"
              icon="person-remove-outline"
              title="Fjern følger"
              danger
              chevron={false}
              onPress={dropFollower}
            />
          ) : null}
          {blocked ? null : (
            <ListRow
              variant="sheet"
              icon="ban-outline"
              title="Blokker"
              danger
              chevron={false}
              onPress={() => openSub("block")}
            />
          )}
        </View>
      </Sheet>
      {sub === "report" ? (
        <ReportSheet target={firstName} onClose={() => setSub(null)} />
      ) : null}
      {sub === "block" ? (
        <BlockSheet
          name={person.name}
          personId={person.id}
          onClose={() => setSub(null)}
        />
      ) : null}
      <SignInPrompt
        visible={signIn !== null}
        onClose={() => setSignIn(null)}
        action={signIn ?? ""}
      />
    </Screen>
  );
}

// Your own page as others see it (review PR-10, 0528): your saved profile in
// the visitor layout, nothing to follow or report. Profil shows the same
// body (user 2026-12-18, 0860); this route stays for links to /people/me.
function OwnPublicPage() {
  const me = useMyProfile();
  const stories = useProfileStories(ME);
  const counts = useProfileCounts();
  return (
    <Screen edges={["top", "bottom"]}>
      <Header title="Slik ser andre deg" />
      <ScrollView contentContainerClassName={PROFILE_PAGE}>
        <PersonProfileBody
          name={publicName(me)}
          photoName={me.name}
          avatar={photoSource(me.avatar)}
          cover={photoSource(me.cover)}
          meta={publicMeta(me)}
          vitals={profileVitals(me)}
          socials={me.socials}
          {...stories}
          counts={
            <ProfileCounts
              {...counts}
              who="Du"
              onOpen={(t) => router.push(ownFollowsHref(t))}
            />
          }
          bio={me.bio}
          interests={me.interests}
          hosted={myHostedPublic()}
          onOpenExperience={(eid) => router.push(`/experience/${eid}` as Href)}
        />
      </ScrollView>
    </Screen>
  );
}
