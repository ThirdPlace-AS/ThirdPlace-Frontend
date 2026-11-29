import { View } from "react-native";

import { FaceStack } from "@/components/FaceStack";
import { useGoing } from "@/components/map/hooks/useGoing";
import { experienceById } from "@/fixtures";
import { goingLine } from "@/lib/going";

/** Who is going on experience cards (Sveip, the map's browse list): the
 *  faces and the number only (user 2026-11-29: no "5 skal · 3 plasser
 *  igjen" text), live with the viewer's own join (Phase 16). A screen
 *  reader still hears the whole line. */
export function GoingLine({
  id,
  onMedia = false,
}: {
  id: string;
  onMedia?: boolean;
}) {
  const going = useGoing(id);
  const exp = experienceById(id);
  if (!exp || going.count === 0) return null;
  return (
    <View
      className="flex-row items-center"
      accessible
      accessibilityLabel={goingLine({
        capacity: exp.capacity,
        going: going.count,
      })}
    >
      <FaceStack faces={going.faces} count={going.count} onMedia={onMedia} />
    </View>
  );
}
