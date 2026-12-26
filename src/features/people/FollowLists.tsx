// The follow lists' shared view: your own Følgere / Følger
// (src/features/profile/FollowersScreen.tsx) and someone else's
// (PersonFollowsScreen). The counted tab strip, the empty state's slot, the
// person rows with a Følg button ("Følg tilbake" for someone who follows
// you) and the sign-in prompt a guest gets on Følg. Each screen keeps its own
// lists, counts and empty-state copy.
import { router, type Href } from "expo-router";
import { type ReactNode, useState } from "react";
import { View } from "react-native";

import { SignInPrompt } from "@/components/SignInPrompt";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { ItemActionsSheet } from "@/components/actions/ActionSheets";
import {
  FollowButton,
  IconButton,
  LINK_TARGET,
  Pressable,
  Text,
} from "@/components/ui";
import { type MockPerson } from "@/fixtures";
import { isFollower, toggleFollow } from "@/lib/following";
import { useMyProfile } from "@/lib/myProfile";

import { PersonListRow } from "./PersonListRow";

export type FollowListTab<T extends string> = {
  key: T;
  /** The tab's label with its count, e.g. «Følgere (3)». */
  label: string;
};

export function FollowLists<T extends string>({
  tabs,
  active,
  onSelect,
  oneLineLabels,
  empty,
  before,
  list,
  following,
  onFollowed,
  onRemoveFollower,
}: {
  tabs: readonly FollowListTab<T>[];
  active: T;
  onSelect: (tab: T) => void;
  /** Keep each tab label on one line. */
  oneLineLabels?: boolean;
  /** Shown above the rows (null when the open tab has someone). */
  empty: ReactNode;
  /** A row above the people (you, in someone's list). */
  before?: ReactNode;
  list: readonly MockPerson[];
  following: ReadonlySet<string>;
  /** After a signed-in Følg / Følger tap has toggled the follow. */
  onFollowed?: (id: string) => void;
  /** Your own Følgere: each row's ••• offers «Fjern følger» (controls
   *  review 2026-12-24, item 88). */
  onRemoveFollower?: (person: MockPerson) => void;
}) {
  const me = useMyProfile();
  const { isGuest } = useGuestMode();
  const [signIn, setSignIn] = useState(false);
  const [menuFor, setMenuFor] = useState<MockPerson | null>(null);

  const follow = (id: string) => {
    if (isGuest) {
      setSignIn(true);
      return;
    }
    toggleFollow(id);
    onFollowed?.(id);
  };
  const line = (p: MockPerson) => {
    if (following.has(p.id) && isFollower(p.id)) return "Venn";
    const shared = p.interests.filter((i) => me.interests.includes(i));
    return shared.length > 0 ? `Felles: ${shared.join(", ")}` : p.area;
  };

  return (
    <>
      <View
        accessibilityRole="tablist"
        className="flex-row border-b border-line"
      >
        {tabs.map((t) => (
          <TabButton
            key={t.key}
            label={t.label}
            active={active === t.key}
            oneLine={oneLineLabels}
            onPress={() => onSelect(t.key)}
          />
        ))}
      </View>

      {empty}

      {before}

      {list.map((p) => (
        <PersonListRow
          key={p.id}
          person={p}
          line={line(p)}
          onPress={() => router.push(`/people/${p.id}` as Href)}
          action={
            <>
              <FollowButton
                following={following.has(p.id)}
                followLabel={isFollower(p.id) ? "Følg tilbake" : "Følg"}
                name={p.name}
                onPress={() => follow(p.id)}
              />
              {onRemoveFollower ? (
                <IconButton
                  icon="ellipsis-horizontal"
                  label={`Flere valg for ${p.name}`}
                  size="sm"
                  variant="ghost"
                  onPress={() => setMenuFor(p)}
                />
              ) : null}
            </>
          }
        />
      ))}

      {menuFor && onRemoveFollower ? (
        <ItemActionsSheet
          title={menuFor.name}
          actions={[
            {
              label: "Fjern følger",
              icon: "person-remove-outline",
              destructive: true,
              onPress: () => onRemoveFollower(menuFor),
            },
          ]}
          onClose={() => setMenuFor(null)}
        />
      ) : null}
      <SignInPrompt
        visible={signIn}
        onClose={() => setSignIn(false)}
        action="følge folk"
      />
    </>
  );
}

function TabButton({
  label,
  active,
  oneLine,
  onPress,
}: {
  label: string;
  active: boolean;
  oneLine?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      feedback="none"
      className="flex-1"
      // A 44 pt tab with the line at its foot (HIG review, 0836: about 32).
      contentStyle={LINK_TARGET}
      contentClassName={`items-center pb-3 ${
        active ? "border-b-2 border-ink" : ""
      }`}
    >
      <Text
        variant="label"
        weight={active ? "semibold" : "medium"}
        tone={active ? "ink" : "muted"}
        {...(oneLine ? { numberOfLines: 1 } : null)}
      >
        {label}
      </Text>
    </Pressable>
  );
}
