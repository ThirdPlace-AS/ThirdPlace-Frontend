// One person in a list (Følgere / Følger, Venner; PDF p13): photo, name and
// one line, opening the person's page, with an action at the end. A plain row
// on the page, as Instagram's and X's follow lists (component pass
// 2026-12-25: a card round every person boxed a list of people in). The row
// is a View, so the action is a sibling of the pressable part, never nested
// in it (nested pressables are invalid DOM in the web bundle).
import type { ReactNode } from "react";
import { View } from "react-native";

import { Avatar, Pressable, Text } from "@/components/ui";
import type { MockPerson } from "@/fixtures";
import { libImage } from "@/fixtures/images";

import { peekProps } from "./profilePeek";

export function PersonListRow({
  person,
  line,
  onPress,
  action,
}: {
  person: MockPerson;
  line: string;
  onPress: () => void;
  action: ReactNode;
}) {
  return (
    <View className="min-h-target flex-row items-center gap-3 py-1">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${person.name}, ${line}`}
        onPress={onPress}
        // Hold to peek at the profile (2026-12-19).
        {...peekProps(person.id)}
        press="card"
        className="flex-1"
        contentClassName="flex-row items-center gap-3"
      >
        <Avatar
          name={person.name}
          source={libImage(person.avatar)}
          size="md"
          decorative
        />
        <View className="flex-1">
          <Text variant="label" numberOfLines={1}>
            {person.name}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {line}
          </Text>
        </View>
      </Pressable>
      {action}
    </View>
  );
}
