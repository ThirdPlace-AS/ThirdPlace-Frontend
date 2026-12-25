// Varsler (PDF p20), a page since Phase 12 H4c (a list you browse), with
// "Merk alle lest" in the header. Read state is the shared in-memory store
// (useNotificationReads), so the bell badges drop as items are read. A tap
// marks the row read and opens what it names (Phase 13: the person,
// experience, group or reviews in the fixtures).
// Phase 16 (founder, after the section benchmark; Instagram, Facebook): the
// rows sit under "I dag" / "Denne uka" / "Tidligere", and a new follower gets
// "Følg tilbake" (the same follow store as Folk).
// Phase 18 (founder, screen benchmark: Instagram): same-kind notices in a time
// group collapse into one row ("Erik Haug og 2 andre begynte å følge deg.",
// which opens Følgere).
// 0460 (Instagram benchmark 2, user 2026-11-17): flat rows with the actor's
// photo (a small type badge on it), one sentence "name text · time", and on
// the right either "Følg tilbake" or a thumbnail of what the notice names;
// and "Du er helt oppdatert" at the top once nothing is unread. The type pills
// are gone (user 2026-11-26).
// 0561 (user 2026-11-27, Instagram's Varsler): swipe a row left for «…»
// (Ikke interessert, Blokker) and Slett; Filtrer in the header
// keeps chosen kinds of notice or only people you follow.
// User 2026-11-27: «…» also offers Fjern følger for a follower, Filtrer adds
// Verifisert, and "Merk alle lest" moved from the header into Filtrer's sheet.
// Founder 2026-12-25 (controls review #126): Slett deletes at once and the
// toast's Angre takes it back; no question first, like Instagram and Mail.
// 0872 (user 2026-12-18, «the notification page need an update like the
// others»): laid out as Innstillinger since 0865, each time group under a
// small muted heading with its rows in one rounded card, hairlines between.
// 0874 (user 2026-12-18, «make the notification page look more like
// Instagram»): back to Instagram's activity list: flat rows on the page with
// no cards or lines, each time group under a bold heading, the actor's photo
// alone (two overlapping photos on a row of several people), square-ish
// thumbnails and a compact Følg tilbake.
// 0883 (user 2026-12-19, «make the notification page look like Instagram»):
// no unread dots (Instagram has none: «Nye» holds what is new, and a screen
// reader still hears «ulest»), Instagram's sections (I dag, I går, Siste 7
// dager, Siste 30 dager, Tidligere), and a place that is the actor shows its
// own photo in the circle, with no second copy on the right.
// Walk 4 (user 2026-12-25, Instagram's requests): an invite row has «Godta»
// and «Avslå» under its sentence. Godta opens the experience page with who
// invited you and asks it to open its own Bli med (nothing is joined from
// here); Avslå takes the invite off the list, with Angre in the toast. The
// row itself opens the page with who invited you; once you are in, the two
// buttons go.
// BLOCKED_CONTRACT_GAP: no push, inbox or notification feed exists.
import { router, type Href } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { View } from "react-native";
import { type SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";

import {
  BlockSheet,
  ItemActionsSheet,
  type ItemAction,
} from "@/components/actions/ActionSheets";
import { showToast, showToastAfterSheet } from "@/components/Toast";
import { confirmToast, followerRemovedToast } from "@/copy";

import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { SignInPrompt } from "@/components/SignInPrompt";
import { SwipeActionsRow } from "@/features/chat/SwipeActions";
import { EmptyState } from "@/components/states/StateView";
import {
  Avatar,
  Button,
  FollowButton,
  Icon,
  IconButton,
  LoadingImage,
  Page,
  Section,
  Text,
  Pressable as UIPressable,
} from "@/components/ui";
import { useExperienceJoin } from "@/components/map/hooks/useExperienceJoin";
import {
  NOTIFICATION_GROUPS,
  experienceById,
  notificationGroup,
  notificationTimeLabel,
  type MockNotification,
} from "@/fixtures";
import { useNotificationReads } from "@/hooks/useNotificationReads";
import {
  collapseNotifications,
  entryActor,
  type NotificationEntry,
} from "@/lib/collapseNotifications";
import { notificationHref } from "@/lib/entityRoutes";
import { ACCEPT_INVITE_PARAM, INVITED_BY_PARAM } from "@/lib/inviteParam";
import {
  isFollower,
  removeFollower,
  toggleFollow,
  useFollowing,
  useRemovedFollowers,
} from "@/lib/following";

import { peekProps } from "@/features/people/profilePeek";
import { NotificationFilterSheet } from "./NotificationFilterSheet";
import {
  NO_NOTIFICATION_FILTER,
  applyNotificationFilter,
  isNotificationFilterOn,
  notificationActorPhoto,
  notificationPerson,
  notificationThumb,
  type NotificationFilter,
} from "./notificationFilters";
import { GuestPage } from "@/components/GuestPage";

import type { PhotoSource } from "@/fixtures/photoSource";
export default function NotificationsScreen() {
  return (
    <GuestPage
      title="Varsler"
      illustration="guestBell"
      message="Logg inn for å se varslene dine."
      action="se varslene dine"
    >
      <NotificationsContent />
    </GuestPage>
  );
}

function NotificationsContent() {
  const {
    items,
    readIds,
    unread,
    markRead,
    markAllRead,
    dismiss,
    notInterested,
    restore,
  } = useNotificationReads();
  const following = useFollowing();
  useRemovedFollowers();
  const { isGuest } = useGuestMode();
  const [signIn, setSignIn] = useState(false);
  const [filter, setFilter] = useState<NotificationFilter>(
    NO_NOTIFICATION_FILTER,
  );
  const [filterOpen, setFilterOpen] = useState(false);
  // The row whose «…» sheet is open, and who to block.
  const [menuFor, setMenuFor] = useState<NotificationEntry | null>(null);
  const [blockFor, setBlockFor] = useState<{ id: string; name: string } | null>(
    null,
  );
  // One row open at a time: opening another closes the last.
  const openRow = useRef<SwipeableMethods | null>(null);
  const onRowOpen = useCallback((row: SwipeableMethods) => {
    if (openRow.current && openRow.current !== row) openRow.current.close();
    openRow.current = row;
  }, []);
  const filterOn = isNotificationFilterOn(filter);
  const shown = applyNotificationFilter(items, filter, following);
  // Hierarchy (user 2026-12-19, «Nye first»): several new followers fold
  // into one «Nye følgere» row at the very top, as Instagram's follow
  // requests row, opening Følgere (where each has Følg tilbake); one new
  // follower keeps a row of their own. Then what you have not read, under
  // «Nye», then the rest by time.
  const followNotes = shown.filter((n) => n.type === "follow");
  const followers: NotificationEntry | null =
    followNotes.length > 1 ? { key: "followers", items: followNotes } : null;
  const listed = followers ? shown.filter((n) => n.type !== "follow") : shown;
  const fresh = listed.filter((n) => !readIds.has(n.id));
  const seen = listed.filter((n) => readIds.has(n.id));
  const groups = [
    { title: NEW_GROUP, entries: collapseNotifications(fresh) },
    ...NOTIFICATION_GROUPS.map((title) => ({
      title,
      entries: collapseNotifications(
        seen.filter((n) => notificationGroup(n.minutesAgo) === title),
      ),
    })),
  ].filter((g) => g.entries.length > 0);
  const idsOf = (entry: NotificationEntry) => entry.items.map((n) => n.id);
  // Slett and Ikke interessert can be taken back from the toast (HIG review
  // DS-06, 0840).
  const undo = (ids: readonly string[]) => ({
    label: "Angre",
    onPress: () => restore(ids),
  });
  const remove = (entry: NotificationEntry) => {
    const ids = idsOf(entry);
    dismiss(ids);
    openRow.current = null;
    showToast({ ...confirmToast.notificationDeleted, action: undo(ids) });
  };
  const menuActions = (entry: NotificationEntry): ItemAction[] => {
    const first = entry.items[0];
    const person =
      entry.items.length === 1 && first ? notificationPerson(first) : undefined;
    const firstName = person?.name.split(" ")[0] ?? "";
    return [
      {
        label: "Ikke interessert",
        icon: "eye-off-outline",
        onPress: () => {
          const ids = idsOf(entry);
          notInterested(ids);
          showToastAfterSheet({
            ...confirmToast.notificationHidden,
            action: undo(ids),
          });
        },
      },
      ...(person && isFollower(person.id)
        ? [
            {
              label: "Fjern følger",
              icon: "person-remove-outline" as const,
              destructive: true,
              onPress: () => {
                removeFollower(person.id);
                showToastAfterSheet(followerRemovedToast(firstName));
              },
            },
          ]
        : []),
      ...(person
        ? [
            {
              label: "Blokker " + firstName,
              icon: "ban-outline" as const,
              afterClose: true,
              destructive: true,
              onPress: () => setBlockFor({ id: person.id, name: person.name }),
            },
          ]
        : []),
    ];
  };

  const open = (entry: NotificationEntry) => {
    const first = entry.items[0];
    if (!first) return;
    entry.items.forEach((n) => markRead(n.id));
    // A message opens its thread on top of Varsler, so back returns here,
    // the step before (user 2026-11-28, 0582; was the chat list, JR2).
    // Several new followers open the Følgere list; anything else opens what
    // the newest notice names.
    router.push(
      entry.items.length > 1 && first.type === "follow"
        ? "/profile/followers"
        : (inviteHref(first) ?? notificationHref(first.target)),
    );
  };
  // Godta: the page with who invited you, asked to open its Bli med.
  const acceptInvite = (n: MockNotification) => {
    const href = inviteHref(n, true);
    if (!href) return;
    markRead(n.id);
    router.push(href);
  };
  // Avslå: off the list at once, Angre in the toast (as Slett).
  const declineInvite = (n: MockNotification) => {
    dismiss([n.id]);
    openRow.current = null;
    showToast({ ...INVITE_DECLINED, action: undo([n.id]) });
  };

  // Nothing left after Filtrer: that empty state says so on its own
  // (review 2026-12-19, Profil #15: «Du er helt oppdatert» sat above it).
  const filteredEmpty =
    items.length > 0 && filterOn && groups.length === 0 && !followers;

  return (
    <Page
      title="Varsler"
      // A hub reached from Kart's and Sveip's bell, like Innstillinger and
      // Lagret: the large title (apple-design pass, cross-screen #1).
      hub
      trailing={
        <IconButton
          icon="options-outline"
          label={filterOn ? "Filtrer, filter på" : "Filtrer"}
          badge={filterOn}
          onPress={() => setFilterOpen(true)}
        />
      }
    >
      {items.length === 0 ? (
        <EmptyState
          icon="notifications-outline"
          title="Ingen varsler ennå"
          message="Varsler om opplevelser, venner og chat vises her."
          actionLabel="Varslingsinnstillinger"
          onAction={() => router.push("/settings/notifications")}
        />
      ) : (
        <>
          {unread === 0 && !filteredEmpty ? (
            <View className="flex-row items-center gap-4">
              {/* The check in a circle the size of a face (user 2026-12-25,
                  the Instagram reference). */}
              <View
                className="items-center justify-center rounded-full bg-surfaceMuted"
                style={FACE}
              >
                <Icon name="checkmark-circle-outline" size="lg" tone="ink" />
              </View>
              <Text variant="label">Du er helt oppdatert</Text>
            </View>
          ) : null}
        </>
      )}
      {followers ? (
        <FollowersRow
          entry={followers}
          unread={followers.items.some((n) => !readIds.has(n.id))}
          onOpen={() => open(followers)}
        />
      ) : null}
      {filteredEmpty ? (
        <EmptyState
          fill={false}
          icon="options-outline"
          title="Ingen varsler passer filteret"
          actionLabel="Fjern filteret"
          onAction={() => setFilter(NO_NOTIFICATION_FILTER)}
        />
      ) : null}
      {groups.map((g) => (
        <View key={g.title} testID="notification-group">
          {/* Section title over flat rows (0874); 8 under the title as the
              Instagram reference (1049). */}
          <Section title={g.title} className="gap-2">
            <View className="gap-1">
              {g.entries.map((entry) => {
                const n = entry.items[0];
                if (!n) return null;
                // Follow back on a row of one new follower, while they still
                // follow you (none after Fjern følger, user 2026-11-27).
                const person =
                  entry.items.length === 1 &&
                  n.type === "follow" &&
                  n.target.kind === "person" &&
                  isFollower(n.target.id)
                    ? n.target.id
                    : null;
                const invite =
                  entry.items.length === 1 && inviteHref(n) ? n : null;
                return (
                  <SwipeRow
                    key={entry.key}
                    onOpen={onRowOpen}
                    onMore={() => setMenuFor(entry)}
                    onDelete={() => remove(entry)}
                  >
                    <NotificationRow
                      n={n}
                      second={entry.items[1]}
                      actor={entryActor(entry)}
                      isRead={entry.items.every((x) => readIds.has(x.id))}
                      onOpen={() => open(entry)}
                      onMore={() => setMenuFor(entry)}
                      onDelete={() => remove(entry)}
                      follow={
                        person
                          ? {
                              following: following.has(person),
                              onPress: () =>
                                isGuest
                                  ? setSignIn(true)
                                  : toggleFollow(person),
                            }
                          : undefined
                      }
                      invite={
                        invite
                          ? {
                              onAccept: () => acceptInvite(invite),
                              onDecline: () => declineInvite(invite),
                            }
                          : undefined
                      }
                    />
                  </SwipeRow>
                );
              })}
            </View>
          </Section>
        </View>
      ))}
      <SignInPrompt
        visible={signIn}
        onClose={() => setSignIn(false)}
        action="følge folk"
      />
      {filterOpen ? (
        <NotificationFilterSheet
          value={filter}
          onApply={setFilter}
          onClose={() => setFilterOpen(false)}
          unread={unread}
          onMarkAllRead={markAllRead}
        />
      ) : null}
      {menuFor ? (
        <ItemActionsSheet
          title={entryActor(menuFor)}
          actions={menuActions(menuFor)}
          onClose={() => {
            setMenuFor(null);
            openRow.current?.close();
          }}
        />
      ) : null}
      {blockFor ? (
        <BlockSheet
          name={blockFor.name}
          personId={blockFor.id}
          onClose={() => setBlockFor(null)}
        />
      ) : null}
    </Page>
  );
}

// What you have not read yet, above the time groups.
const NEW_GROUP = "Nye";

// Avslå's confirmation. BLOCKED_CONTRACT_GAP: declines the invite on this
// phone only; nobody is told.
const INVITE_DECLINED = {
  title: "Invitasjonen er avslått",
  icon: "close-circle-outline",
} as const;

/** An invite's page, with who invited you (and, for Godta, the ask to open
 *  Bli med); null for any other notice. */
function inviteHref(n: MockNotification, accept = false): Href | null {
  if (n.type !== "invite" || n.target.kind !== "experience") return null;
  const by = notificationPerson(n)?.id;
  const params = [
    ...(by ? [`${INVITED_BY_PARAM}=${encodeURIComponent(by)}`] : []),
    ...(accept ? [`${ACCEPT_INVITE_PARAM}=1`] : []),
  ];
  const base = `/experience/${n.target.id}`;
  return (params.length ? `${base}?${params.join("&")}` : base) as Href;
}

// A row that swipes left to show «…» and Slett (0561), in the same tiles as
// the Chat tab's rows (design audit 2026-12-25). Screen readers get the same
// two as accessibility actions on the row's own button (NotificationRow),
// not on the tiles (controls review 2026-12-24, item 11).
function SwipeRow({
  children,
  onOpen,
  onMore,
  onDelete,
}: {
  children: React.ReactNode;
  onOpen: (row: SwipeableMethods) => void;
  onMore: () => void;
  onDelete: () => void;
}) {
  return (
    <SwipeActionsRow
      bleed
      onOpen={onOpen}
      actions={[
        {
          label: "Flere valg",
          short: "Mer",
          icon: "ellipsis-horizontal",
          onPress: onMore,
          // The menu closes the row when it is done.
          keepOpen: true,
        },
        {
          label: "Slett",
          short: "Slett",
          icon: "trash-outline",
          onPress: onDelete,
          danger: true,
        },
      ]}
    >
      {children}
    </SwipeActionsRow>
  );
}

// Sizes after the user's Instagram reference (2026-12-25), on a 360 dp
// phone: a 56 px face, or two 40 px faces overlapping corner to corner in
// the same 56 px square (the one behind at the top left), so the sentences
// line up; the thumbnail 40 by 56, as tall as the face.
const FACE = { width: 56, height: 56 };
const STACK = FACE;
const THUMB = { width: 40, height: 56 };
// Where a row's words start: the face and the row's 16 gap (gap-4).
const TEXT_INSET = FACE.width + 16;

// The actor's photo, or two overlapping on a row of several people, as
// Instagram draws them (0874), in one 56 px square so the words line up.
function Faces({
  n,
  second,
}: {
  n: MockNotification;
  second?: MockNotification;
}) {
  const photo = notificationActorPhoto(n);
  const secondPhoto = second ? notificationActorPhoto(second) : undefined;
  return second ? (
    <View style={STACK} testID="notification-avatar-stack">
      <View className="absolute left-0 top-0">
        <Avatar
          decorative
          size="md"
          name={second.actorName}
          initials={second.actorInitials}
          source={secondPhoto}
        />
      </View>
      <View className="absolute bottom-0 right-0 rounded-full border-2 border-background">
        <Avatar
          decorative
          size="md"
          name={n.actorName}
          initials={n.actorInitials}
          source={photo}
        />
      </View>
    </View>
  ) : (
    <View style={STACK} className="items-center justify-center">
      <Avatar
        decorative
        size="lg"
        name={n.actorName}
        initials={n.actorInitials}
        source={photo}
      />
    </View>
  );
}

// «Nye følgere» at the top of Varsler: the newest two faces, a bold title,
// who they are, and a chevron to Følgere.
function FollowersRow({
  entry,
  unread,
  onOpen,
}: {
  entry: NotificationEntry;
  unread: boolean;
  onOpen: () => void;
}) {
  const first = entry.items[0];
  if (!first) return null;
  const who = entryActor(entry);
  return (
    <UIPressable
      testID="notification-followers"
      accessibilityRole="button"
      accessibilityLabel={`Nye følgere: ${who}${unread ? ", ulest" : ""}`}
      accessibilityHint="Åpner Følgere"
      onPress={onOpen}
      contentClassName="flex-row items-center gap-4 py-2"
      feedback="fill"
    >
      <Faces n={first} second={entry.items[1]} />
      <View className="flex-1">
        <Text variant="label">Nye følgere</Text>
        <Text variant="label" weight="medium" tone="muted" numberOfLines={1}>
          {who}
        </Text>
      </View>
      <Icon name="chevron-forward" size="sm" tone="muted" />
    </UIPressable>
  );
}

// One row. The follow button is a sibling of the row's tap area, never inside
// it (a button in a button is invalid on web).
function NotificationRow({
  n,
  second,
  actor,
  isRead,
  onOpen,
  onMore,
  onDelete,
  follow,
  invite,
}: {
  n: MockNotification;
  /** The next person on a collapsed row; their photo sits behind. */
  second?: MockNotification;
  /** "Erik Haug", or "Erik Haug og 2 andre" for a collapsed row. */
  actor: string;
  isRead: boolean;
  onOpen: () => void;
  /** A long press opens the row's Flere valg, as the swipe does
   *  (HIG review ACCOUNT-12, 0856). */
  onMore?: () => void;
  /** Slett, for a screen reader (the swipe shows it to the eye). */
  onDelete?: () => void;
  follow?: { following: boolean; onPress: () => void };
  /** An invite's Godta and Avslå, under the sentence. */
  invite?: { onAccept: () => void; onDecline: () => void };
}) {
  const thumb: PhotoSource | undefined = follow
    ? undefined
    : notificationThumb(n);
  // A row about one person: holding it peeks at their profile, as
  // Instagram (2026-12-19); Flere valg stays on the swipe and the screen
  // reader's actions. A row of several people keeps the long press menu.
  const peek = second ? {} : peekProps(notificationPerson(n)?.id);
  // One list of screen-reader actions on the focused button: the peek's
  // (when the row is about one person), then Flere valg and Slett. The
  // peek's own spread used to replace them (item 11).
  const actions = [
    ...(peek.accessibilityActions ?? []),
    ...(onMore ? [{ name: "more", label: "Flere valg" }] : []),
    ...(onDelete ? [{ name: "delete", label: "Slett" }] : []),
  ];
  const row = (
    <View className="flex-row items-center gap-3">
      <UIPressable
        accessibilityRole="button"
        accessibilityLabel={`${actor} ${n.text}${isRead ? "" : ", ulest"}`}
        accessibilityHint="Åpner det varselet gjelder"
        onPress={onOpen}
        onLongPress={peek.onLongPress ?? onMore}
        delayLongPress={peek.delayLongPress}
        accessibilityActions={actions}
        onAccessibilityAction={(e) => {
          const name = e.nativeEvent.actionName;
          if (name === "more") onMore?.();
          else if (name === "delete") onDelete?.();
          else peek.onAccessibilityAction?.(e);
        }}
        className="flex-1"
        contentClassName="flex-row items-center gap-4 py-2"
        // A full-width row: the ink wash (design audit 2026-12-25).
        feedback="fill"
      >
        <Faces n={n} second={second} />
        <Text
          variant="label"
          weight="medium"
          numberOfLines={3}
          className="flex-1"
        >
          {/* A non-breaking space before «·» too: «· 8 t» never starts a
              line, it goes with the last word (walk 2026-12-25). */}
          <Text variant="label">{actor}</Text> {n.text}
          {"\u00A0"}
          <Text variant="label" weight="medium" tone="muted">
            {/* Non-breaking spaces keep "· 3 d" on one line. */}
            {`· ${notificationTimeLabel(n.minutesAgo).replace(/ /g, " ")}`}
          </Text>
        </Text>
        {thumb ? (
          <View
            testID="notification-thumb"
            className="overflow-hidden rounded-xs bg-surfaceMuted"
            style={THUMB}
          >
            <LoadingImage
              thumb
              source={thumb}
              contentFit="cover"
              style={THUMB}
            />
          </View>
        ) : null}
      </UIPressable>
      {follow ? (
        <FollowButton
          size="xs"
          following={follow.following}
          onPress={follow.onPress}
          name={n.actorName}
          followLabel="Følg tilbake"
        />
      ) : null}
    </View>
  );
  if (!invite || n.target.kind !== "experience") return row;
  return (
    <View>
      {row}
      <InviteActions
        experienceId={n.target.id}
        actor={n.actorName}
        {...invite}
      />
    </View>
  );
}

// Godta (ink) and Avslå (grey) under an invite's sentence, lined up with
// its words, as Instagram's requests; siblings of the row's tap area, never
// inside it. Gone once you are in; on the waiting list they stay (the page
// then offers what it offers there).
function InviteActions({
  experienceId,
  actor,
  onAccept,
  onDecline,
}: {
  experienceId: string;
  actor: string;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const [state] = useExperienceJoin(
    experienceId,
    experienceById(experienceId)?.status === "joined" ? "joined" : "none",
  );
  if (state === "joined") return null;
  return (
    <View className="flex-row gap-2 pb-2" style={{ marginLeft: TEXT_INSET }}>
      <Button
        label="Godta"
        size="sm"
        variant="ink"
        fullWidth={false}
        accessibilityLabel={`Godta invitasjonen fra ${actor}`}
        onPress={onAccept}
      />
      <Button
        label="Avslå"
        size="sm"
        variant="secondary"
        fullWidth={false}
        accessibilityLabel={`Avslå invitasjonen fra ${actor}`}
        onPress={onDecline}
      />
    </View>
  );
}
