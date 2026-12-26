import type { ColorValue } from "react-native";
import { View } from "react-native";

import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { Avatar, Icon } from "@/components/ui";
import { photoSource, useMyProfile } from "@/lib/myProfile";

// Profil's tab shows your own photo (user 2026-12-18, 0870), as Instagram's
// does: a small round photo with a thin ring in the tab colour (ink since
// 2026-12-19, as Instagram's) while Profil is open. Without a photo it shows your initials; a guest keeps the person
// glyph. The tab's name stays the screen reader's label.
export function ProfileTabIcon({
  color,
  focused,
}: {
  color: ColorValue;
  focused: boolean;
}) {
  const { isGuest } = useGuestMode();
  const me = useMyProfile();
  if (isGuest) {
    return (
      <Icon
        name={focused ? "person" : "person-outline"}
        color={String(color)}
        size="lg"
      />
    );
  }
  return (
    <View
      className="rounded-full p-px"
      style={{
        borderWidth: 2,
        borderColor: focused ? String(color) : "transparent",
      }}
    >
      <Avatar
        name={me.name}
        source={photoSource(me.avatar)}
        size="xs"
        decorative
      />
    </View>
  );
}
