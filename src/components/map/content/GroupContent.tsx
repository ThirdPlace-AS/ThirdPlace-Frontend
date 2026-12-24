import { router, type Href } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { FaceStack } from "@/components/FaceStack";
import { GuestLock } from "@/components/GuestLock";
import { SignInPrompt } from "@/components/SignInPrompt";
import { showToast, showToastAfterSheet } from "@/components/Toast";
import { LeaveSheet } from "@/components/actions/ActionSheets";
import { ChatSection } from "@/components/experience/ExperienceSections";
import {
  PLACE_KIND_LABEL,
  areaLabel,
  chatById,
  communitiesForGroup,
  experiences,
  groupById,
  groupMemberNames,
  placeById,
  sessionsFor,
  type MockGroup,
} from "@/fixtures";
import { interestById } from "@/fixtures/catalog/interests";
import { libImage } from "@/fixtures/images";
import { shortSessionLabel } from "@/lib/dates";
import { membersLabel } from "@/lib/format";
import { confirmToast } from "@/copy";
import { joinGroup, leaveGroup, useIsGroupMember } from "@/lib/groupMembership";
import { groupOwner } from "@/lib/stories";
import { MomentsRow } from "@/components/stories/StoryRows";
import {
  Avatar,
  Button,
  Chip,
  initialsOf,
  LINK_SLOP,
  ListRow,
  Pressable,
  Text,
} from "@/components/ui";
import type { GoingFace } from "@/lib/going";

import { Gallery } from "../Gallery";
import { useGuestMode } from "../hooks/useGuestMode";

// Phase 18 (founder, screen benchmark: Meetup, Spond): the page leads with
// "Neste møte", the group's next experience from the fixtures, and shows the
// group's "Regler" in its creator's words when it has any.
// A group with a home meets there (review 2026-11-18 CT1 = C8): the group's
// own text names that place, so an experience held anywhere else is not its
// next meeting, and the section stays out rather than contradict the page.
export function nextMeeting(groupId: string, now = new Date()) {
  const home = groupById(groupId)?.homePlaceId;
  let best: { id: string; title: string; start: Date; where: string } | null =
    null;
  for (const e of experiences) {
    if (e.groupId !== groupId || e.status === "cancelled") continue;
    if (home && e.placeId !== home) continue;
    const s = sessionsFor(e, now, 1)[0];
    if (s && (!best || s.start < best.start)) {
      best = {
        id: e.id,
        title: e.title,
        start: s.start,
        where: e.meetingPoint.name,
      };
    }
  }
  return best;
}

/** Most faces the member row shows; the rest are "og N andre". */
export const MAX_FACES = 12;

/** The member row (MOCK, Phase 19): the group's own faces first (`members`,
 *  initials), then made-up names, at most `max`; everyone else is counted. */
export function memberFaces(group: MockGroup, max = MAX_FACES) {
  type Face = { key: string; name?: string; initials?: string };
  const named = groupMemberNames(group).slice(group.members.length);
  const faces: Face[] = [
    ...group.members.map((initials, i) => ({ key: `own-${i}`, initials })),
    ...named.map((name) => ({ key: name, name })),
  ].slice(0, Math.min(max, group.memberCount));
  return { faces, others: Math.max(0, group.memberCount - faces.length) };
}

/** Bli medlem / Medlem with its sign-in prompt and leave sheet, for the
 *  page's top (map sheet) or the /group page's floating card. */
function useGroupJoin(id: string) {
  const group = groupById(id);
  const { isGuest } = useGuestMode();
  // The creator of a group (made in Legg til) is already in it; the store
  // is shared with Profil's «Kom i gang» (0524).
  const member = useIsGroupMember(id);
  const [promptOpen, setPromptOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  // Joining is an account action: guests get the sign-in prompt, the
  // signed-in demo flips local state only (BLOCKED_CONTRACT_GAP).
  // Leaving asks first, as leaving a chat does (0467).
  const toggle = () => {
    if (isGuest) return setPromptOpen(true);
    if (member) return setLeaveOpen(true);
    joinGroup(id);
    // Said in product voice, as joining a chat is (review 2026-12-19).
    showToast(confirmToast.joinedGroup);
  };
  const button = (
    <Button
      label={member ? "Medlem" : "Bli medlem"}
      icon={member ? "checkmark" : undefined}
      variant={member ? "secondary" : "ember"}
      accessibilityHint={
        member ? "Åpner valget om å forlate gruppen" : undefined
      }
      onPress={toggle}
    />
  );
  const sheets = (
    <>
      <SignInPrompt
        visible={promptOpen}
        onClose={() => setPromptOpen(false)}
        action="bli medlem"
      />
      {leaveOpen && group ? (
        <LeaveSheet
          title={`Forlate ${group.name}?`}
          onClose={() => setLeaveOpen(false)}
          onConfirm={() => {
            leaveGroup(id);
            showToastAfterSheet({
              title: "Du har forlatt gruppen",
              icon: "exit-outline",
            });
          }}
        />
      ) : null}
    </>
  );
  return { member, isGuest, button, sheets };
}

/** The /group page's floating card (controls review 2026-12-24, item 52):
 *  the one action stays in reach while the page scrolls. */
export function GroupJoinBar({ id }: { id: string }) {
  const group = groupById(id);
  const { member, button, sheets } = useGroupJoin(id);
  if (!group) return null;
  return (
    <View className="flex-row items-center gap-3">
      <View className="flex-1">
        <Text variant="label" numberOfLines={1}>
          {group.name}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {member ? "Du er medlem" : membersLabel(group.memberCount)}
        </Text>
      </View>
      <View style={{ minWidth: 150 }}>{button}</View>
      {sheets}
    </View>
  );
}

export function GroupContent({
  id,
  actionInCard = false,
}: {
  id: string;
  /** The host shows Bli medlem in its floating card (the /group page). */
  actionInCard?: boolean;
}) {
  const group = groupById(id);
  const { member, isGuest, button, sheets } = useGroupJoin(id);

  if (!group) {
    return (
      <Text variant="caption" tone="muted">
        Fant ikke gruppen.
      </Text>
    );
  }

  const topics = group.interests.flatMap((i) => {
    const label = interestById(i)?.label;
    return label ? [label] : [];
  });
  const home = group.homePlaceId ? placeById(group.homePlaceId) : undefined;
  const { faces, others } = memberFaces(group);
  const open = (href: Href) => router.push(href);
  // A Lukket or invite-only group's chat is for its members; a guest sees no
  // group chat (review 2026-11-18 C4). Who may preview an open one: C-Q2.
  const chat = group.chatId ? chatById(group.chatId) : undefined;
  const chatVisible =
    !isGuest && (member || chat === undefined || chat.access === "open");

  // The line under the photos (2026-12-19, after Meetup, Facebook Groups,
  // Strava clubs): what it is about, where it meets, how many are in it.
  const meta = [topics[0], home ? areaLabel(home.coord) : undefined]
    .filter(Boolean)
    .join(" · ");
  const pile: GoingFace[] = faces.map((f) => {
    const name = f.name ?? f.initials ?? "";
    return { key: f.key, name, initials: f.initials ?? initialsOf(name) };
  });

  return (
    <View className="gap-6">
      <View className="gap-3">
        <Gallery
          photos={group.photos.map(libImage)}
          height={200}
          label={group.name}
        />
        {/* Who is in it, then the one action, at the top as on Meetup and
            Facebook Groups (it sat under every section). */}
        <View
          className="flex-row items-center gap-3"
          accessible
          accessibilityLabel={[meta, membersLabel(group.memberCount)]
            .filter(Boolean)
            .join(", ")}
        >
          <FaceStack faces={pile} count={group.memberCount} />
          <View className="flex-1">
            {meta ? (
              <Text variant="label" numberOfLines={1}>
                {meta}
              </Text>
            ) : null}
            <Text variant="caption" tone="muted">
              {membersLabel(group.memberCount)}
            </Text>
          </View>
        </View>
        {isGuest ? (
          <GuestLock message="Logg inn for å bli medlem og se gruppechatten." />
        ) : null}
        {actionInCard ? null : button}
      </View>

      <NextMeeting groupId={group.id} />

      <View className="gap-3">
        <Text variant="h1" accessibilityRole="header">
          Om gruppen
        </Text>
        <AboutText text={group.about} />
        {topics.length > 0 ? (
          <View className="flex-row flex-wrap gap-2">
            {topics.map((t) => (
              <Chip key={t} label={t} size="sm" />
            ))}
          </View>
        ) : null}
        {/* The communities it is part of open their pages (2026-12-19). */}
        {communitiesForGroup(group.id).map((c) => (
          <ListRow
            key={c.id}
            variant="card"
            icon="people-circle-outline"
            title={`Del av ${c.name}`}
            subtitle={`Fellesskap · ${membersLabel(c.memberCount)}`}
            onPress={() => open(`/community/${c.id}` as Href)}
          />
        ))}
      </View>

      {/* The group's own stories (2026-12-19: groups post stories too). */}
      <MomentsRow
        ownerId={groupOwner(group.id)}
        title="Historier"
        divider={false}
      />

      {home ? (
        <View className="gap-3">
          <Text variant="h1" accessibilityRole="header">
            Møtes på
          </Text>
          <ListRow
            variant="card"
            icon="location-outline"
            title={home.name}
            subtitle={`${PLACE_KIND_LABEL[home.kind]} · ${areaLabel(home.coord)}`}
            onPress={() => open(`/place/${home.id}` as Href)}
          />
        </View>
      ) : null}

      {group.rules ? (
        <View className="gap-3">
          <Text variant="h1" accessibilityRole="header">
            Regler
          </Text>
          <Text variant="label" weight="regular">
            {group.rules}
          </Text>
        </View>
      ) : null}

      <View className="gap-3">
        <Text variant="h1" accessibilityRole="header">
          Medlemmer
        </Text>
        <View
          className="flex-row flex-wrap items-center gap-2"
          accessible
          accessibilityLabel={membersLabel(group.memberCount)}
        >
          {faces.map((f) => (
            <Avatar
              key={f.key}
              name={f.name}
              initials={f.initials}
              size="sm"
              decorative
            />
          ))}
          {others > 0 ? (
            <Text variant="label" weight="medium" tone="muted" className="ml-1">
              {`og ${others} andre`}
            </Text>
          ) : null}
        </View>
      </View>

      {chatVisible ? <ChatSection chat={chat} onNavigate={open} /> : null}

      {actionInCard ? null : sheets}
    </View>
  );
}

/** Longer than this, the group's own words fold to three lines. */
export const ABOUT_FOLD = 160;

/** What the group says about itself; a long text folds with «Les mer». */
function AboutText({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > ABOUT_FOLD;
  return (
    <View className="gap-1">
      <Text variant="body" numberOfLines={long && !open ? 3 : undefined}>
        {text}
      </Text>
      {long && !open ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Les mer om gruppen"
          onPress={() => setOpen(true)}
          hitSlop={LINK_SLOP}
          className="self-start"
        >
          <Text variant="label">Les mer</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function NextMeeting({ groupId }: { groupId: string }) {
  const [now] = useState(() => new Date());
  const next = nextMeeting(groupId, now);
  if (!next) return null;
  return (
    <View className="gap-3">
      <Text variant="h1" accessibilityRole="header">
        Neste møte
      </Text>
      <ListRow
        variant="card"
        icon="calendar-outline"
        title={next.title}
        subtitle={`${shortSessionLabel(next.start, now)} · ${next.where}`}
        onPress={() => router.push(`/experience/${next.id}` as Href)}
      />
    </View>
  );
}
