import { View } from "react-native";

import { FaceStack } from "@/components/FaceStack";
import { useGoing } from "@/components/map/hooks/useGoing";
import { Text } from "@/components/ui";
import { experienceById } from "@/fixtures";
import { goingLine, spotsLeftLabel } from "@/lib/going";

/** Who is going on experience cards (Sveip, the map's browse list): the
 *  faces and the number, then the places left (user 2026-11-29: no "5 skal"
 *  text, keep the places left), live with the viewer's own join (Phase 16).
 *  `part` splits the line where a card shows the faces apart (the map's
 *  browse card: faces on the photo's bottom right, user 2026-11-29): "faces"
 *  is decorative, "spots" carries the spoken line. */
export function GoingLine({
  id,
  onMedia = false,
  part = "all",
}: {
  id: string;
  onMedia?: boolean;
  part?: "all" | "faces" | "spots";
}) {
  const going = useGoing(id);
  const exp = experienceById(id);
  if (!exp) return null;
  const spots = { capacity: exp.capacity, going: going.count };
  const faces = (
    <FaceStack faces={going.faces} count={going.count} onMedia={onMedia} />
  );
  if (part === "faces") return faces;
  return (
    <View
      className="flex-row items-center gap-2"
      accessible
      accessibilityLabel={goingLine(spots)}
    >
      {part === "all" ? faces : null}
      <Text
        variant="label"
        weight={onMedia ? undefined : "semibold"}
        tone={onMedia ? "onMedia" : "ink"}
        numberOfLines={1}
        className="flex-1"
      >
        {spotsLeftLabel(spots)}
      </Text>
    </View>
  );
}
