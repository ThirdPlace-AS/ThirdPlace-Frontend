import * as ExpoRouter from "expo-router";
import { router, type Href } from "expo-router";
import { useCallback, useMemo, useReducer, useRef, useState } from "react";
import {
  ScrollView,
  View,
  type ScrollViewInstance,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import {
  Divider,
  useLargeText,
  Header,
  Icon,
  IconButton,
  Screen,
  SearchBar,
  SortableList,
  type Rect,
  Pressable as UIPressable,
  Section,
  Text,
  EmptyState,
} from "@/components/ui";
import type { ItemAction } from "@/components/actions/ActionSheets";
import { ContextMenu } from "@/components/actions/ContextMenu";
import { ChatFilterPills } from "@/features/chat/ChatFilterPills";
import { ChatStoryRow } from "@/components/stories/StoryRows";
import { ChatPeek } from "@/features/chat/ChatPeek";
import { ChatRow, ChatSwipe } from "@/features/chat/ChatRow";
import type { SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";
import {
  chatFilterPills,
  filterChats,
  type ChatFilterKey,
} from "@/features/chat/chatFilters";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useCreatedVersion } from "@/fixtures/created";
import { isMember, useJoinedChats } from "@/lib/joinedChats";
import { useNotificationReads } from "@/hooks/useNotificationReads";
import { markChatRead, unreadOf, useChatReads } from "@/lib/chatReads";
import { byLastSent, useThreads, withLastSent } from "@/lib/chatThreads";
import {
  setPinnedOrder,
  togglePinnedChat,
  usePinnedChats,
} from "@/lib/pinnedChats";
import { chats, type MockChat } from "@/fixtures";
import { foldNb } from "@/lib/foldNb";
import { toggleMutedChat, useIsChatMuted } from "@/lib/mutedChats";
import { motion } from "@/theme/motion";
import { GuestPage } from "@/components/GuestPage";

// Read off the module: the tests' expo-router mocks leave these out.
const useFocusEffect: typeof ExpoRouter.useFocusEffect =
  ExpoRouter.useFocusEffect ?? (() => {});
const useScrollToTop: typeof ExpoRouter.useScrollToTop =
  ExpoRouter.useScrollToTop ?? (() => {});

const chatKey = (c: MockChat) => c.id;
const chatName = (c: MockChat) => c.name;
// The word under a swipe action's icon, where the menu's label is long.
const SWIPE_WORD: Record<string, string> = {
  "Fest øverst": "Fest",
  "Merk som lest": "Lest",
  "Opphev demping": "Lyd på",
};

// Chat tab, laid out per the design (PDF p9): search, "Aktive samtaler" (the
// collapsible Opplevelser / Steder groups are gone, user 2026-11-26: every
// chat is in the one list, the pills still narrow it), a pencil FAB for "Ny chat" (p10) and
// a link to "Arkiverte chatter" (read-only, p10). Phase 18 (founder, screen
// benchmark: WhatsApp, Telegram): a long press on a chat offers "Fest øverst"
// / "Løsne" and "Merk som lest"; pinned chats lead the list under "Festet"
// and leave their other section (src/lib/pinnedChats.ts, in memory).
// 0459 (user 2026-11-17): filter pills under the search (Alle, Ulest,
// Personer, Grupper, Opplevelser, Steder, Marked; a pill shows only while one
// of your chats matches it). The title and search stay put while the list
// scrolls, with a hairline under them once it has scrolled; the pills scroll
// with the list (user 2026-11-26). No
// realtime or messaging backend; chat types / access modes are display labels
// (BLOCKED_CONTRACT_GAP).
export default function ChatScreen() {
  return (
    <GuestPage
      title="Chat"
      illustration="guestChat"
      tab
      message="Logg inn for å se chattene dine."
      action="se chattene dine"
    >
      <ChatContent />
    </GuestPage>
  );
}

function ChatContent() {
  const [query, setQuery] = useState("");
  const large = useLargeText();
  const [filter, setFilter] = useState<ChatFilterKey>("all");
  // A row's picture, larger with the chat's actions (ChatPeek).
  const [peek, setPeek] = useState<MockChat | null>(null);
  const [peekFrom, setPeekFrom] = useState<Rect | null>(null);
  const { unread: unreadNotifs } = useNotificationReads();
  const pins = usePinnedChats();
  const reads = useChatReads();
  const reduced = useReducedMotion();

  // Folded like every other search (controls review 2026-12-24 item 94): «ost»
  // finds «Øst», «cafe» finds «Café».
  const q = foldNb(query.trim());
  // Drafts live in a plain map (src/lib/chatDrafts.ts): render again when
  // the tab comes back into focus, so a row shows «Utkast: …» (item 83).
  const [, refocus] = useReducer((n: number) => n + 1, 0);
  useFocusEffect(useCallback(() => refocus(), []));
  // A tap on the open Chat tab scrolls the list back to the top (item 100).
  const listRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(listRef);
  // Experience and place chats the viewer has not joined stay out of the list.
  const joined = useJoinedChats();
  const created = useCreatedVersion();
  // What you wrote this session is the row’s last message.
  const threads = useThreads();
  // The chat you wrote in last comes first.
  const mine = useMemo(
    () =>
      byLastSent(
        chats
          .filter((c) => c.status === "active" && isMember(c, joined))
          .map((c) => withLastSent(c, threads)),
        threads,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- created: a new group chat joined the list
    [joined, created, threads],
  );
  const visible = useMemo(
    () =>
      q
        ? mine.filter(
            (c) => foldNb(c.name).includes(q) || foldNb(c.last).includes(q),
          )
        : mine,
    [mine, q],
  );
  const unreadCount = useCallback((c: MockChat) => unreadOf(c, reads), [reads]);
  // Pills follow your chats, not the search, so they hold still while typing.
  const pills = useMemo(
    () => chatFilterPills(mine, unreadCount),
    [mine, unreadCount],
  );
  // A pill that has nothing left (the last unread chat was read) falls back
  // to Alle.
  const current: ChatFilterKey = pills.some((p) => p.key === filter)
    ? filter
    : "all";
  const flat = useMemo(
    () =>
      current === "all"
        ? null
        : filterChats(visible, current, unreadCount, pins),
    [current, visible, unreadCount, pins],
  );
  const shown = flat ?? visible;

  // The hairline under the fixed top: a shared value flips only when the list
  // crosses its top, so a scroll costs no React render.
  const scrolled = useSharedValue(0);
  const atTop = useRef(true);
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const top = e.nativeEvent.contentOffset.y <= 2;
      if (top === atTop.current) return;
      atTop.current = top;
      const to = top ? 0 : 1;
      scrolled.set(
        reduced ? to : withTiming(to, { duration: motion.duration.fast }),
      );
    },
    [reduced, scrolled],
  );
  const hairline = useAnimatedStyle(() => ({ opacity: scrolled.value }));
  // Only chats you were in (0643: a new account showed the demo's one).
  const archived = chats.filter(
    (c) => c.status === "archived" && isMember(c, joined),
  );
  const isPinned = (c: MockChat) => pins.includes(c.id);
  const pinnedChats = pins.flatMap((id) => {
    const c = visible.find((x) => x.id === id);
    return c ? [c] : [];
  });
  // "Aktive samtaler": every chat that is not pinned.
  const active = visible.filter((c) => !isPinned(c));

  const openChat = (c: MockChat) =>
    router.push({ pathname: "/chat/[id]", params: { id: c.id } });
  // One swiped-open row at a time: opening another closes the last.
  const openRow = useRef<SwipeableMethods | null>(null);
  const onRowOpen = useCallback((r: SwipeableMethods) => {
    if (openRow.current && openRow.current !== r) openRow.current.close();
    openRow.current = r;
  }, []);
  const row = (c: MockChat) => (
    <ChatListItem
      key={c.id}
      chat={c}
      pinned={isPinned(c)}
      unread={unreadOf(c, reads)}
      onOpen={openChat}
      onRowOpen={onRowOpen}
      onPicture={(from) => {
        setPeekFrom(from);
        setPeek(c);
      }}
    />
  );

  const reorderPinned = (next: MockChat[]) =>
    setPinnedOrder(next.map((c) => c.id));

  return (
    <Screen edges={["top"]}>
      <View className="bg-background">
        <View className="gap-4 px-gutter">
          <Header
            title="Chat"
            size="large"
            inset={false}
            trailing={
              <IconButton
                icon="notifications-outline"
                label="Varsler"
                badge={unreadNotifs}
                onPress={() => router.push("/notifications" as Href)}
              />
            }
          />

          <SearchBar
            value={query}
            onChangeText={setQuery}
            // The long hint was cut mid-word at large text (HIG review
            // PHONE-04, 0837).
            // It searches your chats' names and last messages, not people
            // (controls review 2026-12-24 item 84: it promised «personer»).
            placeholder={large ? "Søk i samtaler" : "Søk i samtaler …"}
            accessibilityLabel="Søk i samtaler"
          />
        </View>
        <View className="h-2" />
        <Animated.View pointerEvents="none" style={hairline}>
          <Divider />
        </Animated.View>
      </View>

      <ScrollView
        ref={listRef}
        contentContainerClassName="pb-28"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        {/* Stories first, as Instagram's inbox and Snapchat show them
            (user 2026-12-18); they scroll away with the list. Not while
            searching. */}
        {q ? null : (
          <View className="pb-2 pt-1">
            <ChatStoryRow />
          </View>
        )}
        {/* The pills scroll away with the list (user 2026-11-26: they need
            not stay put); title and search stay. */}
        {pills.length > 1 ? (
          <ChatFilterPills pills={pills} value={current} onChange={setFilter} />
        ) : null}
        <View className="gap-4 px-gutter pt-2">
          {flat && flat.length > 0 ? (
            <View className="gap-3">{flat.map(row)}</View>
          ) : null}

          {!flat && pinnedChats.length > 0 ? (
            <Section title="Festet" className="pt-2">
              {pinnedChats.length > 1 && !q ? (
                // Drag to reorder (P9): the ≡ handle at each row's end; the
                // row keeps its press and long press. Not while searching.
                <SortableList
                  data={pinnedChats}
                  keyOf={chatKey}
                  nameOf={chatName}
                  renderItem={row}
                  onReorder={reorderPinned}
                />
              ) : (
                <View className="gap-3">{pinnedChats.map(row)}</View>
              )}
            </Section>
          ) : null}

          {!flat && active.length > 0 ? (
            <Section title="Aktive samtaler" className="pt-2">
              <View className="gap-3">{active.map(row)}</View>
            </Section>
          ) : null}

          {shown.length === 0 && q ? (
            <EmptyState
              fill={false}
              icon="search"
              title="Ingen treff"
              message={`Ingen samtaler matcher «${query.trim()}».`}
              actionLabel="Tøm søk"
              onAction={() => setQuery("")}
            />
          ) : visible.length === 0 ? (
            // No chats yet: the PDF p26 empty state.
            <EmptyState
              fill={false}
              icon="chatbubble-outline"
              title="Her starter praten"
              message="Bli med på noe som skjer, så møter du folk som er der."
              actionLabel="Finn en opplevelse"
              onAction={() => router.navigate("/swipe")}
            />
          ) : null}

          {archived.length > 0 && !q && !flat ? (
            <UIPressable
              accessibilityRole="button"
              hitSlop={{ top: 5, bottom: 5, left: 8, right: 8 }}
              onPress={() => router.push("/chat/archived" as Href)}
              contentClassName="flex-row items-center gap-3 px-1 py-2"
            >
              <Icon name="archive-outline" size="md" tone="muted" />
              <Text variant="caption" tone="muted" className="flex-1">
                Arkiverte chatter ({archived.length})
              </Text>
              <Icon name="chevron-forward" size="sm" tone="muted" />
            </UIPressable>
          ) : null}
        </View>
      </ScrollView>

      <IconButton
        icon="create-outline"
        label="Ny chat"
        variant="ink"
        size="xl"
        onPress={() => router.push("/chat/new" as Href)}
        className="absolute bottom-6 right-4"
      />
      <ChatPeek chat={peek} from={peekFrom} onClose={() => setPeek(null)} />
    </Screen>
  );
}

// One chat in the list with its quick actions behind a long press and a swipe
// to the left: pin or unpin, mute or unmute (controls review 2026-12-24 item 82),
// and mark as read when there is something new.
function ChatListItem({
  chat: c,
  pinned,
  unread,
  onOpen,
  onRowOpen,
  onPicture,
}: {
  chat: MockChat;
  pinned: boolean;
  unread: number;
  onOpen: (c: MockChat) => void;
  onRowOpen: (r: SwipeableMethods) => void;
  onPicture: (from: Rect | null) => void;
}) {
  const muted = useIsChatMuted(c.id);
  const actions: ItemAction[] = [
    pinned
      ? {
          label: "Løsne",
          icon: "remove-circle-outline",
          onPress: () => togglePinnedChat(c.id),
        }
      : {
          label: "Fest øverst",
          icon: "pin-outline",
          onPress: () => togglePinnedChat(c.id),
        },
    muted
      ? {
          label: "Opphev demping",
          icon: "notifications-outline",
          onPress: () => toggleMutedChat(c.id),
        }
      : {
          label: "Demp",
          icon: "notifications-off-outline",
          onPress: () => toggleMutedChat(c.id),
        },
    ...(unread > 0
      ? [
          {
            label: "Merk som lest",
            icon: "checkmark-done-outline" as const,
            onPress: () => markChatRead(c.id),
          },
        ]
      : []),
  ];
  return (
    <ContextMenu title={c.name} actions={actions}>
      {(openMenu) => (
        // The same actions behind a swipe to the left (HIG review
        // CREATE-19): the long press alone was the only way to them.
        <ChatSwipe
          onOpen={onRowOpen}
          actions={actions.map((a) => ({
            label: a.label,
            short: SWIPE_WORD[a.label] ?? a.label,
            icon: a.icon,
            onPress: a.onPress,
          }))}
        >
          <ChatRow
            chat={c}
            pinned={pinned}
            onPress={() => onOpen(c)}
            onLongPress={openMenu}
            onPicturePress={onPicture}
          />
        </ChatSwipe>
      )}
    </ContextMenu>
  );
}
