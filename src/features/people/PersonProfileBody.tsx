import type { ImageProps } from "expo-image";
import { useState, type ReactNode } from "react";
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
import { SocialLinksRow } from "./SocialLinksRow";
import type { SocialLinks } from "@/lib/socialLinks";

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
  socials,
  coverInset = 0,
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
  /** Under the bio: Følg + Melding on someone else's page. */
  actions?: ReactNode;
  /** Følgere · Følger · Venner beside the photo (ProfileCounts). */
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
  /** Gender and nationalities as icons, and the area, under the name. */
  vitals?: readonly Vital[];
  /** The highlights row, under the bio. */
  highlights?: ReactNode;
  /** Usernames on other networks, as small logo buttons over the cover's
   *  bottom right (0870, 0871). */
  socials?: SocialLinks;
  /** How far the cover reaches up behind the status bar and the page's bar
   *  (0873); 0 where the page keeps its own header. */
  coverInset?: number;
}) {
  const sharedCount = shared?.size ?? 0;
  return (
    <View className="gap-4">
      <ProfileCover
        source={cover}
        scrollY={scrollY}
        topInset={coverInset}
        topLeft={topLeft}
        bottomRight={
          <SocialLinksRow
            links={socials}
            variant={cover ? "media" : "floating"}
          />
        }
      >
        {topRight}
      </ProfileCover>

      <View className="gap-4 px-gutter">
        {/* The photo sits half on the cover with the counts beside it, as
            Instagram lays a profile out (user 2026-12-18, 0870: the same on
            everyone's page). */}
        <View
          className="flex-row items-end gap-3"
          style={{ marginTop: -AVATAR_OVERLAP - 16 }}
        >
          <ProfilePhoto
            name={name}
            avatar={avatar}
            ring={ring}
            onPress={onAvatarPress}
            onAdd={onAddStory}
          />
          {counts ? <View className="flex-1 pb-1">{counts}</View> : null}
        </View>

        <View className="gap-1">
          <Text variant="h2" weight="bold" accessibilityRole="header">
            {name}
          </Text>
          <MetaLine meta={meta} vitals={vitals} />
        </View>

        {bio ? <Text variant="body">{bio}</Text> : null}

        {/* Følg + Melding as one row of equal buttons under the bio (0870:
            beside the photo they did not fit and dropped under it). */}
        {actions ? <View className="flex-row gap-2">{actions}</View> : null}

        {interests.length > 0 ? (
          <View className="gap-2">
            <InterestsRow interests={interests} shared={shared} />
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

// The handle, then gender and nationality as icons only (user 2026-12-18:
// «Gender, nationality only need icons»; each still says its answer to a
// screen reader), then the part of town with its pin. Wraps on a narrow
// phone or Større tekst.
function MetaLine({
  meta,
  vitals,
}: {
  meta?: string;
  vitals?: readonly Vital[];
}) {
  const icons = (vitals ?? []).filter((v) => v.key !== "area");
  const area = vitals?.find((v) => v.key === "area");
  if (!meta && !vitals?.length) return null;
  return (
    <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
      {meta ? (
        <Text variant="label" weight="regular" tone="muted">
          {meta}
        </Text>
      ) : null}
      {icons.length > 0 ? (
        <View className="flex-row items-center gap-2">
          {icons.map((v) => (
            <View
              key={v.key}
              accessible
              accessibilityLabel={v.spoken}
              className="items-center justify-center"
            >
              {v.flag ? (
                <Text variant="title" importantForAccessibility="no">
                  {v.flag}
                </Text>
              ) : v.icon ? (
                <Icon name={v.icon} size="sm" tone="muted" />
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
      {area ? (
        <View
          accessible
          accessibilityLabel={area.spoken}
          className="flex-row items-center gap-1"
        >
          {area.icon ? <Icon name={area.icon} size="sm" tone="muted" /> : null}
          <Text variant="label" tone="muted">
            {area.label}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

// The interests on one line (user 2026-12-18, 0870: «if the interest is more
// than one row, it must start with numbers»): when they do not fit, the line
// scrolls sideways and starts with how many there are.
function InterestsRow({
  interests,
  shared,
}: {
  interests: readonly string[];
  shared?: ReadonlySet<string>;
}) {
  const [viewW, setViewW] = useState(0);
  const [contentW, setContentW] = useState(0);
  const overflow = viewW > 0 && contentW > viewW + 1;
  return (
    <ScrollView
      testID="profile-interests"
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -gutterPx }}
      contentContainerStyle={{ paddingHorizontal: gutterPx, gap: 8 }}
      onLayout={(e) => setViewW(e.nativeEvent.layout.width)}
      onContentSizeChange={(w) => setContentW(w)}
    >
      {overflow ? (
        <View
          accessible
          accessibilityLabel={`${interests.length} interesser`}
          className="min-h-8 flex-row items-center gap-1 rounded-full bg-ink px-3"
        >
          <Text variant="caption" weight="bold" tone="inverse">
            {interests.length}
          </Text>
          <Text variant="caption" tone="inverse">
            interesser
          </Text>
        </View>
      ) : null}
      {interests.map((i) => (
        <Chip
          key={i}
          label={i}
          size="sm"
          leading={<InterestDot label={i} />}
          selected={shared?.has(i) ?? false}
        />
      ))}
    </ScrollView>
  );
}

const PIN = palette.light as unknown as { ink: string; surface: string };
// Small chips (user 2026-12-18, 0870: «Make the interest smaller»).
const DOT = 18;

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
        size={11}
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
