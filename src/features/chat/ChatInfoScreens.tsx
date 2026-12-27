// Chat info, Medlemmer and Inviter til chat (PDF p9–p10), pages since
// Phase 12 H4c (/chat/[id]/info, /members, /invite): things you browse and
// manage, not short choices. Report stays a sheet. No «Delte bilder»: a
// message carries no photo yet (emulator check 2026-12-25: the section showed
// four experience photos in every chat). BLOCKED_CONTRACT_GAP: no membership, role, invite-link,
// mute, leave or report contract exists; members are fixture people with
// display roles and actions confirm in product voice.
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import {
  BlockSheet,
  LeaveSheet,
  ReportSheet,
} from "@/components/actions/ActionSheets";
import { SearchField } from "@/components/pickers/Pickers";
import { showToast, showToastAfterSheet } from "@/components/Toast";
import { useGuestGate } from "@/components/useGuestGate";
import {
  Avatar,
  Button,
  EmptyState,
  Icon,
  IconDisc,
  LINK_SLOP,
  ListRow,
  Page,
  Pressable as UIPressable,
  Section,
  Text,
} from "@/components/ui";
import { confirmToast } from "@/copy";
import {
  CHAT_ACCESS_LABEL,
  CHAT_TYPE_LABEL,
  chatById,
  experienceById,
  groups,
  people,
  personById,
  placeById,
  type MockChat,
  type MockPerson,
} from "@/fixtures";
import { interestById } from "@/fixtures/catalog/interests";
import { chatIcon, chatPicture, chatTitle } from "@/features/chat/chatPicture";
import { toggleMutedChat, useIsChatMuted } from "@/lib/mutedChats";
import { foldNb } from "@/lib/foldNb";
import { isFollower, useFollowing, useRemovedFollowers } from "@/lib/following";
import { isMember, leaveChat, useJoinedChats } from "@/lib/joinedChats";
import {
  getMyProfile,
  useMyProfile,
  type MyProfile,
  type ProfilePhoto,
} from "@/lib/myProfile";
import { createdChatMemberIds, isCreatedChat } from "@/fixtures/created";
import { PersonListRow } from "@/features/people/PersonListRow";
import { whenLabel } from "@/lib/whenLabel";

// Roles follow facts, not list order (info walk 2026-12-26 D4: the third
// person was «Venn» and everyone after «Kun i chatten», whoever they were).
// The host or creator is «Vert»; in an experience's chat the others «Deltar»;
// elsewhere no role. Whether someone is your friend is your follow state,
// added by the row (MemberRow), not a role.
const HOST = "Vert";
const GOING = "Deltar";
/** What a chat is about: its experience's, place's or group's interest. */
function chatInterest(chat: MockChat): string | undefined {
  const id =
    (chat.pinnedExperienceId
      ? experienceById(chat.pinnedExperienceId)?.interestId
      : undefined) ??
    (chat.placeId ? placeById(chat.placeId)?.interestId : undefined) ??
    groups.find((g) => g.chatId === chat.id)?.interestId;
  return id ? interestById(id)?.label : undefined;
}

type Member = {
  person: { id: string; name: string; avatar: ProfilePhoto };
  /** A display role in a group chat; none in a direct message. */
  role?: string;
};

/** Stand-in members (MOCK): the experience's host first, then people who
 *  like what the chat is about, then everyone else in fixture order. A group
 *  or experience started in this session holds only its creator (0470). */
export const membersOf = (
  chat: MockChat,
  me: Pick<MyProfile, "name" | "avatar"> = getMyProfile(),
  withMe = false,
): Member[] => {
  // A direct message is two people: the person it is with, then you, with
  // no roles (controls review 2026-12-24 item 1: it listed the first people of
  // the whole list as «Vert · Admin», and often not the partner).
  if (chat.type === "dm") {
    const partner = chat.personId ? personById(chat.personId) : undefined;
    return [
      ...(partner ? [{ person: partner }] : []),
      { person: { id: "me", name: me.name, avatar: me.avatar } },
    ];
  }
  if (isCreatedChat(chat.id))
    return [
      {
        person: { id: "me", name: me.name, avatar: me.avatar },
        role: HOST,
      },
      // The people picked under «Ny chat» (review 2026-12-19, Chat item 3).
      ...createdChatMemberIds(chat.id).flatMap((id) => {
        const p = people.find((x) => x.id === id);
        return p ? [{ person: p }] : [];
      }),
    ];
  const hostId = chat.pinnedExperienceId
    ? experienceById(chat.pinnedExperienceId)?.hostId
    : undefined;
  const label = chatInterest(chat);
  const rank = (p: MockPerson) =>
    p.id === hostId ? 0 : label && p.interests.includes(label) ? 1 : 2;
  const pool = [...people].sort((a, b) => rank(a) - rank(b));
  // You count as one of the chat's members when you are in it (emulator walk
  // 2026-12-26: Morgenkaffe's chat listed the host and six others as its 7
  // and left you out, while the page counted you among the 6 going).
  const total = Math.max(2, chat.members ?? 2);
  const others = pool
    .slice(0, Math.min(pool.length, withMe ? total - 1 : total))
    .map((p) => ({
      person: p,
      role:
        p.id === hostId ? HOST : chat.pinnedExperienceId ? GOING : undefined,
    }));
  return withMe
    ? [
        ...others,
        {
          person: { id: "me", name: me.name, avatar: me.avatar },
          role: chat.pinnedExperienceId ? GOING : undefined,
        },
      ]
    : others;
};

/** The members as the viewer sees them: with you when you are in the chat. */
function useMembers(
  chat: MockChat | null,
  me: Pick<MyProfile, "name" | "avatar">,
) {
  const joined = useJoinedChats();
  return chat ? membersOf(chat, me, isMember(chat, joined)) : [];
}

// Sample photos standing in for images shared in the chat (bundled art).
/** The chat for the route's id, or a page saying it is gone. */
function useRouteChat(): MockChat | null {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  return chatById(id) ?? null;
}

function Missing({ title }: { title: string }) {
  return (
    <Page title={title}>
      <EmptyState
        icon="chatbubbles-outline"
        title="Samtalen finnes ikke"
        actionLabel="Til chattene"
        onAction={() => router.navigate("/chat")}
      />
    </Page>
  );
}

// The sign-in sheet's words for each info action a guest taps.
const GUEST_ACTION: Record<string, string> = {
  Demp: "dempe chatten",
  "Opphev demping": "dempe chatten",
  Inviter: "invitere folk",
  Forlat: "forlate chatten",
  Rapporter: "rapportere",
  Blokker: "blokkere",
};
// The info actions that take something away.
const DANGER = new Set(["Forlat", "Blokker"]);

export function ChatInfoScreen() {
  const chat = useRouteChat();
  const [report, setReport] = useState(false);
  const [leave, setLeave] = useState(false);
  const [block, setBlock] = useState(false);
  const muted = useIsChatMuted(chat?.id ?? "");
  const me = useMyProfile();
  // A guest reads the chat (BUILDING_BLOCKS: guests can read chats); the
  // actions are personal (founder 2026-11-19 Q1).
  const { gate, prompt: signInPrompt } = useGuestGate();
  const members = useMembers(chat, me);
  if (!chat) return <Missing title="Chat-info" />;
  const exp = chat.pinnedExperienceId
    ? experienceById(chat.pinnedExperienceId)
    : undefined;
  // A direct message's info is about the person (controls review item 1): their
  // profile row in place of Medlemmer, and Blokker beside Rapporter.
  const partner =
    chat.type === "dm" && chat.personId ? personById(chat.personId) : undefined;
  // A chat started in this session has nothing shared in it yet (0470).
  const act = (label: string) => {
    if (label === "Inviter") router.push(`/chat/${chat.id}/invite` as Href);
    else if (label === "Rapporter") setReport(true);
    else if (label === "Forlat") setLeave(true);
    else if (label === "Blokker") setBlock(true);
    else
      showToast(
        toggleMutedChat(chat.id) ? confirmToast.muted : confirmToast.unmuted,
      );
  };
  // Laid out as Instagram's and WhatsApp's chat details (user 2026-12-25,
  // walk 4 item 21): the chat's photo and name on top, its everyday actions
  // as small labelled buttons under the name, then what is in it, and what
  // reports or takes something away as rows at the very bottom. Forlat and
  // Blokker are red: each asks first, and a chat you leave or a person you
  // block is gone from your lists. Rapporter takes nothing away: ink.
  const quick = [
    // 0467: Demp toggles; the button says what a tap does next.
    muted
      ? { icon: "notifications-outline" as const, label: "Opphev demping" }
      : { icon: "notifications-off-outline" as const, label: "Demp" },
    // A direct message has two people: nobody to invite.
    ...(chat.type === "dm"
      ? []
      : [{ icon: "person-add-outline" as const, label: "Inviter" }]),
  ];
  const bottom = [
    { icon: "flag-outline" as const, label: "Rapporter" },
    ...(partner ? [{ icon: "ban-outline" as const, label: "Blokker" }] : []),
    { icon: "exit-outline" as const, label: "Forlat" },
  ];
  const title = chatTitle(chat);
  return (
    <Page title="Chat-info" density="sections">
      <View className="items-center gap-3">
        <Avatar
          name={title}
          initials={chat.initials}
          source={chatPicture(chat)}
          icon={chatIcon(chat)}
          size="xl"
          decorative
        />
        <View className="items-center gap-1">
          <Text variant="h2" className="text-center">
            {title}
          </Text>
          <Text
            variant="label"
            weight="regular"
            tone="muted"
            className="text-center"
          >
            {/* A DM has no way in to describe (emulator check 2026-12-25:
                «Direktemelding · Kun invitasjon»). */}
            {chat.type === "dm"
              ? CHAT_TYPE_LABEL.dm
              : `${CHAT_TYPE_LABEL[chat.type]} · ${CHAT_ACCESS_LABEL[chat.access]}`}
          </Text>
        </View>
        <View className="flex-row justify-center gap-6">
          {quick.map((a) => (
            <UIPressable
              key={a.label}
              accessibilityRole="button"
              accessibilityLabel={a.label}
              onPress={gate(GUEST_ACTION[a.label] ?? "fortsette", () =>
                act(a.label),
              )}
              press="small"
              contentClassName="w-18 items-center gap-1"
            >
              <IconDisc size="lg">
                <Icon name={a.icon} size="md" tone="ink" />
              </IconDisc>
              {/* A long label such as «Opphev demping» takes two lines. */}
              <Text
                variant="caption"
                weight="medium"
                numberOfLines={2}
                className="text-center"
              >
                {a.label}
              </Text>
            </UIPressable>
          ))}
        </View>
      </View>
      {exp ? (
        <ListRow
          variant="card"
          icon="pricetag-outline"
          title={exp.title}
          subtitle={`Tilknyttet opplevelse · ${whenLabel(exp)}`}
          onPress={() => router.push(`/experience/${exp.id}` as Href)}
        />
      ) : null}
      {partner ? (
        // A flat person row, as Følgere and Venner (design audit 2026-12-25).
        <PersonListRow
          person={partner}
          onPress={() => router.push(`/people/${partner.id}` as Href)}
        />
      ) : (
        <Section
          title="Medlemmer"
          trailing={
            <UIPressable
              accessibilityRole="button"
              onPress={() => router.push(`/chat/${chat.id}/members` as Href)}
              hitSlop={LINK_SLOP}
              feedback="dim"
            >
              <Text variant="label">{`Se alle (${members.length})`}</Text>
            </UIPressable>
          }
        >
          {members.slice(0, 3).map((m) => (
            <MemberRow key={m.person.id} {...m} />
          ))}
        </Section>
      )}
      {/* Rows with no gap, at the very bottom, as in every details page. */}
      <View>
        {bottom.map((a) => (
          <ListRow
            key={a.label}
            icon={a.icon}
            title={a.label}
            chevron={false}
            danger={DANGER.has(a.label)}
            onPress={gate(GUEST_ACTION[a.label] ?? "fortsette", () =>
              act(a.label),
            )}
          />
        ))}
      </View>

      {signInPrompt}
      {report ? (
        <ReportSheet
          target={partner ? partner.name.split(" ")[0] : chat.name}
          onClose={() => setReport(false)}
        />
      ) : null}
      {block && partner ? (
        <BlockSheet
          name={partner.name}
          personId={partner.id}
          onClose={() => setBlock(false)}
        />
      ) : null}
      {leave ? (
        <LeaveSheet
          title={`Vil du forlate «${chatTitle(chat)}»?`}
          onClose={() => setLeave(false)}
          onConfirm={() => {
            leaveChat(chat.id);
            router.navigate("/chat");
            showToastAfterSheet({
              title: "Du har forlatt chatten",
              icon: "exit-outline",
            });
          }}
        />
      ) : null}
    </Page>
  );
}

export function ChatMembersScreen() {
  const chat = useRouteChat();
  const [q, setQ] = useState("");
  const me = useMyProfile();
  const all = useMembers(chat, me);
  if (!chat) return <Missing title="Medlemmer" />;
  const needle = foldNb(q.trim());
  const list = all.filter((m) => foldNb(m.person.name).includes(needle));
  return (
    <Page title="Medlemmer" density="list">
      <Text variant="caption" tone="muted">
        {all.length} i chatten
      </Text>
      <SearchField
        autoFocus={false}
        value={q}
        onChange={setQ}
        placeholder="Søk medlemmer …"
      />
      {list.map((m) => (
        <MemberRow key={m.person.id} {...m} />
      ))}
      {list.length === 0 ? (
        <Text variant="body" tone="muted" className="py-6 text-center">
          Ingen treff på «{q.trim()}».
        </Text>
      ) : null}
    </Page>
  );
}

// Inviter til chat (controls review 2026-12-24 item 12): the people already in
// the chat are left out, an invite is sent once (the button turns into a
// quiet «Invitert» that does nothing more), the first four suggestions are
// people you follow or who follow you, and a typed name searches everyone,
// with «Ingen treff» when nobody matches.
export function ChatInviteScreen() {
  const chat = useRouteChat();
  const [q, setQ] = useState("");
  const [done, setDone] = useState<readonly string[]>([]);
  const me = useMyProfile();
  const following = useFollowing();
  useRemovedFollowers();
  const members = useMembers(chat, me);
  if (!chat) return <Missing title="Inviter til chat" />;
  const inChat = new Set(members.map((m) => m.person.id));
  const needle = foldNb(q.trim());
  const network = (p: MockPerson) =>
    following.has(p.id) || isFollower(p.id) ? 0 : 1;
  const pool = people
    .filter((p) => !inChat.has(p.id))
    .sort((a, b) => network(a) - network(b));
  const list = needle
    ? pool.filter((p) => foldNb(`${p.name} ${p.handle}`).includes(needle))
    : pool.slice(0, SUGGESTED);
  return (
    <Page title="Inviter til chat" density="sections">
      <SearchField
        autoFocus={false}
        value={q}
        onChange={setQ}
        placeholder="Søk brukere …"
      />
      <Section title={needle ? "Treff" : "Foreslåtte"}>
        {list.length === 0 ? (
          <Text variant="body" tone="muted" className="py-6 text-center">
            {needle ? `Ingen treff på «${q.trim()}».` : "Ingen forslag nå."}
          </Text>
        ) : null}
        {list.map((p) => {
          const invited = done.includes(p.id);
          return (
            <PersonListRow
              key={p.id}
              person={p}
              action={
                <Button
                  label={invited ? "Invitert" : "Inviter"}
                  accessibilityLabel={`${invited ? "Invitert" : "Inviter"} ${p.name}`}
                  variant={invited ? "secondary" : "ink"}
                  size="sm"
                  fullWidth={false}
                  disabled={invited}
                  onPress={() =>
                    setDone((d) => (d.includes(p.id) ? d : [...d, p.id]))
                  }
                />
              }
            />
          );
        })}
      </Section>
    </Page>
  );
}

// How many people Inviter til chat suggests before anything is typed.
const SUGGESTED = 4;

// A member opens their page (HIG review CREATE-22); «me» is your own page
// as others see it.
// A flat row, as Følgere and Venner (design audit 2026-12-25); hold to
// peek at the profile (2026-12-19). You have no peek.
function MemberRow({ person, role }: Member) {
  // A friend = you follow each other, as Følgere and Venner say it.
  const following = useFollowing();
  const friend = following.has(person.id) && isFollower(person.id);
  const line = [role, friend ? "Venn" : undefined].filter(Boolean).join(" · ");
  return (
    <PersonListRow
      person={person}
      line={line || undefined}
      onPress={() => router.push(`/people/${person.id}` as Href)}
    />
  );
}
