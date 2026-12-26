import type { Href } from "expo-router";
import { View } from "react-native";

import { LINK_SLOP, Pressable, Text } from "@/components/ui";

// Følgere · Følger · Venner beside the photo on every person page (user
// 2026-12-18: people see each other's), as columns the way Instagram shows
// them: the number big, its word under it, read from the left (user
// 2026-12-18: «must not be centered»). Each opens its list. Your own
// Profil, «Slik ser andre deg» and someone else's page draw the same row.
export type FollowTab = "followers" | "following" | "friends";

/** Your own lists: Følgere / Følger in one page, Venner in its own. */
export function ownFollowsHref(tab: FollowTab): Href {
  if (tab === "friends") return "/profile/friends" as Href;
  return (
    tab === "following"
      ? "/profile/followers?tab=following"
      : "/profile/followers"
  ) as Href;
}

export function ProfileCounts({
  followers,
  following,
  friends,
  who,
  onOpen,
}: {
  followers: number;
  following: number;
  friends: number;
  /** Who the counts belong to, for the spoken label: "Du" or a first name. */
  who: string;
  /** Opens a list; without it the counts are plain text (a preview). */
  onOpen?: (tab: FollowTab) => void;
}) {
  return (
    <View className="flex-row items-end gap-4">
      <Stat
        value={followers}
        label="følgere"
        onPress={onOpen ? () => onOpen("followers") : undefined}
      />
      <Stat
        value={following}
        label="følger"
        // "3 følger" is ambiguous read aloud (TalkBack pass, 0257).
        spoken={`${who} følger ${following}`}
        onPress={onOpen ? () => onOpen("following") : undefined}
      />
      <Stat
        value={friends}
        label="venner"
        onPress={onOpen ? () => onOpen("friends") : undefined}
      />
    </View>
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
  onPress?: () => void;
}) {
  const body = (
    <>
      <Text variant="title" weight="bold">
        {value}
      </Text>
      <Text variant="caption" tone="muted" numberOfLines={1}>
        {label}
      </Text>
    </>
  );
  if (!onPress) {
    return (
      <View
        accessible
        accessibilityLabel={spoken ?? `${value} ${label}`}
        className="min-h-target items-start justify-center"
      >
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? `${value} ${label}`}
      onPress={onPress}
      hitSlop={LINK_SLOP}
      contentClassName="min-h-target items-start justify-center"
    >
      {body}
    </Pressable>
  );
}
