// One card of a sideways experience rail: a square photo, then the title on up
// to two lines with its one-line details tight under it. The experience page's «Flere opplevelser
// i området» (150 wide, as in the Airbnb app's rail, 0614) and a profile's
// «Arrangerer» (0861) share it.
import type { ImageProps } from "expo-image";
import { View } from "react-native";

import {
  Icon,
  LoadingImage,
  Pressable as UIPressable,
  Text,
  useTitleWrap,
} from "@/components/ui";

export const RAIL_CARD_WIDTH = 150;
/** Card width plus the rail's 12 gap, for snapToInterval. */
export const RAIL_CARD_STEP = RAIL_CARD_WIDTH + 12;

export function ExperienceRailCard({
  title,
  photo,
  lines,
  label,
  onPress,
}: {
  title: string;
  photo?: ImageProps["source"];
  /** Muted one-line details under the title. */
  lines: readonly string[];
  /** What a screen reader says for the whole card. */
  label: string;
  /** Without it the card is not a link (Rediger profil's Forhåndsvis). */
  onPress?: () => void;
}) {
  // A detail line holds to one line, two with Større tekst on (emulator walk
  // 2026-12-27, 1130: «Brettspill · I morg…» at large text).
  const lineWrap = useTitleWrap();
  const body = (
    <>
      {photo ? (
        <LoadingImage
          thumb
          source={photo}
          contentFit="cover"
          transition={150}
          style={{
            width: RAIL_CARD_WIDTH,
            height: RAIL_CARD_WIDTH,
            borderRadius: 14,
          }}
        />
      ) : (
        <View
          className="items-center justify-center rounded-md bg-surfaceMuted"
          style={{ width: RAIL_CARD_WIDTH, height: RAIL_CARD_WIDTH }}
        >
          <Icon name="tp-experience" size="lg" tone="muted" />
        </View>
      )}
      {/* The title and its details read as one text block (a text pair's
          4, not the 8 between the photo and the text). */}
      <View className="gap-1">
        {/* A card title on a content page is `title` (design audit
            2026-12-25; DESIGN_SYSTEM.md "Hierarchy and page layout"). */}
        <Text variant="title" numberOfLines={2}>
          {title}
        </Text>
        {lines.map((l) => (
          <Text
            key={l}
            variant="label"
            weight="regular"
            tone="muted"
            {...lineWrap}
          >
            {l}
          </Text>
        ))}
      </View>
    </>
  );
  if (!onPress) {
    return (
      <View
        accessible
        accessibilityLabel={label}
        className="gap-2"
        style={{ width: RAIL_CARD_WIDTH }}
      >
        {body}
      </View>
    );
  }
  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{ width: RAIL_CARD_WIDTH }}
      contentClassName="gap-2"
      press="card"
    >
      {body}
    </UIPressable>
  );
}
