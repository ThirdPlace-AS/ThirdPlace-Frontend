import { View } from "react-native";

import { Avatar, Text } from "@/components/ui";
import { libImage } from "@/fixtures/images";
import { MAX_FACES, type GoingFace } from "@/lib/going";

// The count circle, the size of an xs avatar (24 px); a pill when the number
// is wider.
const MORE = { minWidth: 24, height: 24, paddingHorizontal: 4 };

/** Overlapping faces of people going who chose to be shown (Phase 16). A
 *  ring in the surface colour (white over photos) keeps them apart. With a
 *  `count`, a last circle counts everyone going who is not shown ("+2", user
 *  2026-11-27; with no faces, the plain number, user 2026-11-29: cards show
 *  only the faces and the number). Decorative: the row around it carries the
 *  spoken count. */
export function FaceStack({
  faces,
  count,
  onMedia = false,
}: {
  faces: GoingFace[];
  /** Everyone going; the people beyond the faces show as "+N". */
  count?: number;
  onMedia?: boolean;
}) {
  const shown = faces.slice(0, MAX_FACES);
  const more = count === undefined ? 0 : Math.max(0, count - shown.length);
  if (shown.length === 0 && more === 0) return null;
  const ring = `rounded-full border-2 ${
    onMedia ? "border-onMedia" : "border-surface"
  }`;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      className="flex-row"
    >
      {shown.map((f, i) => (
        <View
          key={f.key}
          className={ring}
          style={{ marginLeft: i === 0 ? 0 : -8, zIndex: i }}
        >
          <Avatar
            name={f.name}
            initials={f.initials}
            source={f.avatar ? libImage(f.avatar) : undefined}
            size="xs"
            decorative
          />
        </View>
      ))}
      {more > 0 ? (
        <View
          className={ring}
          style={{
            marginLeft: shown.length === 0 ? 0 : -8,
            zIndex: shown.length,
          }}
        >
          {/* The line grey, not the avatar's surfaceMuted: on a white card
              in light mode that fill all but vanished (user 2026-11-27). */}
          <View
            className="items-center justify-center rounded-full bg-line"
            style={MORE}
          >
            <Text variant="micro" weight="semibold">
              {shown.length > 0 ? `+${more}` : String(more)}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}
