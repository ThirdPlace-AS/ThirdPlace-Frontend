import { View } from "react-native";

import { Avatar, initialsOf, Text, TextScaleCap } from "@/components/ui";
import { photoSource } from "@/lib/myProfile";
import { MAX_FACES, type GoingFace } from "@/lib/going";

// The count circle, the size of an xs avatar (24 px); a pill when the number
// is wider.
const MORE = { minWidth: 24, height: 24, paddingHorizontal: 4 };
/** A face with no photo: the xs avatar's 24 px circle. */
const FACE = { width: 24, height: 24 };
// How far a circle tucks under the one before it. Over a face with no photo
// it tucks in half as far, so that face's two initials stay whole: at 8 the
// next ring cut the second letter («KN», design audit 2026-12-25).
const OVERLAP = 8;
const OVERLAP_INITIALS = 4;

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
  const tuck = (i: number) =>
    i === 0
      ? 0
      : photoSource(shown[i - 1]?.avatar)
        ? -OVERLAP
        : -OVERLAP_INITIALS;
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
          style={{ marginLeft: tuck(i), zIndex: i }}
        >
          {photoSource(f.avatar) ? (
            <Avatar
              name={f.name}
              source={photoSource(f.avatar)}
              size="xs"
              decorative
            />
          ) : (
            // A face with no photo (a group's own members are initials
            // only) gets the count circle's grey: on the avatar's
            // surfaceMuted the overlapping discs vanished on a white card
            // and their initials ran together («MMTTÅK», design audit
            // 2026-12-25).
            <View
              className="items-center justify-center rounded-full bg-line"
              style={FACE}
            >
              <TextScaleCap.Provider value={1}>
                <Text variant="micro" numberOfLines={1}>
                  {f.initials ?? initialsOf(f.name ?? "")}
                </Text>
              </TextScaleCap.Provider>
            </View>
          )}
        </View>
      ))}
      {more > 0 ? (
        <View
          className={ring}
          style={{
            marginLeft: tuck(shown.length),
            zIndex: shown.length,
          }}
        >
          {/* The line grey, not the avatar's surfaceMuted: on a white card
              in light mode that fill all but vanished (user 2026-11-27). */}
          <View
            className="items-center justify-center rounded-full bg-line"
            style={MORE}
          >
            <Text variant="micro">
              {shown.length > 0 ? `+${more}` : String(more)}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}
