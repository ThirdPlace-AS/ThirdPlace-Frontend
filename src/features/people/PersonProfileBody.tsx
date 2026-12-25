import type { ImageProps } from "expo-image";
import { useEffect, useState, type ReactNode } from "react";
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
  Tag,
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
  const sharedCount = shared?.size ?? 0;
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
          <View className="gap-2">
            <InterestsRow interests={interests} shared={shared} />
            {sharedCount > 0 ? (
              <View className="flex-row items-center gap-1">
                {/* A small pin in the ink ring the shared pins wear (no
                    sparkle glyphs: DESIGN_SYSTEM.md §3 Icons); a bare ring
                    read as an empty radio (walk 2026-12-25). */}
                <View
                  className="items-center justify-center rounded-full border-2 border-ink"
                  style={LEGEND_PIN}
                >
                  <View className="rounded-full bg-muted" style={LEGEND_DOT} />
                </View>
                <Text variant="caption" tone="muted">
                  Felles interesser
                </Text>
              </View>
            ) : null}
          </View>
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

// The interests on one line as their pins alone, with how many there are
// at the line's right end (user 2026-12-18, 0870 «start with numbers», then
// 0874: «only show the icons and the amount … on the right»). The pins
// scroll sideways when they do not fit; the count stays put. A screen reader
// hears each interest's name; a shared one reads as selected.
// One line of interest pins (user 2026-12-19: «only show + and number of
// interest that don't fit within that one row»): as many as fit, then «+N»
// for the rest at the line's right end; tapping it shows them all. Every
// pin stays mounted so its width is known; the ones past the line are lifted
// out of the row and hidden.
const PIN_GAP = 8;
// «+N»'s width, kept free at the line's end: a 36 px pill, as wide as a pin
// with its ring, a little wider past nine.
const MORE_W = 44;
const HIDDEN = { position: "absolute", left: 0, opacity: 0 } as const;

function InterestsRow({
  interests,
  shared,
}: {
  interests: readonly string[];
  shared?: ReadonlySet<string>;
}) {
  const [rowW, setRowW] = useState(0);
  const [widths, setWidths] = useState<readonly number[]>([]);
  const [all, setAll] = useState(false);
  // A tapped pin's name, shown under the row for a moment (design review
  // 2026-12-19, 0885): the pins stay icons only, as the user asked (0874),
  // and a screen reader already hears each name.
  const [named, setNamed] = useState<string | null>(null);
  useEffect(() => {
    if (!named) return;
    const t = setTimeout(() => setNamed(null), NAME_MS);
    return () => clearTimeout(t);
  }, [named]);
  const shown = all
    ? interests.length
    : fitCount(interests.length, widths, rowW);
  const rest = interests.length - shown;
  return (
    <View className="gap-2">
      <View
        testID="profile-interests"
        className={
          all ? "flex-row flex-wrap items-center" : "flex-row items-center"
        }
        style={{ gap: PIN_GAP }}
        onLayout={(e) => setRowW(Math.round(e.nativeEvent.layout.width))}
      >
        {interests.map((i, k) => (
          <View
            key={i}
            testID={`profile-interest-${k}`}
            style={k < shown ? undefined : HIDDEN}
            // Lifted out and see-through, a hidden pin still lay over the
            // first ones and took their taps (review 2026-12-19, Profil #5).
            pointerEvents={k < shown ? "auto" : "none"}
            importantForAccessibility={
              k < shown ? "auto" : "no-hide-descendants"
            }
            accessibilityElementsHidden={k >= shown}
            onLayout={(e) => {
              const w = Math.round(e.nativeEvent.layout.width);
              setWidths((old) => {
                if (old[k] === w) return old;
                const next = [...old];
                next[k] = w;
                return next;
              });
            }}
          >
            <InterestPin
              label={i}
              shared={shared?.has(i) ?? false}
              onPress={() => setNamed((was) => (was === i ? null : i))}
            />
          </View>
        ))}
        {rest > 0 ? (
          <Pressable
            testID="profile-interest-more"
            accessibilityRole="button"
            accessibilityLabel={`${rest} interesser til`}
            accessibilityHint="Viser alle interessene"
            onPress={() => setAll(true)}
            hitSlop={8}
            // A muted fill: white on the white page drew no pill at all.
            className="ml-auto h-9 items-center justify-center rounded-full bg-surfaceMuted px-3"
            style={{ minWidth: MORE_W - 8 }}
          >
            <Text variant="caption" weight="bold">
              +{rest}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {named ? (
        <Text
          variant="caption"
          tone="muted"
          testID="profile-interest-name"
          importantForAccessibility="no"
          accessibilityElementsHidden
        >
          {shared?.has(named) ? `${named} · felles` : named}
        </Text>
      ) : null}
    </View>
  );
}

/** «Felles interesser»'s marker: a pin in its ink ring, small. */
const LEGEND_PIN = { width: 16, height: 16 };
const LEGEND_DOT = { width: 8, height: 8 };

/** How long a tapped pin's name stays. */
const NAME_MS = 2500;

/** How many pins fit on one line of `rowW`: all of them when they do, else
 *  as many as leave room for «+N». Until every width is known, all show
 *  (the row clips nothing for a frame). */
export function fitCount(
  n: number,
  widths: readonly number[],
  rowW: number,
): number {
  if (rowW <= 0 || widths.length < n || widths.some((w) => w == null)) return n;
  const right = (k: number) =>
    widths.slice(0, k).reduce((a, w) => a + w, 0) +
    PIN_GAP * Math.max(0, k - 1);
  if (right(n) <= rowW) return n;
  const room = rowW - MORE_W - PIN_GAP;
  let k = 0;
  while (k < n && right(k + 1) <= room) k++;
  return k;
}

const PIN = palette.light as unknown as { ink: string; surface: string };
// An interest's pin, alone now that the name is gone (0874): 26 px (user
// 2026-12-19: «Make the interest smaller»; was 32).
const DOT = 26;
const DOT_GLYPH = 14;

// An interest's own pin (its catalogue glyph on its pin group's colour), so
// it reads like the map's pins (user 2026-12-18: interests shown "in a more
// interesting way"); one shared with you gets an ink ring. An old label with
// no catalogue glyph keeps a small text chip.
function InterestPin({
  label,
  shared,
  onPress,
}: {
  label: string;
  shared: boolean;
  /** Shows the name under the row (0885). */
  onPress: () => void;
}) {
  const interest = interestForLabel(label);
  if (!interest || !isPinGlyph(interest.glyph))
    return <Tag label={label} icon={shared ? "checkmark" : undefined} />;
  const group = INTEREST_PIN_GROUP[interest.id] ?? "social";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: shared }}
      accessibilityHint="Viser navnet"
      onPress={onPress}
      feedback="none"
      // 30 px with its ring: up to the 44 px target.
      hitSlop={7}
      contentClassName={
        shared
          ? "rounded-full border-2 border-ink"
          : "rounded-full border-2 border-transparent"
      }
    >
      <View
        className="items-center justify-center rounded-full"
        style={{
          width: DOT,
          height: DOT,
          backgroundColor: pinGroupFill(group),
        }}
      >
        <PinGlyph
          name={interest.glyph}
          size={DOT_GLYPH}
          color={PIN_GROUP_TONE[group] === "light" ? PIN.surface : PIN.ink}
        />
      </View>
    </Pressable>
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
