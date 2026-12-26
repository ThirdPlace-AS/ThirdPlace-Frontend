// Chat info, Medlemmer and Inviter til chat (PDF p9–p10), pages since
// Phase 12 H4c (/chat/[id]/info, /members, /invite): things you browse and
// manage, not short choices. Report stays a sheet; shared photos open the
// photo viewer. BLOCKED_CONTRACT_GAP: no membership, role, invite-link,
// mute, leave or report contract exists; members are fixture people with
// display roles and actions confirm in product voice.
import { Image } from "expo-image";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { LeaveSheet, ReportSheet } from "@/components/actions/ActionSheets";
import { SearchField } from "@/components/pickers/Pickers";
import { showToast, showToastAfterSheet } from "@/components/Toast";
import { useGuestGate } from "@/components/useGuestGate";
import {
  LINK_SLOP,
  Avatar,
  EmptyState,
  Icon,
  ListRow,
  measureRect,
  Page,
  PhotoViewer,
  type Rect,
  Section,
  Text,
  Pressable as UIPressable,
  Button,
} from "@/components/ui";
import { confirmToast } from "@/copy";
import {
  CHAT_ACCESS_LABEL,
  CHAT_TYPE_LABEL,
  chatById,
  experienceById,
  experiences,
  groups,
  people,
  personById,
  placeById,
  type MockChat,
  type MockPerson,
} from "@/fixtures";
import { interestById } from "@/fixtures/catalog/interests";
import { toggleMutedChat, useIsChatMuted } from "@/lib/mutedChats";
import { libImage, smallImage } from "@/fixtures/images";
import { copyLink } from "@/lib/clipboard";
import { chatInviteSlug } from "@/lib/entityRoutes";
import { leaveChat } from "@/lib/joinedChats";
import {
  getMyProfile,
  photoSource,
  useMyProfile,
  type MyProfile,
  type ProfilePhoto,
} from "@/lib/myProfile";
import { isCreatedChat } from "@/fixtures/created";
import {
  openPersonPeek,
  PEEK_ACTION_LABEL,
} from "@/features/people/profilePeek";
import { whenLabel } from "@/lib/whenLabel";

const ROLES = ["Vert · Admin", "Deltar", "Venn", "Kun i chatten"];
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
  role: string;
};

/** Stand-in members (MOCK): the experience's host first, then people who
 *  like what the chat is about, then everyone else in fixture order. A group
 *  or experience started in this session holds only its creator (0470). */
export const membersOf = (
  chat: MockChat,
  me: Pick<MyProfile, "name" | "avatar"> = getMyProfile(),
): Member[] => {
  if (isCreatedChat(chat.id) && chat.type !== "dm")
    return [
      {
        person: { id: "me", name: me.name, avatar: me.avatar },
        role: ROLES[0]!,
      },
    ];
  const hostId = chat.pinnedExperienceId
    ? experienceById(chat.pinnedExperienceId)?.hostId
    : undefined;
  const label = chatInterest(chat);
  const rank = (p: MockPerson) =>
    p.id === hostId ? 0 : label && p.interests.includes(label) ? 1 : 2;
  const pool = [...people].sort((a, b) => rank(a) - rank(b));
  return pool
    .slice(0, Math.min(pool.length, Math.max(2, chat.members ?? 2)))
    .map((p, i) => ({
      person: p,
      role: ROLES[Math.min(i, ROLES.length - 1)] ?? "Kun i chatten",
    }));
};

// Sample photos standing in for images shared in the chat (bundled art).
const SHARED = experiences.flatMap((e) => e.photos).slice(0, 4);

/** The chat for the route's id, or a page saying it is gone. */
function useRouteChat(): MockChat | null {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  return chatById(id) ?? null;
}

function Missing({ title }: { title: string }) {
  return (
    <Page title={title}>
      <EmptyState
        fill={false}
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
};

export function ChatInfoScreen() {
  const chat = useRouteChat();
  const [report, setReport] = useState(false);
  const [leave, setLeave] = useState(false);
  const [viewer, setViewer] = useState<number | null>(null);
  const [viewerFrom, setViewerFrom] = useState<Rect | null>(null);
  const muted = useIsChatMuted(chat?.id ?? "");
  const me = useMyProfile();
  // A guest reads the chat (BUILDING_BLOCKS: guests can read chats); the
  // actions are personal (founder 2026-11-19 Q1).
  const { gate, prompt: signInPrompt } = useGuestGate();
  if (!chat) return <Missing title="Chat-info" />;
  const exp = chat.pinnedExperienceId
    ? experienceById(chat.pinnedExperienceId)
    : undefined;
  const members = membersOf(chat, me);
  // A chat started in this session has nothing shared in it yet (0470).
  const shared = isCreatedChat(chat.id) ? [] : SHARED;
  const act = (label: string) => {
    if (label === "Inviter") router.push(`/chat/${chat.id}/invite` as Href);
    else if (label === "Rapporter") setReport(true);
    else if (label === "Forlat") setLeave(true);
    else
      showToast(
        toggleMutedChat(chat.id) ? confirmToast.muted : confirmToast.unmuted,
      );
  };
  return (
    <Page title={chat.name} density="sections">
      <View className="gap-4">
        <Text variant="caption" tone="muted">
          {CHAT_TYPE_LABEL[chat.type]} · {CHAT_ACCESS_LABEL[chat.access]}
        </Text>
        {exp ? (
          <ListRow
            variant="card"
            icon="pricetag-outline"
            title={exp.title}
            subtitle={`Tilknyttet opplevelse · ${whenLabel(exp)}`}
            onPress={() => router.push(`/experience/${exp.id}` as Href)}
          />
        ) : null}
      </View>
      <Section
        title="Medlemmer"
        trailing={
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/chat/${chat.id}/members` as Href)}
            hitSlop={LINK_SLOP}
          >
            <Text variant="label" weight="semibold" className="underline">
              {`Se alle (${chat.members ?? members.length})`}
            </Text>
          </Pressable>
        }
      >
        {members.slice(0, 3).map((m) => (
          <MemberRow key={m.person.id} {...m} />
        ))}
      </Section>
      {shared.length > 0 ? (
        <Section title="Delte bilder">
          <View className="flex-row gap-2">
            {shared.map((src, i) => (
              <Pressable
                key={i}
                accessibilityRole="imagebutton"
                accessibilityLabel={`Delt bilde ${i + 1}`}
                onPress={(e) =>
                  // The photo grows out of the tapped thumbnail (0457).
                  measureRect(e.currentTarget as unknown as View, (rect) => {
                    setViewerFrom(rect);
                    setViewer(i);
                  })
                }
                className="flex-1"
              >
                <Image
                  source={smallImage(src)}
                  contentFit="cover"
                  style={{ aspectRatio: 1, width: "100%", borderRadius: 8 }}
                />
              </Pressable>
            ))}
          </View>
        </Section>
      ) : null}
      <View className="flex-row gap-2">
        {[
          // 0467: Demp toggles; the tile says what a tap does next.
          muted
            ? {
                icon: "notifications-outline" as const,
                label: "Opphev demping",
              }
            : { icon: "notifications-off-outline" as const, label: "Demp" },
          // A direct message has two people: nobody to invite.
          ...(chat.type === "dm"
            ? []
            : [{ icon: "person-add-outline" as const, label: "Inviter" }]),
          { icon: "exit-outline" as const, label: "Forlat" },
          { icon: "flag-outline" as const, label: "Rapporter" },
        ].map((a) => (
          <UIPressable
            key={a.label}
            accessibilityRole="button"
            onPress={gate(GUEST_ACTION[a.label] ?? "fortsette", () =>
              act(a.label),
            )}
            className="flex-1"
            contentClassName="items-center gap-1 rounded-md border border-line bg-surface py-3"
            pressedScale={0.99}
          >
            {/* Forlat is the one that takes something away: red (HIG
                review PAGES-04, 0849); it still asks first. */}
            <Icon
              name={a.icon}
              size="md"
              tone={a.label === "Forlat" ? "danger" : "ink"}
            />
            <Text
              variant="caption"
              weight="medium"
              tone={a.label === "Forlat" ? "danger" : undefined}
              className="text-center"
            >
              {a.label}
            </Text>
          </UIPressable>
        ))}
      </View>

      {signInPrompt}
      {report ? <ReportSheet onClose={() => setReport(false)} /> : null}
      {leave ? (
        <LeaveSheet
          title={`Forlate ${chat.name}?`}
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
      <PhotoViewer
        photos={shared}
        index={viewer}
        onClose={() => setViewer(null)}
        label="Delte bilder"
        from={viewerFrom}
      />
    </Page>
  );
}

export function ChatMembersScreen() {
  const chat = useRouteChat();
  const [q, setQ] = useState("");
  const me = useMyProfile();
  if (!chat) return <Missing title="Medlemmer" />;
  const all = membersOf(chat, me);
  const list = all.filter((m) =>
    m.person.name.toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <Page title="Medlemmer" density="list">
      <Text variant="caption" tone="muted">
        {chat.members ?? all.length} i chatten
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
        <Text variant="label" tone="muted" weight="regular">
          Ingen treff på «{q.trim()}».
        </Text>
      ) : null}
    </Page>
  );
}

export function ChatInviteScreen() {
  const chat = useRouteChat();
  const [q, setQ] = useState("");
  const [done, setDone] = useState<string[]>([]);
  if (!chat) return <Missing title="Inviter til chat" />;
  const slug = chatInviteSlug(chat.name);
  return (
    <Page title="Inviter til chat" density="sections">
      <SearchField
        autoFocus={false}
        value={q}
        onChange={setQ}
        placeholder="Søk brukere …"
      />
      <Section title="Del invitasjonslenke">
        <View className="gap-1 rounded-md border border-line bg-surface p-3">
          <Text variant="label" weight="regular" tone="ember">
            thirdplace.app/join/{slug}
          </Text>
          <UIPressable
            accessibilityRole="button"
            hitSlop={LINK_SLOP}
            onPress={() => void copyLink(`thirdplace.app/join/${slug}`)}
            className="self-start"
          >
            <Text variant="caption" weight="semibold" tone="ember">
              Kopier lenke
            </Text>
          </UIPressable>
        </View>
        <View className="items-center gap-2 rounded-md border border-line bg-surface p-4">
          <Icon name="qr-code-outline" size="3xl" tone="muted" />
          <Text variant="caption" tone="muted">
            QR-kode
          </Text>
        </View>
      </Section>
      <Section title="Foreslåtte">
        {people
          .filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()))
          .slice(0, 4)
          .map((p) => (
            <View
              key={p.id}
              className="flex-row items-center gap-3 rounded-md border border-line bg-surface p-3"
            >
              <Avatar
                name={p.name}
                source={libImage(p.avatar)}
                size="md"
                decorative
              />
              <Text variant="label" weight="semibold" className="flex-1">
                {p.name}
              </Text>
              <Button
                label={done.includes(p.id) ? "Invitert" : "Inviter"}
                variant={done.includes(p.id) ? "secondary" : "ink"}
                size="sm"
                fullWidth={false}
                onPress={() => setDone((d) => [...d, p.id])}
              />
            </View>
          ))}
      </Section>
    </Page>
  );
}

// A member opens their page (HIG review CREATE-22); «me» is your own page
// as others see it.
function MemberRow({ person, role }: Member) {
  return (
    <ListRow
      variant="card"
      title={person.name}
      subtitle={role}
      onPress={() => router.push(`/people/${person.id}` as Href)}
      // Hold to peek at the profile (2026-12-19); ListRow gives the tick.
      // You (and anyone without a page) have no peek.
      onLongPress={
        personById(person.id)
          ? () => openPersonPeek(person.id, { haptic: false })
          : undefined
      }
      longPressLabel={PEEK_ACTION_LABEL}
      leading={
        <Avatar
          name={person.name}
          source={photoSource(person.avatar)}
          size="sm"
          decorative
        />
      }
    />
  );
}
