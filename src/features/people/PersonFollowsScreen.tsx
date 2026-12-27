// Someone's Følgere / Følger / Venner (/people/[id]/follows?tab=…), opened
// from the counts beside their photo (user 2026-12-18, 0870: people see each
// other's lists). Three tabs over the fixture graph (src/lib/followGraph.ts)
// with you in it when you follow them or they follow you; the counts in the
// tab labels match the ones on their page. Rows open the person's page; you
// get a Følg button on everyone but yourself. BLOCKED_CONTRACT_GAP: no
// follow-graph backend; follows are the session's shared store.
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { Avatar, EmptyState, Page, Pressable, Text } from "@/components/ui";
import { people, type MockPerson } from "@/fixtures";
import {
  personFollows,
  useFollowing,
  useRemovedFollowers,
} from "@/lib/following";
import { photoSource, useMyProfile } from "@/lib/myProfile";

import { FollowLists } from "./FollowLists";
import type { FollowTab } from "./ProfileCounts";

const TABS: readonly { key: FollowTab; label: string }[] = [
  { key: "followers", label: "Følgere" },
  { key: "following", label: "Følger" },
  { key: "friends", label: "Venner" },
];

export default function PersonFollowsScreen() {
  const { id = "", tab } = useLocalSearchParams<{ id: string; tab?: string }>();
  const person = people.find((p) => p.id === id);
  const [active, setActive] = useState<FollowTab>(
    tab === "following" || tab === "friends" ? tab : "followers",
  );
  const set = useFollowing();
  useRemovedFollowers();
  const me = useMyProfile();
  const { isGuest } = useGuestMode();

  if (!person) {
    return (
      <Page title="Følgere">
        <EmptyState icon="person-outline" title="Fant ikke personen" />
      </Page>
    );
  }

  const f = personFollows(person.id, set);
  // You, where you belong in their lists.
  const youIn: Record<FollowTab, boolean> = {
    followers: f.youFollow,
    following: f.followsYou,
    friends: f.youFollow && f.followsYou,
  };
  const lists: Record<FollowTab, MockPerson[]> = {
    followers: f.followers,
    following: f.following,
    friends: f.friends,
  };
  const count = (t: FollowTab) => lists[t].length + (youIn[t] ? 1 : 0);
  const list = lists[active];

  return (
    <Page title={person.name}>
      <FollowLists
        tabs={TABS.map((t) => ({
          key: t.key,
          label: `${t.label} (${count(t.key)})`,
        }))}
        active={active}
        onSelect={setActive}
        oneLineLabels
        empty={
          count(active) === 0 ? (
            <EmptyState
              icon="people-outline"
              title={
                active === "followers"
                  ? "Ingen følgere ennå"
                  : active === "following"
                    ? "Følger ingen ennå"
                    : "Ingen venner ennå"
              }
            />
          ) : null
        }
        before={
          youIn[active] && !isGuest ? (
            <YouRow
              name={me.name}
              avatar={photoSource(me.avatar)}
              onPress={() => router.push("/profile" as Href)}
            />
          ) : null
        }
        list={list}
        following={set}
      />
    </Page>
  );
}

// You in someone's list: your photo and "Deg", opening Profil; a plain row
// like the people under it (PersonListRow).
function YouRow({
  name,
  avatar,
  onPress,
}: {
  name: string;
  avatar: ReturnType<typeof photoSource>;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, deg`}
      onPress={onPress}
      feedback="fill"
      contentClassName="min-h-target flex-row items-center gap-3 py-1"
    >
      <Avatar name={name} source={avatar} size="md" decorative />
      <View className="flex-1">
        <Text variant="label" numberOfLines={1}>
          {name}
        </Text>
        <Text variant="label" weight="regular" tone="muted" numberOfLines={1}>
          Deg
        </Text>
      </View>
    </Pressable>
  );
}
