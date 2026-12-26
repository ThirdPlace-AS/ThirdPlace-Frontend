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
  Icon,
  isPinGlyph,
  PinGlyph,
  Pressable,
  Section,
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
  photoName,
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
  onPressCover,
}: {
  name: string;
  /** The person's own name for the photo's initials, when `name` carries
   *  more (your age: «Test Walk, 31» gave «T3», phone walk 2026-12-20). */
  photoName?: string;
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
  /** The highlights row, above the bio (2026-12-19). */
  highlights?: ReactNode;
  /** Usernames on other networks, as small logo buttons over the cover's
   *  bottom right (0870, 0871). */
  socials?: SocialLinks;
  /** How far the cover reaches up behind the status bar and the page's bar
   *  (0873); 0 where the page keeps its own header. */
  coverInset?: number;
  /** Your own Profil: the empty band opens Rediger profil (0885). */
  onPressCover?: () => void;
}) {
  // The first flag sits on the photo's bottom left (user 2026-12-19: «The
  // nationality flag should be to the bottom left of the profile image»);
  // the rest stay under the name.
  const flag = vitals?.find((v) => v.flag);
  const lineVitals = flag ? vitals?.filter((v) => v !== flag) : vitals;
  return (
    <View className="gap-4">
      <ProfileCover
        source={cover}
        scrollY={scrollY}
        topInset={coverInset}
        onPressBand={onPressCover}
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
            name={photoName ?? name}
            avatar={avatar}
            ring={ring}
            onPress={onAvatarPress}
            onAdd={onAddStory}
            flag={flag}
          />
          {/* The @handle leads the counts row, on the line of «følgere ·
              følger · venner» (user 2026-12-19: «The @ must be aligned with
              the following text not number»). A long handle or Større tekst
              wraps the counts under it. */}
          {meta || counts ? (
            <View
              testID="profile-counts-row"
              className="flex-1 flex-row flex-wrap items-start gap-x-4 pb-1"
            >
              {meta ? (
                <View className="min-h-target max-w-full justify-center">
                  {/* Holds the numbers' line so the handle sits on the
                      words' line under it. */}
                  <Text
                    variant="title"
                    importantForAccessibility="no"
                    accessibilityElementsHidden
                  >
                    {" "}
                  </Text>
                  <Text
                    variant="caption"
                    weight="semibold"
                    numberOfLines={1}
                    testID="profile-handle"
                  >
                    {meta}
                  </Text>
                </View>
              ) : null}
              {counts}
            </View>
          ) : null}
        </View>

        <View className="gap-1">
          {/* The same name size as an account's header (AccountHeader):
              display, on the type scale (fix-all 2026-12-25). */}
          <Text variant="display" accessibilityRole="header">
            {name}
          </Text>
          <MetaLine vitals={lineVitals} />
        </View>
      </View>

      <View className="gap-4 px-gutter">
        {bio ? <Text variant="body">{bio}</Text> : null}

        {/* Følg + Melding as one row of equal buttons under the bio (0870:
            beside the photo they did not fit and dropped under it). */}
        {actions ? <View className="flex-row gap-2">{actions}</View> : null}

        {interests.length > 0 ? (
          <InterestsRow interests={interests} shared={shared} />
        ) : null}
      </View>

      {/* Høydepunkter under the interests (user 2026-12-19: «Put
          highlights under interest»), edge to edge as the row scrolls. */}
      {highlights}

      {hosted.length > 0 ? (
        <View className="px-gutter pt-2">
          {/* The same section title as Høydepunkter, Neste plan and the
              tab lists (0885; title since 1038, DESIGN_SYSTEM.md
              "Hierarchy and page layout"); the rail bleeds to the edges. */}
          <Section title="Arrangerer">
            <ScrollView
              horizontal
              style={{ marginHorizontal: -gutterPx }}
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
          </Section>
        </View>
      ) : null}
    </View>
  );
}

// Under the name: gender and nationality as icons only (user 2026-12-18:
// «Gender, nationality only need icons»; each still says its answer to a
// screen reader), then the part of town with its pin. Wraps on a narrow
// phone or Større tekst.
function MetaLine({ vitals }: { vitals?: readonly Vital[] }) {
  const icons = (vitals ?? []).filter((v) => v.key !== "area");
  const area = vitals?.find((v) => v.key === "area");
  if (!vitals?.length) return null;
  return (
    <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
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
          <Text variant="label" weight="medium" tone="muted">
            {area.label}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

// The interests as named chips (user 2026-12-25, walk 4 item 26: «Named
// interest chips», over the pins-only row of 0874/0885): each interest's
// catalogue glyph on its pin colour, then its name, wrapping to more lines.
// The ones the viewer shares come first, outlined with a check, and a screen
// reader hears «felles»; a line under the chips says how many are shared.
// Past MAX_SHOWN a «+N» chip shows the rest in place (no list page exists).
export const MAX_SHOWN = 8;

function InterestsRow({
  interests,
  shared,
}: {
  interests: readonly string[];
  shared?: ReadonlySet<string>;
}) {
  const [all, setAll] = useState(false);
  const isShared = (i: string) => shared?.has(i) ?? false;
  const ordered = [
    ...interests.filter(isShared),
    ...interests.filter((i) => !isShared(i)),
  ];
  const sharedCount = ordered.filter(isShared).length;
  const shown = all ? ordered : ordered.slice(0, MAX_SHOWN);
  const rest = ordered.length - shown.length;
  return (
    <View className="gap-2">
      <View testID="profile-interests" className="flex-row flex-wrap gap-2">
        {shown.map((i, k) => (
          <InterestChip
            key={i}
            testID={`profile-interest-${k}`}
            label={i}
            shared={isShared(i)}
          />
        ))}
        {rest > 0 ? (
          <Pressable
            testID="profile-interest-more"
            accessibilityRole="button"
            accessibilityLabel={`${rest} interesser til`}
            accessibilityHint="Viser alle interessene"
            onPress={() => setAll(true)}
            press="small"
            // 28 high (h-8 on NativeWind's 14 px rem): up to the 48 dp target.
            hitSlop={10}
            contentClassName="h-8 items-center justify-center rounded-full bg-surfaceMuted px-3"
          >
            <Text variant="caption" weight="semibold">
              +{rest}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {sharedCount > 0 ? (
        <Text variant="caption" tone="muted">
          {sharedCount === 1
            ? "1 felles interesse"
            : `${sharedCount} felles interesser`}
        </Text>
      ) : null}
    </View>
  );
}

const PIN = palette.light as unknown as { ink: string; surface: string };
const DOT = 20;
const DOT_GLYPH = 12;

// One interest: its own pin (its catalogue glyph on its pin group's colour,
// as the map's pins) and its name, read-only like a Tag. A shared one is
// outlined in ink with a check. An old label with no catalogue glyph keeps
// the name alone.
function InterestChip({
  label,
  shared,
  testID,
}: {
  label: string;
  shared: boolean;
  testID?: string;
}) {
  const interest = interestForLabel(label);
  const glyph =
    interest && isPinGlyph(interest.glyph) ? interest.glyph : undefined;
  const group = interest ? (INTEREST_PIN_GROUP[interest.id] ?? "social") : null;
  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={shared ? `${label}, felles` : label}
      className={`h-8 flex-row items-center gap-2 rounded-full border pr-3 ${
        glyph ? "pl-1" : "pl-3"
      } ${shared ? "border-ink bg-surface" : "border-transparent bg-surfaceMuted"}`}
    >
      {glyph && group ? (
        <View
          className="items-center justify-center rounded-full"
          style={{
            width: DOT,
            height: DOT,
            backgroundColor: pinGroupFill(group),
          }}
        >
          <PinGlyph
            name={glyph}
            size={DOT_GLYPH}
            color={PIN_GROUP_TONE[group] === "light" ? PIN.surface : PIN.ink}
          />
        </View>
      ) : null}
      <Text
        variant="caption"
        weight={shared ? "semibold" : "medium"}
        importantForAccessibility="no"
      >
        {label}
      </Text>
      {shared ? <Icon name="checkmark" size="sm" tone="ink" /> : null}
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
  flag,
}: {
  name: string;
  avatar?: ImageProps["source"];
  ring: RingState;
  onPress?: () => void;
  onAdd?: () => void;
  /** A nationality, drawn as its flag on the photo's bottom left. */
  flag?: Vital;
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
      {flag?.flag ? (
        <View
          testID="profile-flag"
          accessible
          accessibilityLabel={flag.spoken}
          className="absolute bottom-1 left-1 h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-surface"
        >
          <Text variant="label" weight="medium" importantForAccessibility="no">
            {flag.flag}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
