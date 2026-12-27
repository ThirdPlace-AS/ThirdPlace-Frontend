// The top of an account's profile that is not a person (2026-12-19:
// «Businesses, organization and community's should also have their
// profiles»): its logo or photo in a circle, with the story ring when it has
// a story up (a tap plays them, as on a person's photo), its name, a line
// saying what kind of account it is, what it says about itself, then
// whatever the page adds (its rating, chips). Instagram's and Facebook's
// business profiles lay a page out the same way: photo, name, category,
// bio. A business's or an organisation's place page, a community's page and
// an enterprise's page draw it; a person's page keeps its own
// (PersonProfileBody). Nothing here counts followers: no such data.
import type { ReactNode } from "react";
import { View } from "react-native";

import { openStories } from "@/components/stories/StoryRows";
import { StoryRing, ringedSize } from "@/components/stories/StoryRing";
import { Avatar, Pressable, Text } from "@/components/ui";
import { liveStoriesOf, ringOf, useStoriesState } from "@/lib/stories";

import type { PhotoSource } from "@/fixtures/photoSource";
/** The Avatar's sizes (lg, xl) for the ring around it. */
const PHOTO_PX = { lg: 56, xl: 88 } as const;

export function AccountHeader({
  name,
  line,
  about,
  logo,
  ownerId,
  size = "xl",
  badge,
  children,
}: {
  name: string;
  /** What kind of account it is, and a fact or two («Fellesskap · 212
   *  medlemmer»). */
  line: string;
  about?: string;
  /** Its logo or photo; without one, its initials. */
  logo?: PhotoSource;
  /** Who posts its stories (`place.<id>`, `community.<id>`…): the ring and
   *  the tap that plays them. */
  ownerId?: string;
  size?: "lg" | "xl";
  /** Beside the line (a business's ✓ Verifisert). */
  badge?: ReactNode;
  /** Under the about text (a place's rating and chips). */
  children?: ReactNode;
}) {
  const state = useStoriesState();
  const ring = ownerId
    ? ringOf(liveStoriesOf(state, ownerId), state.seen)
    : "none";
  const photo = <Avatar name={name} source={logo} size={size} decorative />;
  // Without a story the photo keeps the ring's box, so the name sits in the
  // same place either way (and, on Android, an 88 px logo straight in the
  // row never painted: seen on the phone 2026-12-19).
  const circle =
    ring === "none" ? (
      <View
        className="items-center justify-center"
        style={{
          width: ringedSize(PHOTO_PX[size]),
          height: ringedSize(PHOTO_PX[size]),
        }}
      >
        {photo}
      </View>
    ) : (
      <StoryRing ring={ring} size={PHOTO_PX[size]}>
        {photo}
      </StoryRing>
    );
  return (
    <View className="gap-3" testID="account-header">
      <View className="flex-row items-center gap-4">
        {ring !== "none" && ownerId ? (
          <Pressable
            accessibilityRole="button"
            // Not «<name>, ny historie»: the Historier row below names its
            // circle so.
            accessibilityLabel={
              ring === "new"
                ? `Se nye historier fra ${name}`
                : `Se historier fra ${name}`
            }
            onPress={() => openStories(ownerId)}
          >
            {circle}
          </Pressable>
        ) : (
          circle
        )}
        <View className="flex-1 gap-1">
          {/* display, the one name size on every profile (a person's too):
              it outranks the pages' h1 section heads; h2 bold sat off the
              type scale (fix-all 2026-12-25). */}
          <Text variant="display" accessibilityRole="header">
            {name}
          </Text>
          <Text
            variant="label"
            weight="regular"
            tone="muted"
            testID="account-line"
          >
            {line}
          </Text>
          {badge ? <View className="flex-row">{badge}</View> : null}
        </View>
      </View>
      {/* body ink, as a person's bio (design audit 2026-12-25). */}
      {about ? <Text variant="body">{about}</Text> : null}
      {children}
    </View>
  );
}
