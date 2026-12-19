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

import { SignInPrompt } from "@/components/SignInPrompt";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import {
  Avatar,
  EmptyState,
  FollowButton,
  LINK_TARGET,
  Page,
  Pressable,
  Text,
} from "@/components/ui";
import { people, type MockPerson } from "@/fixtures";
import {
  isFollower,
  personFollows,
  toggleFollow,
  useFollowing,
  useRemovedFollowers,
} from "@/lib/following";
import { photoSource, useMyProfile } from "@/lib/myProfile";

import { PersonListRow } from "./PersonListRow";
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
  const [signIn, setSignIn] = useState(false);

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

  const follow = (pid: string) => {
    if (isGuest) {
      setSignIn(true);
      return;
    }
    toggleFollow(pid);
  };
  const line = (p: MockPerson) => {
    if (set.has(p.id) && isFollower(p.id)) return "Venn";
    const shared = p.interests.filter((i) => me.interests.includes(i));
    return shared.length > 0 ? `Felles: ${shared.join(", ")}` : p.area;
  };

  return (
    <Page title={person.name}>
      <View
        accessibilityRole="tablist"
        className="flex-row border-b border-line"
      >
        {TABS.map((t) => (
          <TabButton
            key={t.key}
            label={`${t.label} (${count(t.key)})`}
            active={active === t.key}
            onPress={() => setActive(t.key)}
          />
        ))}
      </View>

      {count(active) === 0 ? (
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
      ) : null}

      {youIn[active] && !isGuest ? (
        <YouRow
          name={me.name}
          avatar={photoSource(me.avatar)}
          onPress={() => router.push("/profile" as Href)}
        />
      ) : null}

      {list.map((p) => (
        <PersonListRow
          key={p.id}
          person={p}
          line={line(p)}
          onPress={() => router.push(`/people/${p.id}` as Href)}
          action={
            <FollowButton
              following={set.has(p.id)}
              followLabel={isFollower(p.id) ? "Følg tilbake" : "Følg"}
              name={p.name}
              onPress={() => follow(p.id)}
            />
          }
        />
      ))}

      <SignInPrompt
        visible={signIn}
        onClose={() => setSignIn(false)}
        action="følge folk"
      />
    </Page>
  );
}

// You in someone's list: your photo and "Deg", opening Profil.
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
      pressedScale={0.99}
      contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface px-3 py-3"
    >
      <Avatar name={name} source={avatar} size="md" decorative />
      <View className="flex-1">
        <Text variant="label" weight="semibold" numberOfLines={1}>
          {name}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          Deg
        </Text>
      </View>
    </Pressable>
  );
}

function TabButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      feedback="none"
      className="flex-1"
      contentStyle={LINK_TARGET}
      contentClassName={`items-center pb-3 ${
        active ? "border-b-2 border-ink" : ""
      }`}
    >
      <Text
        variant="label"
        weight={active ? "semibold" : "medium"}
        tone={active ? "ink" : "muted"}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}
