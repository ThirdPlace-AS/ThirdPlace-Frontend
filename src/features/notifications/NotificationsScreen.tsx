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
// (Ikke interessert, Blokker) and Slett (asks first); Filtrer in the header
// keeps chosen kinds of notice or only people you follow.
// User 2026-11-27: «…» also offers Fjern følger for a follower, Filtrer adds
// Verifisert, and "Merk alle lest" moved from the header into Filtrer's sheet.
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
// BLOCKED_CONTRACT_GAP: no push, inbox or notification feed exists.
import { router } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";

import {
  BlockSheet,
  ItemActionsSheet,
  type ItemAction,
} from "@/components/actions/ActionSheets";
import { showToastAfterSheet } from "@/components/Toast";
import { confirmToast, followerRemovedToast } from "@/copy";

import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { SignInPrompt } from "@/components/SignInPrompt";
import { EmptyState } from "@/components/states/StateView";
import {
  Avatar,
  Button,
  FollowButton,
  Icon,
  IconButton,
  LoadingImage,
  Page,
  Sheet,
  SheetActions,
  Text,
  Pressable as UIPressable,
} from "@/components/ui";
import {
  NOTIFICATION_GROUPS,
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
  // The row whose «…» sheet or Slett question is open, and who to block.
  const [menuFor, setMenuFor] = useState<NotificationEntry | null>(null);
  const [deleteFor, setDeleteFor] = useState<NotificationEntry | null>(null);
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
        : notificationHref(first.target),
    );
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
          fill={false}
          icon="notifications-outline"
          title="Ingen varsler ennå"
          message="Varsler om opplevelser, venner og chat vises her."
          actionLabel="Varslingsinnstillinger"
          onAction={() => router.push("/settings/notifications")}
        />
      ) : (
        <>
          {unread === 0 && !filteredEmpty ? (
            <View className="flex-row items-center gap-3">
              <Icon name="checkmark-circle-outline" size="md" tone="muted" />
              <Text variant="label" weight="medium" tone="muted">
                Du er helt oppdatert
              </Text>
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
        <View key={g.title} className="gap-1" testID="notification-group">
          {/* Section title over flat rows (0874); the title weight, not bold
              (layout review 2026-12-24). */}
          <Text variant="title" accessibilityRole="header">
            {g.title}
          </Text>
          <View>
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
              return (
                <SwipeRow
                  key={entry.key}
                  onOpen={onRowOpen}
                  onMore={() => setMenuFor(entry)}
                  onDelete={() => setDeleteFor(entry)}
                >
                  <NotificationRow
                    n={n}
                    second={entry.items[1]}
                    actor={entryActor(entry)}
                    isRead={entry.items.every((x) => readIds.has(x.id))}
                    onOpen={() => open(entry)}
                    onMore={() => setMenuFor(entry)}
                    onDelete={() => setDeleteFor(entry)}
                    follow={
                      person
                        ? {
                            following: following.has(person),
                            onPress: () =>
                              isGuest ? setSignIn(true) : toggleFollow(person),
                          }
                        : undefined
                    }
                  />
                </SwipeRow>
              );
            })}
          </View>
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
      {deleteFor ? (
        <Sheet
          visible
          onClose={() => setDeleteFor(null)}
          title="Vil du slette dette varselet?"
        >
          {(close) => (
            <SheetActions>
              <Button
                label="Slett"
                variant="danger"
                onPress={() => {
                  const ids = idsOf(deleteFor);
                  dismiss(ids);
                  close();
                  openRow.current = null;
                  showToastAfterSheet({
                    ...confirmToast.notificationDeleted,
                    action: undo(ids),
                  });
                }}
              />
              <Button
                label="Avbryt"
                variant="secondary"
                onPress={() => {
                  close();
                  openRow.current?.close();
                }}
              />
            </SheetActions>
          )}
        </Sheet>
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

// Width of each swipe action («…» and Slett).
const ACTION_W = 72;

// A row that swipes left to show «…» and Slett (0561). Screen readers get
// the same two as accessibility actions on the row's own button
// (NotificationRow), not on this wrapper, which TalkBack never focuses
// (controls review 2026-12-24, item 11).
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
  const ref = useRef<SwipeableMethods>(null);
  return (
    <ReanimatedSwipeable
      ref={ref}
      friction={1.5}
      rightThreshold={ACTION_W / 2}
      overshootRight={false}
      onSwipeableWillOpen={() => {
        if (ref.current) onOpen(ref.current);
      }}
      renderRightActions={() => (
        <View className="flex-row">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Flere valg"
            onPress={onMore}
            className="items-center justify-center bg-surfaceMuted"
            style={{ width: ACTION_W }}
          >
            <Icon name="ellipsis-horizontal" size="md" tone="ink" />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Slett"
            onPress={onDelete}
            className="items-center justify-center bg-danger"
            style={{ width: ACTION_W }}
          >
            <Icon name="trash-outline" size="md" tone="onMedia" />
          </Pressable>
        </View>
      )}
    >
      <View className="bg-background">{children}</View>
    </ReanimatedSwipeable>
  );
}

// Two people's photos overlapping in a 44 px square, as Instagram draws a
// row of several people (0874); a single photo sits centred in the same
// slot so the sentences line up.
// 52 wide (design review 2026-12-19, 0885): two 32 px faces overlap by 12 px
// across, so the one behind shows its middle, not only a corner.
const STACK = { width: 52, height: 44 };
// The thumbnail of what the notice names (44 px).
const THUMB = { width: 44, height: 44 };

// The actor's photo, or two overlapping on a row of several people, as
// Instagram draws them (0874), in one 44 px square so the words line up.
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
      <View className="absolute right-0 top-0">
        <Avatar
          decorative
          size="sm"
          name={second.actorName}
          initials={second.actorInitials}
          source={secondPhoto}
        />
      </View>
      <View className="absolute bottom-0 left-0 rounded-full border-2 border-background">
        <Avatar
          decorative
          size="sm"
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
        size="md"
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
      contentClassName="flex-row items-center gap-3 py-2"
      press="card"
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
  return (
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
        contentClassName="flex-row items-center gap-3 py-2"
        press="card"
      >
        <Faces n={n} second={second} />
        <Text
          variant="label"
          weight="medium"
          numberOfLines={3}
          className="flex-1"
        >
          <Text variant="label">{actor}</Text> {n.text}{" "}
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
          following={follow.following}
          onPress={follow.onPress}
          name={n.actorName}
          followLabel="Følg tilbake"
        />
      ) : null}
    </View>
  );
}
