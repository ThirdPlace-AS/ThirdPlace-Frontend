import type { ImageProps } from "expo-image";
import type { ReactNode } from "react";
import { Animated, ScrollView, View } from "react-native";

import {
  ExperienceRailCard,
  RAIL_CARD_STEP,
} from "@/components/experience/ExperienceRailCard";
import { Avatar, Chip, Icon, Text } from "@/components/ui";
import { gutterPx } from "@/theme";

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
          <View className="rounded-full border-4 border-background bg-background">
            <Avatar name={name} source={avatar} size="xl" decorative />
          </View>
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

        {bio ? <Text variant="body">{bio}</Text> : null}

        {counts}

        {interests.length > 0 ? (
          <View className="gap-2">
            <View className="flex-row flex-wrap gap-2">
              {interests.map((i) =>
                shared?.has(i) ? (
                  <Chip key={i} label={i} icon="sparkles" selected />
                ) : (
                  <Chip key={i} label={i} />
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
