// One person in a list (Følgere / Følger, Venner, a chat's members and
// invitees; PDF p13): photo, name and one line, opening the person's page,
// with an action at the end. A plain row on the page, as Instagram's and X's
// follow lists (component pass 2026-12-25: a card round every person boxed a
// list of people in). The row is a View, so the action is a sibling of the
// pressable part, never nested in it (nested pressables are invalid DOM in
// the web bundle). Without `onPress` the row is read-only (Inviter til chat).
import type { ReactNode } from "react";
import { View } from "react-native";

import { Avatar, Pressable, Text } from "@/components/ui";
import { photoSource, type ProfilePhoto } from "@/lib/myProfile";

import { peekProps } from "./profilePeek";

export function PersonListRow({
  person,
  line,
  onPress,
  action,
}: {
  /** A fixture person, or you (`id: "me"`, your own photo). */
  person: { id: string; name: string; avatar?: ProfilePhoto };
  line?: string;
  onPress?: () => void;
  action?: ReactNode;
}) {
  const body = (
    <>
      <Avatar
        name={person.name}
        source={photoSource(person.avatar)}
        size="md"
        decorative
      />
      <View className="flex-1">
        <Text variant="label" numberOfLines={1}>
          {person.name}
        </Text>
        {line ? (
          <Text variant="label" weight="regular" tone="muted" numberOfLines={1}>
            {line}
          </Text>
        ) : null}
      </View>
    </>
  );
  return (
    <View className="min-h-target flex-row items-center gap-3">
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={line ? `${person.name}, ${line}` : person.name}
          onPress={onPress}
          // Hold to peek at the profile (2026-12-19); nothing for you.
          {...peekProps(person.id)}
          // A full-width row: the ink wash, not a scale (design audit
          // 2026-12-25).
          feedback="fill"
          className="flex-1"
          contentClassName="flex-row items-center gap-3 py-1"
        >
          {body}
        </Pressable>
      ) : (
        <View className="flex-1 flex-row items-center gap-3 py-1">{body}</View>
      )}
      {action}
    </View>
  );
}
