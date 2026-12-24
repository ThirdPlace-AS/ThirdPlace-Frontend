// Følgere / Følger (PDF p13): two tabs over who follows you (the fixture
// list) and who you follow (the shared following store); the counts in the
// tab labels are the list lengths. A follower you do not follow back gets
// "Følg tilbake". Someone you unfollow here stays in the list until you leave
// the page, so a slip can be undone. Rows open the person's page.
// BLOCKED_CONTRACT_GAP: no follow-graph backend; follows are session state
// shared with Oppdag folk and the person page.
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";

import { showToastAfterSheet } from "@/components/Toast";
import { EmptyState, Page } from "@/components/ui";
import { followerRemovedToast } from "@/copy";
import { people } from "@/fixtures";
import { FollowLists } from "@/features/people/FollowLists";
import {
  followerPeople,
  removeFollower,
  useFollowing,
  useRemovedFollowers,
} from "@/lib/following";

type Tab = "followers" | "following";

export default function FollowersScreen() {
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const [active, setActive] = useState<Tab>(
    tab === "following" ? "following" : "followers",
  );
  const set = useFollowing();

  // Who was followed when the page opened, plus anyone followed here: they
  // stay listed under Følger after an unfollow until the page closes.
  const [kept, setKept] = useState<ReadonlySet<string>>(() => new Set(set));
  const keep = (id: string) =>
    setKept((k) => (k.has(id) ? k : new Set([...k, id])));

  useRemovedFollowers();
  const followers = followerPeople();
  const followingList = people.filter((p) => kept.has(p.id) || set.has(p.id));
  const followingCount = people.filter((p) => set.has(p.id)).length;
  const list = active === "followers" ? followers : followingList;

  return (
    <Page title="Følgere">
      <FollowLists
        tabs={[
          { key: "followers", label: `Følgere (${followers.length})` },
          { key: "following", label: `Følger (${followingCount})` },
        ]}
        active={active}
        onSelect={setActive}
        empty={
          list.length === 0 ? (
            <EmptyState
              icon="people-outline"
              title={
                active === "followers"
                  ? "Ingen følgere ennå"
                  : "Du følger ingen ennå"
              }
              actionLabel="Oppdag folk"
              onAction={() => router.push("/people" as Href)}
            />
          ) : null
        }
        list={list}
        following={set}
        onFollowed={keep}
        // Someone who follows you can be taken off your list, as on
        // Instagram (controls review 2026-12-24, item 88).
        onRemoveFollower={
          active === "followers"
            ? (p) => {
                removeFollower(p.id);
                showToastAfterSheet(
                  followerRemovedToast(p.name.split(" ")[0] ?? p.name),
                );
              }
            : undefined
        }
      />
    </Page>
  );
}
