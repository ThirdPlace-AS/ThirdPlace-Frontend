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
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { BlockSheet, ReportSheet } from "@/components/actions/ActionSheets";
import { SignInPrompt } from "@/components/SignInPrompt";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import {
  EmptyState,
  FollowButton,
  Header,
  IconButton,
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
  toggleFollow,
  useFollowing,
  usePersonCounts,
  useProfileCounts,
} from "@/lib/following";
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
import { PersonProfileBody } from "./PersonProfileBody";
import { ownFollowsHref, ProfileCounts, type FollowTab } from "./ProfileCounts";

// The body draws its cover edge to edge and keeps the gutter itself (0861).
const PROFILE_PAGE = "grow pb-12";

// Sheets close in 200 ms; the next one opens after that (one Modal at a time).
const SHEET_SWAP_MS = 260;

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
  const stories = useProfileStories(person?.id ?? "");
  const counts = usePersonCounts(person?.id ?? "");

  if (id === "me" && !isGuest) return <OwnPublicPage />;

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

  const message = () => {
    if (isGuest) {
      setSignIn("sende meldinger");
      return;
    }
    router.push(`/chat/${directChatFor(person)}` as Href);
  };

  return (
    <Screen edges={["top", "bottom"]}>
      {/* The handle on top, the name once in the page (0870), as Instagram. */}
      <Header
        title={person.handle}
        trailing={
          <IconButton
            icon="ellipsis-horizontal"
            label="Mer"
            onPress={() => setMenu(true)}
          />
        }
      />
      <ScrollView contentContainerClassName={PROFILE_PAGE}>
        <PersonProfileBody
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
            <>
              <View className="flex-1">
                <FollowButton
                  following={isFollowing}
                  onPress={() =>
                    isGuest ? setSignIn("følge folk") : toggleFollow(person.id)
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
          }
        />
      </ScrollView>

      <Sheet visible={menu} onClose={() => setMenu(false)} title={person.name}>
        <ListRow
          icon="flag-outline"
          title="Rapporter"
          onPress={() => openSub("report")}
        />
        <ListRow
          icon="ban-outline"
          title="Blokker"
          onPress={() => openSub("block")}
        />
      </Sheet>
      {sub === "report" ? <ReportSheet onClose={() => setSub(null)} /> : null}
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
