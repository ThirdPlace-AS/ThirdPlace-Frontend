import type { ImageProps } from "expo-image";
import type { ReactNode } from "react";
import { Animated, ScrollView, View } from "react-native";

import {
  ExperienceRailCard,
  RAIL_CARD_STEP,
} from "@/components/experience/ExperienceRailCard";
import {
  INTEREST_PIN_GROUP,
  PIN_GROUP_TONE,
  pinGroupFill,
} from "@/components/map/services/pinGroup";
import { StoryRing } from "@/components/stories/StoryRing";
import {
  Avatar,
  Chip,
  Icon,
  isPinGlyph,
  PinGlyph,
  Pressable,
  Text,
} from "@/components/ui";
import { interestForLabel } from "@/fixtures/catalog/interests";
import type { Vital } from "@/lib/profileVitals";
import type { RingState } from "@/lib/stories";
import { gutterPx, palette } from "@/theme";

import { ProfileCover } from "./ProfileCover";

export type PublicExperience = {
  id: string;
  title: string;
  when: string;
  photo?: ImageProps["source"];
};

/** How far the avatar reaches up into the cover: 40 of its 96 (ring
 *  included), so a 48 high action beside it clears the cover by 8. */
export const AVATAR_OVERLAP = 40;

// What others see on a person page (PDF p13 "other user"), laid out as the
// apps that do profiles best (user 2026-12-18, 0861: «Cover + overlap», as
// X, LinkedIn and Strava): the cover photo across the top, the photo
// overlapping its lower edge with the page's actions to its right, then
// name, handle line, bio, the owner's counts, interests and what the person
// hosts («Arrangerer» as a photo rail; review 2026-11-18 PR-10, 0528: one
// page per person, hosting included). Profil, /people/[id], /people/me and
// Rediger profil's "Forhåndsvis" all draw this body, so your own page is
// what others see (0860). It fills the page's width; the cover is
// edge to edge and the rest keeps the gutter.
export function PersonProfileBody({
  name,
  avatar,
  cover,
  meta,
  bio,
  interests,
  shared,
  hosted,
  onOpenExperience,
  actions,
  counts,
  topLeft,
  topRight,
  scrollY,
  ring = "none",
  onAvatarPress,
  onAddStory,
  vitals,
  highlights,
}: {
  name: string;
  avatar?: ImageProps["source"];
  /** The picked cover photo; none draws the plain band. */
  cover?: ImageProps["source"];
  /** "@handle · area" for others; your own has handle · gender · countries. */
  meta?: string;
  bio: string;
  interests: readonly string[];
  /** Interests the viewer shares (marked). None on your own preview. */
  shared?: ReadonlySet<string>;
  hosted: readonly PublicExperience[];
  /** Opens an experience; without it the cards are not links (preview). */
  onOpenExperience?: (id: string) => void;
  /** Right of the photo: Følg + Melding on someone else's page. */
  actions?: ReactNode;
  /** Følgere · Følger · Venner, on your own Profil only (no invented counts
   *  for anyone else). */
  counts?: ReactNode;
  /** A button over the cover's top left (Profil's Rediger profil). */
  topLeft?: ReactNode;
  /** Buttons over the cover's top right (Profil's planer/lagret/innstillinger). */
  topRight?: ReactNode;
  /** The page's scroll offset, for the cover's pull-down stretch. */
  scrollY?: Animated.Value;
  /** The story ring on the photo (stories, user 2026-12-18). */
  ring?: RingState;
  /** Opens the person's stories; the photo is a button only with it. */
  onAvatarPress?: () => void;
  /** Your own photo's + (Ny historie), on Profil. */
  onAddStory?: () => void;
  /** Gender, nationalities and area as pills under the name. */
  vitals?: readonly Vital[];
  /** The highlights row, under the bio. */
  highlights?: ReactNode;
}) {
  const sharedCount = shared?.size ?? 0;
  return (
    <View className="gap-4">
      <ProfileCover source={cover} scrollY={scrollY} topLeft={topLeft}>
        {topRight}
      </ProfileCover>

      <View className="gap-4 px-gutter">
        {/* The photo sits half on the cover; the actions line up with its
            foot and drop under it when they do not fit (Større tekst). */}
        <View
          className="flex-row flex-wrap items-end justify-between gap-3"
          style={{ marginTop: -AVATAR_OVERLAP - 16 }}
        >
          <ProfilePhoto
            name={name}
            avatar={avatar}
            ring={ring}
            onPress={onAvatarPress}
            onAdd={onAddStory}
          />
          {counts ? <View className="flex-1 pb-2">{counts}</View> : null}
          {actions ? <View className="flex-row gap-2">{actions}</View> : null}
        </View>

        <View className="gap-1">
          <Text variant="h1" weight="bold" accessibilityRole="header">
            {name}
          </Text>
          {meta ? (
            <Text variant="label" weight="regular" tone="muted">
              {meta}
            </Text>
          ) : null}
        </View>

        {vitals && vitals.length > 0 ? (
          <View className="flex-row flex-wrap gap-2">
            {vitals.map((v) => (
              <View
                key={v.key}
                accessible
                accessibilityLabel={v.spoken}
                className="min-h-8 flex-row items-center gap-1 rounded-full bg-surfaceMuted px-3 py-1"
              >
                {v.flag ? (
                  <Text variant="label" importantForAccessibility="no">
                    {v.flag}
                  </Text>
                ) : v.icon ? (
                  <Icon name={v.icon} size="sm" />
                ) : null}
                <Text variant="label" weight="medium">
                  {v.label}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {bio ? <Text variant="body">{bio}</Text> : null}

        {interests.length > 0 ? (
          <View className="gap-2">
            <View className="flex-row flex-wrap gap-2">
              {interests.map((i) =>
                shared?.has(i) ? (
                  <Chip
                    key={i}
                    label={i}
                    leading={<InterestDot label={i} />}
                    selected
                  />
                ) : (
                  <Chip key={i} label={i} leading={<InterestDot label={i} />} />
                ),
              )}
            </View>
            {sharedCount > 0 ? (
              <View className="flex-row items-center gap-1">
                <Icon name="sparkles" size="sm" tone="muted" />
                <Text variant="caption" tone="muted">
                  Felles interesser
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      {highlights}

      {hosted.length > 0 ? (
        <View className="gap-3 pt-2">
          <Text
            variant="h2"
            weight="bold"
            accessibilityRole="header"
            className="px-gutter"
          >
            Arrangerer
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={RAIL_CARD_STEP}
            decelerationRate="fast"
            // Plain style: className on the scroll content was dropped on a
            // cold start; the gutter keeps the first card in line.
            contentContainerStyle={{ gap: 12, paddingHorizontal: gutterPx }}
          >
            {hosted.map((h) => (
              <ExperienceRailCard
                key={h.id}
                title={h.title}
                photo={h.photo}
                lines={[h.when]}
                label={`${h.title}, ${h.when}`}
                onPress={
                  onOpenExperience ? () => onOpenExperience(h.id) : undefined
                }
              />
            ))}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const PIN = palette.light as unknown as { ink: string; surface: string };
const DOT = 22;

// An interest's own pin (its catalogue glyph on its pin group's colour), so
// the chips read like the map's pins (user 2026-12-18: interests shown "in
// a more interesting way").
function InterestDot({ label }: { label: string }) {
  const interest = interestForLabel(label);
  if (!interest || !isPinGlyph(interest.glyph)) return null;
  const group = INTEREST_PIN_GROUP[interest.id] ?? "social";
  return (
    <View
      className="items-center justify-center rounded-full"
      style={{ width: DOT, height: DOT, backgroundColor: pinGroupFill(group) }}
    >
      <PinGlyph
        name={interest.glyph}
        size={14}
        color={PIN_GROUP_TONE[group] === "light" ? PIN.surface : PIN.ink}
      />
    </View>
  );
}

/** The photo, ringed while a story is up; a button that plays them. */
function ProfilePhoto({
  name,
  avatar,
  ring,
  onPress,
  onAdd,
}: {
  name: string;
  avatar?: ImageProps["source"];
  ring: RingState;
  onPress?: () => void;
  onAdd?: () => void;
}) {
  const photo =
    ring === "none" ? (
      <View className="rounded-full border-4 border-background bg-background">
        <Avatar name={name} source={avatar} size="xl" decorative />
      </View>
    ) : (
      <View className="rounded-full bg-background p-1">
        <StoryRing ring={ring} size={88}>
          <Avatar name={name} source={avatar} size="xl" decorative />
        </StoryRing>
      </View>
    );
  return (
    <View>
      {onPress && ring !== "none" ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            ring === "new" ? `${name}, ny historie` : `${name}, historie`
          }
          onPress={onPress}
          pressedScale={0.97}
        >
          {photo}
        </Pressable>
      ) : (
        photo
      )}
      {onAdd ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ny historie"
          onPress={onAdd}
          hitSlop={10}
          className="absolute bottom-1 right-1"
          contentClassName="h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-ink"
        >
          <Icon name="add" size="sm" tone="onInk" />
        </Pressable>
      ) : null}
    </View>
  );
}
