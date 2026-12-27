// Experience page body (Phase 11 G5, rebuilt in Phase 12 H4), shared by the
// map's experience sheet/page and the Sveip page. Order, look and behaviour
// follow the founder's reference video (benchmark only): inset gallery →
// centred title, description, rating line and chips → icon rows (host, where,
// duration + language, what's included, participants, group)
// → Vurderinger → … → footer links. Founder rule (2026-11-06): no fact
// appears twice; everything a creator enters in Legg til shows once. The join
// action lives in the host's floating ExperienceJoinBar card.
import type { Href } from "expo-router";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type ComponentRef,
} from "react";
import {
  useSheetStageFirst,
  useSheetStageReady,
} from "@/components/map/sheetStage";
import { useSharedValue } from "react-native-reanimated";
import { View, useWindowDimensions } from "react-native";
import { MomentsRow } from "@/components/stories/StoryRows";
import {
  Gesture,
  GestureDetector,
  ScrollView as RailScrollView,
} from "react-native-gesture-handler";

import {
  BlockSheet,
  ItemActionsSheet,
  ReportSheet,
} from "@/components/actions/ActionSheets";
import { useGuestGate } from "@/components/useGuestGate";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { usePageScroll } from "@/components/pageScroll";
import { ReviewsSection } from "@/components/reviews/ReviewsSection";
import { FaceStack } from "@/components/FaceStack";
import {
  Divider,
  Avatar,
  Icon,
  PhotoViewer,
  Section,
  Text,
  Pressable as UIPressable,
  Skeleton,
  startPulse,
  stopPulse,
  type IconName,
  type Rect,
  Button,
  useOriginRect,
  LINK_SLOP,
  LINK_TARGET,
  useTitleWrap,
  Tag,
} from "@/components/ui";
import {
  PLACE_KIND_LABEL,
  areaLabel,
  chatForExperience,
  chats,
  groupById,
  personById,
  placeById,
  ratingOf,
  reviewsForExperience,
  type MockExperience,
  type MockPerson,
} from "@/fixtures";
import { isHostedByMe, useCreatedVersion } from "@/fixtures/created";
import { libImage } from "@/fixtures/images";
import {
  hasScore,
  membersLabel,
  ratingShort,
  ratingSpoken,
  ratingTag,
  reviewCountLabel,
} from "@/lib/format";
import { isFull } from "@/lib/going";
import { useMinute } from "@/hooks/useMinute";
import { useMapInvitedBy } from "@/lib/inviteParam";
import { whenLabel } from "@/lib/whenLabel";
import { useElevation, useRaisedEdge } from "@/theme";

import { useExperienceJoin } from "../map/hooks/useExperienceJoin";
import { useGoing } from "../map/hooks/useGoing";
import { useGuestMode } from "../map/hooks/useGuestMode";
import {
  ITEM_TYPE_ICON,
  experienceKindLabel,
  experienceTypeLabel,
} from "../map/services/itemType";
import { PhotoPager } from "../map/PhotoPager";
import type { SheetTarget } from "../map/sheetTypes";
import {
  AvailabilitySection,
  ChatSection,
  ItinerarySection,
  MeetingSection,
  ThingsToKnowSection,
} from "./ExperienceSections";
import { peekProps } from "@/features/people/profilePeek";
import { ExperienceRailCard, RAIL_CARD_STEP } from "./ExperienceRailCard";
import { JoinedCard } from "./JoinedCard";
import { seatsAt, useJoinSession } from "./joinedActions";
import { hostPerson, moreExperiences, nextTimeLabel } from "./experienceMeta";

import type { PhotoSource } from "@/fixtures/photoSource";
/** Height of the page top bar below the status bar (the route page and the
 *  map sheet's top snap share it so both pages line up). */
export const PAGE_BAR_ROW = 52;

export type ExperiencePageProps = {
  exp: MockExperience;
  /** Opens a short sub-view in a sheet (attendees, check-in, host tools). */
  onOpen: (target: SheetTarget) => void;
  /** Leaves to another page: place, group, another experience, host
   *  profile, chat, all reviews (Phase 12 H4c: full entities are pages). */
  onNavigate: (href: Href) => void;
  /** Leaves out the photo gallery (Sveip's details show the card's photo
   *  above the page). */
  hideGallery?: boolean;
  /** Who invited the viewer (a person id, from a Varsler invite's
   *  `invitedBy` param): «<Name> inviterte deg» at the top of the body.
   *  The map's page sheet leaves it out and reads the map's open invite. */
  invitedBy?: string | null;
  /** Legg til's last step (review PR-07, 0525): the page as others will see
   *  it, built from the draft. Nothing that acts is shown (join, chat,
   *  reviews, report, other experiences); each part has «Endre», which goes
   *  back to the wizard step that holds it. */
  preview?: {
    onEdit: (part: ExperiencePart) => void;
    /** Shown under the title's Endre links (the short page's «Legg til
     *  stemning og program»). */
    afterTitle?: ReactNode;
  };
};

/** «<Name> inviterte deg» over the title of an experience opened from a
 *  Varsler invite (walk 4, user 2026-12-25: «Invite Godta/Avslå»). */
function InvitedBy({ person }: { person: MockPerson }) {
  return (
    <View
      accessible
      accessibilityLabel={`${person.name} inviterte deg`}
      className="flex-row items-center justify-center gap-2"
    >
      <Avatar
        name={person.name}
        source={libImage(person.avatar)}
        size="sm"
        decorative
      />
      <Text variant="label">{`${person.name} inviterte deg`}</Text>
    </View>
  );
}

/** The parts of an experience the Add wizard edits, one step each. */
export type ExperiencePart =
  | "photos"
  | "about"
  | "mood"
  | "when"
  | "where"
  | "frame"
  | "price"
  | "plan";

/** "1 time" → "Ca. 1 time"; "Hele dagen" stays. */
export function durationLabel(exp: Pick<MockExperience, "duration">): string {
  return exp.duration === "Hele dagen" ? exp.duration : `Ca. ${exp.duration}`;
}

/** ["a", "b", "c"] → "a, b og c". */
export function joinList(items: readonly string[]): string {
  return items.length > 1
    ? `${items.slice(0, -1).join(", ")} og ${items[items.length - 1]}`
    : (items[0] ?? "");
}

/** ["Norsk", "Engelsk"] → "Holdes på norsk og engelsk". */
export function languageLabel(exp: Pick<MockExperience, "languages">): string {
  const list = joinList(exp.languages.map((x) => x.toLowerCase()));
  return `Holdes på ${list || "norsk"}`;
}

/**
 * ["En kopp kaffe", "Litt bakst"] → "En kopp kaffe og litt bakst". An item
 * that holds its own "og" keeps the list readable with commas:
 * ["Inngang", "Kaffe og kake"] → "Inngang, kaffe og kake", and
 * ["Tråd og knapper", "Kaffe"] → "Tråd og knapper, og kaffe".
 */
export function includedLabel(exp: Pick<MockExperience, "included">): string {
  const items = exp.included.map((x, i) =>
    i === 0 ? x : x.charAt(0).toLowerCase() + x.slice(1),
  );
  const hasOg = (x: string) => /(^|\s)og(\s|$)/.test(x);
  const last = items[items.length - 1] ?? "";
  if (items.length > 1 && hasOg(last)) return items.join(", ");
  if (items.length > 2 && items.slice(1, -1).some(hasOg))
    return `${items.slice(0, -1).join(", ")}, og ${last}`;
  return joinList(items);
}

/** Vibes first, then tags that are not already a vibe (no chip twice). */
export function experienceChips(
  exp: Pick<MockExperience, "vibes" | "tags" | "format" | "days">,
): string[] {
  // The top bar already says what an Arrangement is ("Festival · Kolsås"),
  // so a tag naming it is not repeated as a chip (Phase 19).
  const seen = new Set<string>(
    exp.format === "event" ? [experienceTypeLabel(exp).toLowerCase()] : [],
  );
  return [...exp.vibes, ...exp.tags].filter((c) => {
    const k = c.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function ExperiencePage({
  exp,
  onOpen,
  onNavigate,
  hideGallery = false,
  preview,
  invitedBy,
}: ExperiencePageProps) {
  const elev = useElevation();
  const mapInviter = useMapInvitedBy(exp.id);
  const inviter = preview
    ? undefined
    : personById(invitedBy ?? mapInviter ?? undefined);
  // In the map sheet: the open shows the gallery (what the peek shows), the
  // first rows come once the sheet rests, the rest a moment later (0381).
  const first = useSheetStageFirst();
  const edge = useRaisedEdge();
  const ready = useSheetStageReady();
  const [user] = useExperienceJoin(
    exp.id,
    exp.status === "joined" ? "joined" : "none",
  );
  const [sheet, setSheet] = useState<"help" | "report" | "block" | null>(null);
  // Messaging, reporting and blocking are personal (founder 2026-11-19 Q1).
  const { gate, prompt: signInPrompt } = useGuestGate();
  const { isGuest } = useGuestMode();
  const place = placeById(exp.placeId);
  const group = groupById(exp.groupId);
  const host = hostPerson(exp);
  const hostName = host?.name ?? exp.host;
  // The viewer hosts it (0464): Administrer, and no message, report or block
  // aimed at themselves.
  const mine = isHostedByMe(exp.id);
  // Seats at the picked time, as the join card counts them (controls
  // review 2026-12-24, item 15).
  const { session } = useJoinSession(exp);
  const { taken } = seatsAt(exp, session, user === "joined");
  const goingFaces = useGoing(exp.id);
  const cancelled = exp.status === "cancelled";
  const reviews = reviewsForExperience(exp.id);
  const { score, count } = ratingOf(reviews);
  // Lists over every experience and chat: worked out once per page (speed
  // pass 0348), with each suggestion's rating.
  // Something made in Legg til joins the list (review of the speed pass).
  const created = useCreatedVersion();
  // Worked out only once the lower part shows.
  const more = useMemo(
    () =>
      ready && !preview
        ? moreExperiences(exp).map((e) => ({
            e,
            r: ratingOf(reviewsForExperience(e.id)),
          }))
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- created: an experience made in Legg til
    [exp, created, ready, preview],
  );
  // The rating link brings the page's own reviews into view (Airbnb
  // tap-through 2026-11-26); without a scrolling host, or before they have
  // mounted, it opens all reviews as before.
  const reviewsAnchor = useRef<ComponentRef<typeof View>>(null);
  const pageScroll = usePageScroll();
  const toReviews = () => {
    if (!pageScroll?.scrollToAnchor(reviewsAnchor.current))
      onNavigate(reviewsHref);
  };
  const reviewsHref = `/experience/${exp.id}/reviews` as Href;
  // The first fact row says when (B1); its tap scrolls to Ledige tider,
  // only where the page has a scroll host and the times are shown.
  // Read each minute, so a page left open moves on once a time starts.
  const minute = useMinute();
  const nextTime = useMemo(
    () => (cancelled ? null : nextTimeLabel(exp, new Date(minute * 60_000))),
    [exp, cancelled, minute],
  );
  const timesAnchor = useRef<ComponentRef<typeof View>>(null);
  const toTimes =
    pageScroll && !cancelled
      ? () => {
          pageScroll.scrollToAnchor(timesAnchor.current);
        }
      : undefined;
  // The direct chat with the host, matched by person (Phase 19: with many
  // hosts a first name is no longer enough).
  const dm =
    ready && host
      ? chats.find((c) => c.type === "dm" && c.personId === host.id)
      : undefined;
  // One way to message the host: Om verten's «Send melding til …» opens the
  // chat with them (whole-app review 2026-12-19, Detail #2; the «Har du
  // spørsmål?» row went, founder 2026-12-25).
  const messageHost =
    mine || preview
      ? undefined
      : gate("sende melding til verten", () =>
          onNavigate((dm ? `/chat/${dm.id}` : "/chat") as Href),
        );
  // An Arrangement names who puts it on (a club or a business).
  const organizer =
    exp.format === "event" ? placeById(exp.organizerPlaceId) : undefined;
  const chips = experienceChips(exp);
  // In the preview a row's tap edits its part, and the row says «Endre».
  const edit = (part: ExperiencePart) =>
    preview ? () => preview.onEdit(part) : undefined;
  const action = preview ? "Endre" : undefined;

  return (
    // 32 between sections (Airbnb tap-through 2026-11-26: more air around
    // the dividers than our 24).
    <View className="gap-8">
      {/* The photo and the title 24 apart, as on Airbnb's experience page
          (benchmark 2026-11-29, 0611); the sections keep 32. */}
      <View className="gap-6">
        {hideGallery ? null : (
          <HeroGallery title={exp.title} photos={exp.photos} />
        )}
        {preview ? (
          <EditLinks
            links={[
              { label: "bildene", onPress: () => preview.onEdit("photos") },
            ]}
          />
        ) : null}

        {first && inviter ? <InvitedBy person={inviter} /> : null}

        {/* Title block, centred as in the reference: the 26 px title, the
            description and rating line at Airbnb's smaller sizes, 12 apart
            as in the Airbnb app (phone, 2026-11-29). */}
        {first ? (
          <View className="items-center gap-3 px-2">
            <Text
              variant="display"
              weight="semibold"
              className="text-center"
              accessibilityRole="header"
            >
              {exp.title}
            </Text>
            <Text
              variant="label"
              weight="regular"
              tone="muted"
              className="text-center"
            >
              {exp.about}
            </Text>
            {count > 0 ? (
              <UIPressable
                accessibilityRole="link"
                accessibilityLabel={`${ratingSpoken(score, count)}, ${reviewCountLabel(count)}. Gå til vurderingene`}
                onPress={toReviews}
                hitSlop={LINK_SLOP}
                contentClassName="mt-1 flex-row items-center gap-1"
              >
                {hasScore(count) ? (
                  <Icon name="star" size="sm" tone="ink" />
                ) : null}
                <Text variant="caption" weight="semibold">
                  {ratingShort(score, count)}
                </Text>
                <Text variant="caption" tone="muted">
                  ·
                </Text>
                <Text variant="caption" weight="semibold">
                  {reviewCountLabel(count)}
                </Text>
              </UIPressable>
            ) : null}
            <View
              // One stop for all the tags, as on the place page (TalkBack
              // walk 2026-12-24).
              accessible
              accessibilityLabel={chips.join(", ")}
              className="mt-1 flex-row flex-wrap justify-center gap-2"
            >
              {/* Small grey tags, like the Airbnb app's pill under the
                  rating (user 2026-11-29, 0614). */}
              {chips.map((c) => (
                <Tag key={c} label={c} />
              ))}
            </View>
          </View>
        ) : (
          <ExperienceSkeleton />
        )}
      </View>

      {first ? (
        <>
          {preview ? (
            <EditLinks
              links={[
                { label: "teksten", onPress: () => preview.onEdit("about") },
                { label: "stemningen", onPress: () => preview.onEdit("mood") },
              ]}
            />
          ) : null}
          {preview?.afterTitle ?? null}

          {/* Cancelled (controls review 2026-12-24, item 45): said under the
              title; the times and the calendar link leave the page. */}
          {cancelled ? (
            <View
              accessible
              accessibilityRole="alert"
              className="flex-row items-center gap-3 rounded-sm bg-danger/10 p-4"
            >
              <Icon name="close-circle-outline" size="md" tone="danger" />
              <View className="flex-1 gap-1">
                <Text variant="label" tone="danger">
                  Avlyst
                </Text>
                <Text variant="label" weight="regular" tone="muted">
                  Denne opplevelsen blir ikke noe av.
                </Text>
              </View>
            </View>
          ) : null}

          {/* PR-03: once joined, the page says so and keeps the next steps.
              Not for a guest or the host, nor once it is cancelled. */}
          {user === "joined" && !mine && !isGuest && !cancelled ? (
            <JoinedCard experience={exp} />
          ) : null}

          <Divider />

          {/* Icon rows (the reference's host / where / time / included / review). */}
          <View className="gap-1">
            <InfoRow
              leading={
                <Avatar
                  name={hostName}
                  source={host ? libImage(host.avatar) : undefined}
                  size="md"
                  decorative
                />
              }
              title={`Vert: ${hostName}`}
              peekId={preview ? undefined : host?.id}
              subtitle={
                host?.area ? `Bor på ${host.area}` : "Arrangerer opplevelsen"
              }
              onPress={
                host && !preview
                  ? () => onNavigate(`/people/${host.id}` as Href)
                  : undefined
              }
            />
            {organizer ? (
              <InfoRow
                icon={ITEM_TYPE_ICON[organizer.kind]}
                title={`Arrangør: ${organizer.name}`}
                subtitle={`${PLACE_KIND_LABEL[organizer.kind]} · ${areaLabel(organizer.coord)}`}
                onPress={() => onNavigate(`/place/${organizer.id}` as Href)}
              />
            ) : null}
            <InfoRow
              icon="location-outline"
              title={place?.name ?? exp.meetingPoint.name}
              subtitle={areaLabel(exp.meetingPoint.coord)}
              onPress={
                edit("where") ??
                (place
                  ? () => onNavigate(`/place/${place.id}` as Href)
                  : undefined)
              }
              action={action}
            />
            {/* When it is, first thing people decide on (info walk B1):
                the next time and its hours, then how long and the
                language. A tap brings Ledige tider into view. */}
            <InfoRow
              icon={nextTime ? "calendar-outline" : "time-outline"}
              title={nextTime?.title ?? durationLabel(exp)}
              subtitle={
                nextTime
                  ? `${nextTime.hours ?? durationLabel(exp)} · ${languageLabel(exp)}`
                  : languageLabel(exp)
              }
              // Hours and two languages run past one line on a phone
              // (phone walk 2026-12-27, 1125): wrap, never cut the language.
              lines={2}
              onPress={edit("when") ?? toTimes}
              action={action}
            />
            {/* Nothing included: no empty row on the page (emulator walk
                2026-12-26, a new experience showed the title alone); the
                preview keeps it so the host can add some. */}
            {exp.included.length > 0 || preview ? (
              <InfoRow
                icon="clipboard-outline"
                title="Hva er inkludert"
                subtitle={includedLabel(exp) || "Ikke lagt til ennå."}
                lines={2}
                onPress={edit("plan")}
                action={action}
              />
            ) : null}
            {/* «Siste anmeldelse» left: it repeated the Vurderinger rail
                (controls review 2026-12-24, item 50). Who is going shows
                as faces (item 49). */}
            <InfoRow
              icon="people-outline"
              leading={
                !preview && goingFaces.count > 0 ? (
                  <View className="w-11 items-start">
                    <FaceStack faces={goingFaces.faces.slice(0, 2)} />
                  </View>
                ) : undefined
              }
              title={
                preview
                  ? `${exp.capacity} plasser`
                  : `${taken} av ${exp.capacity} plasser tatt`
              }
              subtitle={preview ? undefined : "Se deltakere"}
              onPress={
                edit("frame") ??
                (() => onOpen({ kind: "attendees", id: exp.id }))
              }
              action={action}
            />
            {/* Se over (A2): the price shows on the page's booking card,
                which the preview leaves out, so it gets its own row. */}
            {preview ? (
              <InfoRow
                icon="pricetag-outline"
                title={
                  exp.priceNok ? `${exp.priceNok} kr per person` : "Gratis"
                }
                subtitle={exp.priceNok ? exp.cancellation : undefined}
                onPress={edit("price")}
                action={action}
              />
            ) : null}
            {group ? (
              <InfoRow
                icon="people-outline"
                title={group.name}
                subtitle={`Gruppe · ${membersLabel(group.memberCount)}`}
                onPress={() => onNavigate(`/group/${group.id}` as Href)}
              />
            ) : null}
          </View>
        </>
      ) : null}

      {/* Below the first screen: in the map sheet, a moment after it has
          come to rest (R3a, 0381, src/components/map/sheetStage.ts). */}
      {ready ? (
        <>
          {preview ? null : (
            <MomentsRow tag={{ kind: "experience", id: exp.id }} />
          )}
          <Divider />

          <PreviewPart preview={preview} label="stegene" onEdit={edit("plan")}>
            {preview && exp.itinerary.length === 0 ? (
              // Se over with no programme (phone check of 0807: an empty
              // gap above «Endre programmet», now «Endre stegene»): say it is not there yet.
              <Section size="medium" title="Hva dere skal gjøre">
                <Text variant="body" tone="muted">
                  Ikke lagt til ennå.
                </Text>
              </Section>
            ) : (
              <ItinerarySection exp={exp} />
            )}
          </PreviewPart>

          <Divider />

          {/* A new experience has no reviews: the preview leaves them out. */}
          {preview ? null : (
            <>
              <View ref={reviewsAnchor} collapsable={false}>
                <ReviewsSection
                  reviews={reviews}
                  onShowAll={() => onNavigate(reviewsHref)}
                  onWrite={gate("skrive en anmeldelse", () =>
                    onNavigate(`/review/experience/${exp.id}` as Href),
                  )}
                />
              </View>

              <Divider />
            </>
          )}

          {cancelled ? null : (
            <>
              <PreviewPart
                preview={preview}
                label="tiden"
                onEdit={edit("when")}
              >
                <View ref={timesAnchor} collapsable={false}>
                  <AvailabilitySection exp={exp} />
                </View>
              </PreviewPart>

              <Divider />
            </>
          )}

          <PreviewPart
            preview={preview}
            label="møtestedet"
            onEdit={edit("where")}
          >
            <MeetingSection
              exp={exp}
              onShowOnMap={() =>
                onNavigate(
                  `/map?focus=experience:${exp.id}&peek=1&at=${Date.now()}` as Href,
                )
              }
            />
          </PreviewPart>

          {preview ? null : (
            <ChatSection
              chat={chatForExperience(exp.id)}
              onNavigate={onNavigate}
            />
          )}

          {more.length > 0 ? (
            <Section size="medium" title="Flere opplevelser i området">
              <RailScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                snapToInterval={RAIL_CARD_STEP}
                decelerationRate="fast"
                // Plain style: the gap and fixed card width must hold on a
                // cold start (className on the scroll content was dropped).
                contentContainerStyle={{ gap: 12 }}
              >
                {more.map(({ e, r }) => {
                  // When it is, as every other experience card leads with
                  // (info walk B4: the rail gave the duration); a full one
                  // says so in place of its price (A4).
                  const when = whenLabel(e);
                  const full = isFull(e);
                  const price = full
                    ? "Fullt"
                    : e.priceNok
                      ? `${e.priceNok} kr`
                      : "Gratis";
                  return (
                    <ExperienceRailCard
                      key={e.id}
                      title={e.title}
                      photo={e.photos[0]}
                      label={[
                        e.title,
                        experienceKindLabel(e),
                        when,
                        price,
                        ratingSpoken(r.score, r.count),
                      ]
                        .filter(Boolean)
                        .join(", ")}
                      lines={[
                        `${experienceKindLabel(e)} · ${when}`,
                        [price, ratingTag(r.score, r.count)]
                          .filter(Boolean)
                          .join(" · "),
                      ]}
                      onPress={() => onNavigate(`/experience/${e.id}` as Href)}
                    />
                  );
                })}
              </RailScrollView>
            </Section>
          ) : null}

          {/* Om verten: a centred card, then the bio and the message button, as
          in the reference. */}
          <Section size="medium" title="Om verten">
            <UIPressable
              accessibilityRole="button"
              accessibilityLabel={
                preview ? `${hostName}, vert` : `${hostName}, vert. Se profilen`
              }
              {...(preview ? {} : peekProps(host?.id))}
              onPress={
                host && !preview
                  ? () => onNavigate(`/people/${host.id}` as Href)
                  : undefined
              }
              press="card"
              contentClassName={`items-center gap-2 rounded-lg ${edge} bg-surface px-4 py-8`}
              contentStyle={elev.card}
            >
              <Avatar
                name={hostName}
                source={host ? libImage(host.avatar) : undefined}
                size="xl"
                decorative
              />
              {/* One step under the page title (founder 2026-12-25: the
                  display size, as on the Airbnb app's host card, competed
                  with the title). */}
              <Text variant="h1" className="text-center">
                {hostName}
              </Text>
              {/* No «Vert · area» caption (layout review 2026-12-24: shown
                  once, in the heading and the host row). */}
            </UIPressable>
            {host?.bio ? <Text variant="body">{host.bio}</Text> : null}
            {mine || preview ? null : (
              <Button
                label={`Send melding til ${hostName.split(" ")[0]}`}
                variant="secondary"
                onPress={messageHost}
              />
            )}
          </Section>

          <Divider />

          <PreviewPart preview={preview} label="rammene" onEdit={edit("frame")}>
            <ThingsToKnowSection exp={exp} />
          </PreviewPart>

          {preview ? null : <Divider />}

          {/* Footer links. No "Sjekk inn når du er der": with no GPS
              arrival check it always said "Du er fremme!" (review
              2026-11-18 C2, #5). CheckinContent stays for when the check
              exists (C-Q1). */}
          {preview ? null : (
            <View className="gap-1">
              {/* Only for the host (0464: anyone could open the host view). */}
              {mine ? (
                <FooterLink
                  icon="settings-outline"
                  label="Administrer"
                  onPress={() => onOpen({ kind: "host", id: exp.id })}
                />
              ) : null}
              {/* Help, report and block behind one quiet link (Airbnb
                  tap-through 2026-11-26: three underlined rows read louder
                  than the page). Phase 18's help from this experience
                  stays the first choice; the host sees help only. */}
              <FooterLink
                quiet
                icon={mine ? "help-buoy-outline" : "flag-outline"}
                label={
                  mine ? "Få hjelp med opplevelsen" : "Få hjelp eller rapporter"
                }
                onPress={() =>
                  mine
                    ? onNavigate(`/settings/support?about=${exp.id}` as Href)
                    : setSheet("help")
                }
              />
            </View>
          )}

          {sheet === "help" ? (
            <ItemActionsSheet
              title="Få hjelp eller rapporter"
              onClose={() => setSheet(null)}
              actions={[
                {
                  label: "Få hjelp med opplevelsen",
                  icon: "help-buoy-outline",
                  afterClose: true,
                  onPress: () =>
                    onNavigate(`/settings/support?about=${exp.id}` as Href),
                },
                {
                  label: "Rapporter opplevelsen",
                  icon: "flag-outline",
                  afterClose: true,
                  onPress: gate("rapportere", () => setSheet("report")),
                },
                {
                  label: `Blokker ${hostName.split(" ")[0]}`,
                  icon: "ban-outline",
                  afterClose: true,
                  destructive: true,
                  onPress: gate("blokkere", () => setSheet("block")),
                },
              ]}
            />
          ) : null}
          {sheet === "report" ? (
            <ReportSheet onClose={() => setSheet(null)} />
          ) : null}
          {sheet === "block" ? (
            <BlockSheet
              name={hostName}
              personId={host?.id}
              onClose={() => setSheet(null)}
            />
          ) : null}
          {signInPrompt}
        </>
      ) : null}
    </View>
  );
}

/**
 * What shows under the photo while the map's page sheet slides up (stage
 * 0, before the title and rows mount): the Airbnb app's loading page, bars
 * for the title and description and three rows of a circle and two lines
 * (user 2026-11-29, 0614). One pulse for every block.
 */
function ExperienceSkeleton() {
  const pulse = useSharedValue(0.55);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    startPulse(pulse);
    return () => stopPulse(pulse);
  }, [pulse, reduced]);
  return (
    <View
      accessible
      accessibilityLabel="Laster"
      accessibilityState={{ busy: true }}
      className="gap-8"
    >
      <View className="items-center gap-3 px-2">
        <Skeleton pulse={pulse} height={26} width="85%" rounded="sm" />
        <Skeleton pulse={pulse} height={26} width="95%" rounded="sm" />
        <Skeleton pulse={pulse} height={14} width="40%" rounded="sm" />
      </View>
      <Divider />
      <View className="gap-6">
        {[0, 1, 2].map((i) => (
          <View key={i} className="flex-row items-center gap-4">
            <Skeleton pulse={pulse} height={40} width={40} rounded="full" />
            <View className="flex-1 gap-2">
              <Skeleton pulse={pulse} height={14} width="45%" rounded="sm" />
              <Skeleton pulse={pulse} height={12} width="75%" rounded="sm" />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

// Inset gallery (radius 24) that pages with dots; a tap opens the full-screen
// viewer at the shown photo, grown out of the gallery (0457).
export function HeroGallery({
  title,
  photos,
}: {
  title: string;
  photos: PhotoSource[];
}) {
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);
  const [from, setFrom] = useState<Rect | null>(null);
  const [galleryRef, measureGallery] = useOriginRect();
  const open = () =>
    measureGallery((rect) => {
      setFrom(rect);
      setViewer(page);
    });
  const tap = Gesture.Tap()
    .runOnJS(true)
    .onEnd((_e, ok) => {
      if (ok) open();
    });
  return (
    <>
      <GestureDetector gesture={tap}>
        <View
          ref={galleryRef}
          accessible
          accessibilityRole="imagebutton"
          accessibilityLabel={`${title}, ${photos.length} ${photos.length === 1 ? "bilde" : "bilder"}. Åpne bildene`}
          // Which photo shows (HIG review PAGES-10, 0841).
          accessibilityValue={
            photos.length > 1
              ? { text: `bilde ${page + 1} av ${photos.length}` }
              : undefined
          }
          accessibilityActions={[{ name: "activate" }]}
          onAccessibilityAction={open}
          className="-mx-1 overflow-hidden bg-surfaceMuted"
          // 20 from the screen edges, 4 wider than the page's 24 dp sides,
          // and 0.95 as tall as wide: Airbnb's experience photo (benchmark
          // 2026-11-29, 0611).
          // Radius 24, the Airbnb app's photo corner (0614): between our lg
          // (20) and xl (32), so set here rather than as a token.
          style={{
            height: Math.round((width - 40) * 0.95),
            borderRadius: 24,
          }}
        >
          <PhotoPager photos={photos} onIndexChange={setPage} />
        </View>
      </GestureDetector>
      <PhotoViewer
        photos={photos}
        index={viewer}
        onClose={() => setViewer(null)}
        label={title}
        from={from}
      />
    </>
  );
}

export function InfoRow({
  icon,
  leading,
  title,
  subtitle,
  lines = 1,
  onPress,
  action,
  peekId,
}: {
  icon?: IconName;
  leading?: React.ReactNode;
  title: string;
  subtitle?: string;
  lines?: number;
  onPress?: () => void;
  /** A word in place of the chevron (the Add preview's «Endre»). */
  action?: string;
  /** A person row: a long press peeks at their profile (profilePeek.ts). */
  peekId?: string;
}) {
  const titleWrap = useTitleWrap();
  const body = (
    <>
      {/* The Airbnb app's fact rows (phone, 2026-11-29): a big icon, the
          title 14 px medium and the subtitle 14 px muted, about 60 apart. */}
      <View className="h-11 w-11 items-center justify-center">
        {leading ?? (icon ? <Icon name={icon} size="xl" tone="ink" /> : null)}
      </View>
      <View className="flex-1">
        {/* Two lines at larger text (HIG review PAGES-12). */}
        <Text variant="label" weight="medium" {...titleWrap}>
          {title}
        </Text>
        {subtitle ? (
          <Text
            variant="label"
            weight="regular"
            tone="muted"
            numberOfLines={lines}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {onPress && action ? (
        <Text variant="label">{action}</Text>
      ) : onPress ? (
        <Icon name="chevron-forward" size="md" tone="muted" />
      ) : null}
    </>
  );
  const spoken = subtitle ? `${title}, ${subtitle}` : title;
  return onPress ? (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={action ? `${action}: ${spoken}` : spoken}
      onPress={onPress}
      {...peekProps(peekId)}
      contentClassName="flex-row items-center gap-4 rounded-sm py-2"
      press="card"
    >
      {body}
    </UIPressable>
  ) : (
    <View
      accessible
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      className="flex-row items-center gap-4 py-2"
    >
      {body}
    </View>
  );
}

export function FooterLink({
  icon,
  label,
  onPress,
  quiet = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  /** Help and safety: smaller and muted, so it does not compete with the
   *  page (Airbnb's «Rapporter denne annonsen»). */
  quiet?: boolean;
}) {
  return (
    <UIPressable
      accessibilityRole="button"
      onPress={onPress}
      contentClassName="flex-row items-center gap-3 py-3"
      press="card"
    >
      <Icon
        name={icon}
        size={quiet ? "sm" : "md"}
        tone={quiet ? "muted" : "ink"}
      />
      <Text
        variant="label"
        weight={quiet ? "regular" : "semibold"}
        tone={quiet ? "muted" : undefined}
        className="flex-1"
      >
        {label}
      </Text>
    </UIPressable>
  );
}

// The Add preview's «Endre» links (review PR-07, 0525): label-weight words at
// the end of a part, each going back to the step that holds it.
export function EditLinks({
  links,
}: {
  links: { label: string; onPress: () => void }[];
}) {
  return (
    // On the page's left edge and wrapping at larger text, like the links in
    // the part above (walk 2026-12-25: right-aligned, they floated apart
    // from «Se alle tider» and «Legg til i kalender»).
    <View className="flex-row flex-wrap gap-x-6">
      {links.map((l) => (
        <UIPressable
          key={l.label}
          accessibilityRole="button"
          accessibilityLabel={`Endre ${l.label}`}
          hitSlop={LINK_SLOP}
          style={LINK_TARGET}
          onPress={l.onPress}
        >
          <Text variant="label">{`Endre ${l.label}`}</Text>
        </UIPressable>
      ))}
    </View>
  );
}

// A section in the Add preview: shown as it will be, but nothing in it acts
// (a session, directions, the map); «Endre» under it edits its part.
function PreviewPart({
  preview,
  label,
  onEdit,
  children,
}: {
  preview: ExperiencePageProps["preview"];
  label: string;
  onEdit: (() => void) | undefined;
  children: ReactNode;
}) {
  if (!preview || !onEdit) return <>{children}</>;
  return (
    <View className="gap-3">
      <View pointerEvents="none">{children}</View>
      <EditLinks links={[{ label, onPress: onEdit }]} />
    </View>
  );
}
