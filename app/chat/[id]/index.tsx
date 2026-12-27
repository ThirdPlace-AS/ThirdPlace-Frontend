import { router, useLocalSearchParams, type Href } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  TextInput,
  View,
  type TextInputInstance,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  FadeInDown,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useMinute } from "@/hooks/useMinute";
import { useReducedMotion } from "@/hooks/useReducedMotion";

import {
  Avatar,
  EmptyState,
  Icon,
  BACK_ICON,
  Card,
  Divider,
  IconButton,
  KeyboardAvoider,
  onKeyboardShown,
  Pressable as UIPressable,
  Screen,
  Text,
  Button,
  type IconName,
  useInAppTextScale,
  useLargeText,
} from "@/components/ui";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { SignInPrompt } from "@/components/SignInPrompt";
import { chatById, experienceById } from "@/fixtures";
import { chatHeaderLine } from "@/features/chat/chatHeader";
import {
  firstUnreadId,
  getChatReads,
  markChatRead,
  unreadOf,
} from "@/lib/chatReads";
import { chatDraft, setChatDraft } from "@/lib/chatDrafts";
import { haptics } from "@/lib/haptics";
import { canCopy, copyText } from "@/lib/clipboard";
import { showToast } from "@/components/Toast";
import { confirmToast } from "@/copy";
import { isMember, joinChat, useJoinedChats } from "@/lib/joinedChats";
import { goBackOr } from "@/lib/navigation";
import {
  authorPhoto,
  chatPicture,
  chatTitle,
} from "@/features/chat/chatPicture";
import {
  MessageText,
  messageLinks,
  openMessageLink,
} from "@/features/chat/messageLinks";
import { threadRows } from "@/features/chat/threadLayout";
import { ReportSheet } from "@/components/actions/ActionSheets";
import { useStepBack } from "@/lib/useStepBack";
import { claimHint, markHintSeen, useHintSeen } from "@/lib/hints";
import { HintBanner } from "@/components/HintBanner";
import {
  chatMessagesFor,
  REACTIONS,
  sendMessage,
  toggleReaction,
  useThread,
  type Reply,
  type ThreadMessage,
} from "@/lib/chatThreads";
import { useCursorColors } from "@/components/ui/Input";
import { duration, useThemeColors } from "@/theme";
import { fontFamilyFor } from "@/theme/fonts";

// Chat conversation. BLOCKED_CONTRACT_GAP: no realtime/messaging
// backend, no delivery or read receipts. What the viewer sends, replies to and
// reacts with is kept for the session (src/lib/chatThreads.ts); nothing is
// delivered. Phase 16 (founder, after the section benchmark): long-press a
// message for reactions and "Svar", or swipe it right to reply with a quote.
export default function ChatThreadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const chat = chatById(id ?? "");
  const thread = useThread(id ?? "");
  const messages = useMemo<ThreadMessage[]>(
    () => [...chatMessagesFor(id ?? ""), ...thread.sent],
    [id, thread.sent],
  );
  const [replyTo, setReplyTo] = useState<Reply | null>(null);
  // A message being reported (controls review 2026-12-24 item 27).
  const [reportFor, setReportFor] = useState<ThreadMessage | null>(null);
  // The message a tapped quote scrolled to, lit for a moment (item 86).
  const [lit, setLit] = useState<string | null>(null);
  // «Til nyeste» shows once you have scrolled up from the end (item 85).
  const [awayFromEnd, setAwayFromEnd] = useState(false);
  const isDm = chat?.type === "dm";
  // The message whose reaction row is open (long press).
  const [menuFor, setMenuFor] = useState<string | null>(null);
  // "Nye meldinger" (Phase 18, WhatsApp / Telegram): a line above the first
  // message that was unread when the thread opened. Counted before opening
  // reads it, and kept while the thread is open.
  const [unreadAtOpen] = useState(() =>
    chat ? unreadOf(chat, getChatReads()) : 0,
  );
  const newFrom = useMemo(
    () => firstUnreadId(chatMessagesFor(id ?? ""), unreadAtOpen),
    [id, unreadAtOpen],
  );
  // Opening the thread reads it: its unread count and the Chat tab badge drop.
  useEffect(() => {
    if (id) markChatRead(id);
  }, [id]);
  // Guests may read but not send (master spec §4: guests cannot send
  // messages). The composer is replaced by a sign-in entry point.
  const { isGuest } = useGuestMode();
  const [promptOpen, setPromptOpen] = useState(false);
  // One-time tip for the hidden long-press (Phase 18): signed-in people, the
  // first thread they open, unless another tip showed this session.
  const hintSeen = useHintSeen("chatLongPress");
  const [hintClaimed] = useState(() => !isGuest && claimHint("chatLongPress"));
  const showHint = hintClaimed && !hintSeen && chat?.status !== "archived";
  const listRef = useRef<FlatList<ThreadMessage>>(null);
  // Open at the newest message and follow every send (the list used to open
  // at the oldest message and new bubbles landed out of view).
  const sentCount = useRef(0);
  const shownCount = useRef(-1);
  const nearEnd = useRef(true);
  // The list's last height: it shrinks frame by frame as the keyboard's
  // padding grows, and the newest line follows it down (walk 2026-12-23 W3:
  // one scroll at keyboardDidShow landed before the list had shrunk, the
  // last four messages stayed under the keyboard).
  const listH = useRef(0);
  // A new bubble lays out in more than one pass (its time row comes after):
  // the list keeps following its growth for a moment after it appears, or the
  // first message sent stayed half under the composer.
  const followUntil = useRef(0);
  const kbFollow = useRef(false);
  // The ScrollView's own scroll to the end, measured natively: FlatList's
  // works from the height it last heard in onLayout, and the keyboard's
  // last frame of padding sends none, so it stopped 20 px short.
  const toEnd = useCallback(
    (animated: boolean) =>
      listRef.current?.getNativeScrollRef()?.scrollToEnd({ animated }),
    [],
  );
  // The keyboard covers the newest lines unless the list follows it
  // (review 2026-12-19, Chat item 2). Once more when it has finished opening:
  // the list follows each shrink, but the last frame of padding sent no
  // layout and the newest bubble stayed 20 px under the composer.
  useEffect(
    () =>
      onKeyboardShown(() => {
        if (!nearEnd.current && !kbFollow.current) return;
        kbFollow.current = false;
        requestAnimationFrame(() => toEnd(true));
      }),
    [toEnd],
  );
  const chatId = chat?.id;
  const canReply = chat?.status !== "archived" && !isGuest;

  // Stable handlers taking the message, so the memoised bubbles re-render
  // only when their own message, reaction or menu changes (speed pass 0352).
  const toggleMenu = useCallback((messageId: string) => {
    markHintSeen("chatLongPress");
    setMenuFor((cur) => (cur === messageId ? null : messageId));
  }, []);
  const react = useCallback(
    (messageId: string, emoji: string) => {
      if (!chatId || !canReply) return;
      toggleReaction(chatId, messageId, emoji);
      setMenuFor(null);
    },
    [chatId, canReply],
  );
  const startReply = useCallback((m: ThreadMessage) => {
    setMenuFor(null);
    setReplyTo({ author: m.mine ? "deg selv" : m.author, text: m.text });
  }, []);
  const cancelReply = useCallback(() => setReplyTo(null), []);
  const startReport = useCallback((m: ThreadMessage) => {
    setMenuFor(null);
    setReportFor(m);
  }, []);
  // A tap on a quote goes to the message it quotes and lights it briefly,
  // as WhatsApp and Telegram do (item 86). Replies carry the author and text,
  // not an id, so the newest earlier message with both is the one.
  const litTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (litTimer.current) clearTimeout(litTimer.current);
    },
    [],
  );
  const goToQuoted = useCallback(
    (from: ThreadMessage) => {
      const reply = from.replyTo;
      if (!reply) return;
      const at = messages.findIndex((m) => m.id === from.id);
      let index = -1;
      for (let i = (at < 0 ? messages.length : at) - 1; i >= 0; i--) {
        const m = messages[i]!;
        const sameAuthor =
          reply.author === "deg selv"
            ? m.mine
            : !m.mine && m.author === reply.author;
        if (sameAuthor && m.text === reply.text) {
          index = i;
          break;
        }
      }
      if (index < 0) return;
      setMenuFor(null);
      listRef.current?.scrollToIndex({
        index,
        viewPosition: 0.4,
        animated: true,
      });
      const target = messages[index]!.id;
      setLit(target);
      if (litTimer.current) clearTimeout(litTimer.current);
      litTimer.current = setTimeout(() => setLit(null), LIT_MS);
    },
    [messages],
  );
  // System back undoes the last step first (0582): an open reaction row
  // closes, then a reply being written is dropped (the typed text stays),
  // and only then does back leave the thread.
  useStepBack(menuFor !== null || replyTo !== null, () => {
    if (menuFor !== null) setMenuFor(null);
    else setReplyTo(null);
  });
  const joinedChats = useJoinedChats();
  const send = useCallback(
    (text: string) => {
      if (!chatId) return;
      // Writing in a chat is taking part: it joins the Chat list (J2, phone
      // review 2026-12-15), as an explicit step of its own (spec §12). Only
      // a chat the viewer is not in yet: a member writing in their own DM or
      // group got «Du ble med i samtalen» (emulator check 2026-12-25).
      if (!chat || !isMember(chat, joinedChats)) joinChat(chatId);
      sendMessage(chatId, text, replyTo ?? undefined);
      setReplyTo(null);
      setMenuFor(null);
      sentCount.current += 1;
    },
    [chatId, chat, joinedChats, replyTo],
  );
  // Joined in this session (C2): a quiet «Du ble med i samtalen» where the
  // viewer came in, after what was written before them, above what they
  // write. Fixture members get no line.
  const joinedHere = joinedChats.has(id ?? "");
  const firstSentId = thread.sent[0]?.id;
  // In a group the sender's name tops their run of messages and their face
  // sits by its last one; a direct message shows neither, there is only one
  // other person (controls review 2026-12-24 item 87). Times sit on centred
  // lines between runs, not on every bubble (threadLayout.ts).
  const minute = useMinute();
  const rows = useMemo(
    () =>
      threadRows(
        messages,
        !isDm,
        [newFrom, joinedHere ? firstSentId : null],
        new Date(minute * 60_000),
      ),
    [messages, isDm, newFrom, joinedHere, firstSentId, minute],
  );
  const renderItem = useCallback(
    ({ item, index }: { item: ThreadMessage; index: number }) => {
      const row = rows[index];
      const intro =
        (joinedHere && item.id === firstSentId) ||
        item.id === newFrom ||
        !!row?.timeLine;
      return (
        // A run's later bubbles sit 4 px under the one before; a new run,
        // or a line above it, 12 px (the separator gives 4).
        <View className={`gap-3 ${row?.tight && !intro ? "" : "pt-2"}`}>
          {joinedHere && item.id === firstSentId ? <JoinedLine /> : null}
          {item.id === newFrom ? <NewMessagesLine /> : null}
          {row?.timeLine ? <TimeLine label={row.timeLine} /> : null}
          <Bubble
            message={item}
            reaction={thread.reactions[item.id]}
            menuOpen={menuFor === item.id}
            canReply={canReply}
            dm={isDm}
            showName={row?.showName ?? false}
            showFace={row?.showFace ?? false}
            lit={lit === item.id}
            onToggleMenu={toggleMenu}
            onReact={react}
            onReply={startReply}
            onReport={isGuest ? undefined : startReport}
            onQuote={goToQuoted}
          />
        </View>
      );
    },
    [
      rows,
      isDm,
      lit,
      isGuest,
      joinedHere,
      firstSentId,
      newFrom,
      thread.reactions,
      menuFor,
      canReply,
      toggleMenu,
      react,
      startReply,
      startReport,
      goToQuoted,
    ],
  );

  if (!chat) {
    return (
      <Screen>
        <EmptyState
          icon="chatbubbles-outline"
          title="Samtalen finnes ikke"
          actionLabel="Til chattene"
          onAction={() => goBackOr("/chat")}
        />
      </Screen>
    );
  }

  const pinned = chat.pinnedExperienceId
    ? experienceById(chat.pinnedExperienceId)
    : undefined;
  const headerLine = chatHeaderLine(chat);

  return (
    <Screen edges={["top", "bottom"]}>
      {/* Header */}
      <View className="flex-row items-center gap-3 border-b border-line px-gutter pb-3">
        <IconButton
          icon={BACK_ICON}
          label="Tilbake"
          onPress={() => goBackOr("/chat")}
        />
        {/* Picture and name are one button, as in WhatsApp and Messenger
            (controls review 2026-12-24 item 77): a direct message opens the
            person's page, any other chat its info. */}
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={
            isDm && chat.personId
              ? `${chatTitle(chat)}. Se profil`
              : `${chatTitle(chat)}. Åpne chat-info`
          }
          onPress={() =>
            router.push(
              (isDm && chat.personId
                ? `/people/${chat.personId}`
                : `/chat/${chat.id}/info`) as Href,
            )
          }
          className="flex-1"
          contentClassName="flex-row items-center gap-3"
        >
          {/* The chat's own picture, as its row in the list shows it. */}
          <Avatar
            name={chatTitle(chat)}
            initials={chat.initials}
            source={chatPicture(chat)}
            size="md"
            decorative
          />
          <View className="flex-1 gap-1">
            <Text variant="body" weight="semibold" numberOfLines={1}>
              {chatTitle(chat)}
            </Text>
            {/* When and where, or how many (info walk B6). One line under
              the name (user 2026-12-27, 1131: the second line made the bar
              grow); on a narrow phone the end can cut, Chat-info shows it
              whole. PHONE-21 had allowed two lines. */}
            {headerLine ? (
              <Text variant="caption" tone="muted" numberOfLines={1}>
                {headerLine}
              </Text>
            ) : null}
          </View>
        </UIPressable>
        <IconButton
          icon="information-circle-outline"
          label="Chat-info"
          size="sm"
          onPress={() => router.push(`/chat/${chat.id}/info` as Href)}
        />
      </View>

      {pinned ? (
        // Pin under the header (PDF p9): the experience this chat organizes.
        // Opens the experience page (Phase 12 H4c: full entities are pages).
        <UIPressable
          accessibilityRole="link"
          accessibilityLabel={`Festet: ${pinned.title}. Åpne opplevelsen`}
          onPress={() => router.push(`/experience/${pinned.id}` as Href)}
          feedback="fill"
          contentClassName="flex-row items-center gap-2 border-b border-line px-gutter py-3"
        >
          {/* layout review 2026-12-24: the pin says «Festet» (the a11y label
              keeps the word). */}
          <Icon name="pin-outline" size="sm" tone="muted" />
          <Text
            variant="label"
            weight="regular"
            className="flex-1"
            numberOfLines={1}
          >
            {pinned.title}
          </Text>
          <Icon name="chevron-forward" size="sm" tone="muted" />
        </UIPressable>
      ) : null}

      {showHint ? (
        <View className="px-gutter pt-3">
          <HintBanner
            icon="hand-left-outline"
            text="Hold inne en melding for å reagere eller svare."
            onDone={() => markHintSeen("chatLongPress")}
          />
        </View>
      ) : null}

      {/* Edge-to-edge Android does not resize for the keyboard either. */}
      <KeyboardAvoider>
        <View className="flex-1">
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(m) => m.id}
            // Short threads sit just above the composer, like any chat.
            // Space between messages is a separator inside each cell, never
            // the container's gap: with a gap the list found no cell between
            // two bubbles and rendered the whole thread (0967).
            contentContainerClassName="grow justify-end p-gutter"
            ItemSeparatorComponent={MessageGap}
            // To the end on open and for a new message only: a reaction or
            // an opened menu changes the size too (review 2026-12-19, Chat item 1).
            onContentSizeChange={() => {
              if (messages.length === shownCount.current) {
                if (Date.now() < followUntil.current) toEnd(false);
                return;
              }
              const first = shownCount.current < 0;
              shownCount.current = messages.length;
              if (first || nearEnd.current) {
                followUntil.current = Date.now() + FOLLOW_MS;
                toEnd(!first);
              }
            }}
            onLayout={(e) => {
              const h = e.nativeEvent.layout.height;
              const shrank = h < listH.current;
              listH.current = h;
              // A shrink that starts at the end follows to its end: the
              // scroll events in between can read as "not near the end".
              if (!shrank || !(nearEnd.current || kbFollow.current)) return;
              kbFollow.current = true;
              // Next frame, or the scroll lands before this height is mounted.
              requestAnimationFrame(() => toEnd(false));
            }}
            onScroll={(e) => {
              const { contentOffset, contentSize, layoutMeasurement } =
                e.nativeEvent;
              const gap =
                contentSize.height -
                (contentOffset.y + layoutMeasurement.height);
              nearEnd.current = gap < NEAR_END;
              // React renders only when the button comes or goes.
              const away = gap > JUMP_FROM;
              setAwayFromEnd((cur) => (cur === away ? cur : away));
            }}
            // A quoted message far up has not been laid out yet: scroll near
            // it by the average height, then once more to it.
            onScrollToIndexFailed={(info) => {
              listRef.current?.scrollToOffset({
                offset: info.averageItemLength * info.index,
                animated: false,
              });
              setTimeout(
                () =>
                  listRef.current?.scrollToIndex({
                    index: info.index,
                    viewPosition: 0.4,
                    animated: true,
                  }),
                RETRY_MS,
              );
            }}
            scrollEventThrottle={100}
            onScrollBeginDrag={() => setMenuFor(null)}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <EmptyState
                icon="chatbubbles-outline"
                title="Ingen meldinger ennå"
              />
            }
            renderItem={renderItem}
            ListFooterComponent={
              joinedHere && !firstSentId && messages.length > 0 ? (
                <View className="pt-3">
                  <JoinedLine />
                </View>
              ) : undefined
            }
          />
          {awayFromEnd ? (
            <IconButton
              icon="chevron-down"
              label="Til nyeste melding"
              variant="filled"
              onPress={() => {
                nearEnd.current = true;
                setAwayFromEnd(false);
                toEnd(true);
              }}
              className="absolute bottom-3 right-4"
            />
          ) : null}
        </View>

        {chat.status === "archived" ? (
          <View className="border-t border-line px-gutter py-3">
            <Text
              variant="label"
              weight="regular"
              tone="muted"
              className="text-center"
            >
              Arkivert. Du kan lese, men ikke sende meldinger.
            </Text>
          </View>
        ) : isGuest ? (
          <View className="border-t border-line px-gutter py-3">
            <Button
              label="Logg inn for å skrive"
              variant="ink"
              onPress={() => setPromptOpen(true)}
            />
          </View>
        ) : (
          <Composer
            chatId={chatId ?? id}
            replyTo={replyTo}
            onCancelReply={cancelReply}
            onSend={send}
          />
        )}
      </KeyboardAvoider>
      {reportFor ? (
        <ReportSheet
          target={`meldingen fra ${reportFor.author.split(" ")[0]}`}
          onClose={() => setReportFor(null)}
        />
      ) : null}
      <SignInPrompt
        visible={promptOpen}
        onClose={() => setPromptOpen(false)}
        action="skrive i chatten"
      />
    </Screen>
  );
}

// The message box keeps its own draft (speed pass 0352): typing used to
// re-render the whole thread, every bubble and its gesture, per keystroke.
// The text itself lives in a ref (R5, 0368): a keystroke renders nothing; the
// box renders only when it turns empty or not (the send button wakes up).
// What is typed but not sent stays with the chat while the app runs (HIG
// review CREATE-04, 0846): leave and come back, and it is still in the box.
function Composer({
  chatId,
  replyTo,
  onCancelReply,
  onSend,
}: {
  chatId: string;
  replyTo: Reply | null;
  onCancelReply: () => void;
  onSend: (text: string) => void;
}) {
  const colors = useThemeColors();
  const cursor = useCursorColors();
  // «Større tekst» reaches the composer as it does Input (0981).
  const textScale = useInAppTextScale();
  const input = useRef<TextInputInstance>(null);
  const [initial] = useState(() => chatDraft(chatId));
  const text = useRef(initial);
  const [ready, setReady] = useState(initial.trim().length > 0);
  const change = (t: string) => {
    text.current = t;
    setChatDraft(chatId, t);
    setReady(t.trim().length > 0);
  };
  return (
    <View className="gap-2 border-t border-line px-gutter py-3">
      {replyTo ? (
        <View className="flex-row items-center gap-2 rounded-sm bg-surfaceMuted py-2 pl-3 pr-1">
          <View className="flex-1 border-l-2 border-ember pl-2">
            <Text variant="caption" weight="semibold">
              Svarer {replyTo.author}
            </Text>
            <Text
              variant="label"
              weight="regular"
              tone="muted"
              numberOfLines={1}
            >
              {replyTo.text}
            </Text>
          </View>
          <IconButton
            icon="close"
            label="Avbryt svaret"
            size="sm"
            variant="ghost"
            onPress={onCancelReply}
          />
        </View>
      ) : null}
      <View className="flex-row items-end gap-2">
        <TextInput
          accessibilityLabel="Melding"
          className="max-h-24 flex-1 rounded-lg border border-edge bg-surface px-4 py-3 text-ink"
          style={{
            fontFamily: fontFamilyFor("regular"),
            fontSize: 16 * textScale,
          }}
          {...cursor}
          placeholder="Skriv en melding …"
          placeholderTextColor={colors.muted}
          ref={input}
          defaultValue={initial}
          onChangeText={change}
          multiline
        />
        {/* pb-1 centres the 40 button on the 48 one-line input; it stays
            at the bottom while the input grows. */}
        <View className="pb-1">
          <IconButton
            // A paper plane, not an arrow (founder 2026-11-06: no
            // arrows on buttons).
            icon="send"
            label="Send"
            variant={ready ? "ink" : "filled"}
            tone={ready ? "onInk" : "muted"}
            // The plane pops as the button wakes up with the first character.
            pop={ready}
            disabled={!ready}
            // Grey on grey at full strength, not faded to about 2:1 (HIG
            // review PHONE-21); ink once there is something to send.
            dimWhenDisabled={false}
            onPress={() => {
              const message = text.current.trim();
              if (!message) return;
              haptics.tap();
              onSend(message);
              input.current?.clear();
              change("");
            }}
          />
        </View>
      </View>
    </View>
  );
}

// 4 px between messages (pt-1 is real px); a new run adds 8 in its cell.
function MessageGap() {
  return <View className="pt-1" />;
}

// The centred time over a run: the thread's first message, a new day or a
// long pause (threadLayout.ts). Each bubble's own label still reads its time.
function TimeLine({ label }: { label: string }) {
  return (
    <Text
      variant="caption"
      tone="muted"
      className="py-1 text-center"
      importantForAccessibility="no"
      accessibilityElementsHidden
    >
      {label}
    </Text>
  );
}

// Where the viewer joined, in this session (C2).

function JoinedLine() {
  return (
    <Text variant="caption" tone="muted" className="py-1 text-center">
      Du ble med i samtalen
    </Text>
  );
}

// Above the first message that was unread when the thread opened.
function NewMessagesLine() {
  return (
    <View className="flex-row items-center gap-2 py-1">
      <View className="h-px flex-1 bg-line" />
      <Text variant="caption" weight="semibold" tone="ember">
        Nye meldinger
      </Text>
      <View className="h-px flex-1 bg-line" />
    </View>
  );
}

const REPLY_SWIPE = 56;
// Within this many points of the end, a new message or the keyboard keeps
// the list at the newest line; further up, reading is left alone.
const NEAR_END = 120;
// How long the list keeps following a new bubble's later layout passes.
const FOLLOW_MS = 600;
// «Til nyeste» shows this far from the end (about two screens of messages
// read back would be far; one bubble's height is not).
const JUMP_FROM = 400;
// How long a quoted message stays lit after its quote is tapped.
const LIT_MS = 1200;
const RETRY_MS = 120;
const FACE_W = 32;
const REACTION_SIZE = { width: 48, height: 44 };
const REACTION_SLOP = { top: 2, bottom: 2 };

// Memoised (speed pass 0352): the screen's handlers are stable and take the
// message, so a bubble renders again only when its own message, reaction or
// menu changes.
const Bubble = memo(function Bubble({
  message,
  reaction,
  menuOpen,
  onToggleMenu: toggleMenuFor,
  onReact: reactTo,
  onReply: replyTo,
  onReport: reportIt,
  onQuote: quoteTap,
  canReply,
  dm = false,
  showName = true,
  showFace = true,
  lit = false,
}: {
  message: ThreadMessage;
  reaction: string | undefined;
  menuOpen: boolean;
  onToggleMenu: (messageId: string) => void;
  onReact: (messageId: string, emoji: string) => void;
  onReply: (message: ThreadMessage) => void;
  /** «Rapporter» on someone else's message; absent for a guest. */
  onReport?: (message: ThreadMessage) => void;
  /** A tap on the quote inside a reply. */
  onQuote?: (message: ThreadMessage) => void;
  canReply: boolean;
  /** A direct message: no names or faces by the bubbles. */
  dm?: boolean;
  /** The sender's name over the first bubble of their run. */
  showName?: boolean;
  /** The sender's face by the last bubble of their run. */
  showFace?: boolean;
  /** Lit for a moment after a quote led here. */
  lit?: boolean;
}) {
  const onToggleMenu = () => toggleMenuFor(message.id);
  // With larger text a bubble may use more of the row, so lines do not
  // break after two words (pass 2026-12-20).
  const large = useLargeText();
  const onReact = (emoji: string) => reactTo(message.id, emoji);
  const onReply = () => replyTo(message);
  const onReport =
    reportIt && !message.mine ? () => reportIt(message) : undefined;
  const onQuote = quoteTap ? () => quoteTap(message) : undefined;
  const links = messageLinks(message.text);
  // «Kopier» (HIG review CREATE-17): the long press belongs to the
  // reactions, so copying sits beside «Svar» under them.
  const onCopy = () => {
    onToggleMenu();
    void copyText(message.text).then((ok) => {
      if (ok) showToast(confirmToast.textCopied);
    });
  };
  const reduced = useReducedMotion();
  // Only messages written in this session slide in from the composer; the
  // fixture history is already there. No delivered/read ticks (no backend).
  const entering =
    message.id.startsWith("local-") && !reduced
      ? FadeInDown.duration(duration.base)
      : undefined;
  // Swipe right to reply (WhatsApp / Instagram): the bubble follows the
  // finger a little and springs back; past the threshold it quotes.
  const x = useSharedValue(0);
  const pan = Gesture.Pan()
    .enabled(canReply)
    .activeOffsetX(14)
    .failOffsetY([-12, 12])
    .onUpdate((e) => {
      x.value = Math.max(0, Math.min(e.translationX, 72));
    })
    .onEnd(() => {
      if (x.value >= REPLY_SWIPE) {
        runOnJS(haptics.selection)();
        runOnJS(onReply)();
      }
      x.value = reduced ? 0 : withSpring(0);
    });
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));
  const mine = message.mine;
  const quoted = message.replyTo
    ? `, svar til ${message.replyTo.author}: ${message.replyTo.text}`
    : "";
  const label = `${mine ? "Du" : message.author}: ${message.text}${quoted}, ${message.time}${
    reaction ? `, reaksjon ${reaction}` : ""
  }`;

  const body = (
    <Pressable
      onLongPress={() => {
        // The platform's long-press tick as the reactions open (user
        // 2026-11-09: haptics where it makes sense).
        haptics.longPress();
        onToggleMenu();
      }}
      delayLongPress={280}
      accessibilityLabel={label}
      accessibilityHint="Hold for å reagere eller svare"
      accessibilityActions={[
        { name: "react", label: "Reager" },
        ...(canReply ? [{ name: "reply", label: "Svar" }] : []),
        ...(canCopy() ? [{ name: "copy", label: "Kopier" }] : []),
        ...(links.length > 0 ? [{ name: "link", label: "Åpne lenken" }] : []),
        ...(message.replyTo && onQuote
          ? [{ name: "quote", label: "Gå til meldingen det svares på" }]
          : []),
        ...(onReport ? [{ name: "report", label: "Rapporter" }] : []),
      ]}
      onAccessibilityAction={(e) => {
        const name = e.nativeEvent.actionName;
        if (name === "reply") onReply();
        else if (name === "link") openMessageLink(links[0]!);
        else if (name === "quote") onQuote?.();
        else if (name === "report") onReport?.();
        else if (name === "copy")
          void copyText(message.text).then((ok) => {
            if (ok) showToast(confirmToast.textCopied);
          });
        else onToggleMenu();
      }}
    >
      {mine ? (
        <View
          className={`rounded-md rounded-br-sm px-4 py-3 ${
            lit ? "bg-emberStrong" : "bg-ink"
          }`}
        >
          {message.replyTo ? (
            <Quote reply={message.replyTo} onInk onPress={onQuote} />
          ) : null}
          <MessageText variant="body" tone="onInk" text={message.text} />
        </View>
      ) : (
        // Filled, no outline, as Instagram and iMessage (design audit
        // 2026-12-25); lit after a quote led here.
        <View
          className={`rounded-md rounded-bl-sm px-4 py-3 ${
            lit ? "bg-ember/15" : "bg-surfaceMuted"
          }`}
        >
          {showName ? (
            <Text variant="caption" weight="semibold" tone="muted">
              {message.author}
            </Text>
          ) : null}
          {message.replyTo ? (
            <Quote reply={message.replyTo} onPress={onQuote} />
          ) : null}
          <MessageText variant="body" text={message.text} />
        </View>
      )}
    </Pressable>
  );

  return (
    <Animated.View
      entering={entering}
      style={{
        alignSelf: mine ? "flex-end" : "flex-start",
        maxWidth: large ? "92%" : mine ? "80%" : "82%",
        gap: 4,
      }}
    >
      {menuOpen ? (
        <ReactionBar
          current={reaction}
          onReact={canReply ? onReact : undefined}
          onReply={canReply ? onReply : undefined}
          onCopy={canCopy() ? onCopy : undefined}
          onReport={onReport}
          alignEnd={mine}
        />
      ) : null}
      <GestureDetector gesture={pan}>
        <Animated.View style={slide}>
          {mine || dm ? (
            body
          ) : (
            <View className="flex-row items-end gap-2">
              {showFace ? (
                <Avatar
                  name={message.author}
                  initials={message.initials}
                  source={authorPhoto(message.author)}
                  size="sm"
                  decorative
                />
              ) : (
                <View style={{ width: FACE_W }} />
              )}
              <View className="shrink">{body}</View>
            </View>
          )}
        </Animated.View>
      </GestureDetector>
      {reaction ? (
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={`Fjern reaksjonen ${reaction}`}
          onPress={() => onReact(reaction)}
          // A 26 dp badge: 48 to touch (HIG review 0836; 48 since 2026-12-24).
          hitSlop={{ top: 10, bottom: 12, left: 10, right: 10 }}
          press="small"
          className={mine ? "self-end" : dm ? "self-start" : "ml-10 self-start"}
          contentClassName="rounded-full border border-line bg-surface px-2 py-1"
        >
          <Text variant="caption">{reaction}</Text>
        </UIPressable>
      ) : null}
    </Animated.View>
  );
});

// The quoted message inside a reply.
// A tap on it goes to the message it quotes (item 86); the bubble's own
// accessibility action does the same for a screen reader.
function Quote({
  reply,
  onInk = false,
  onPress,
}: {
  reply: Reply;
  onInk?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessible={false}
      className={`mb-2 rounded-sm border-l-2 px-2 py-1 ${
        onInk ? "border-onInk bg-onInk/15" : "border-ember bg-surface"
      }`}
    >
      <Text
        variant="caption"
        weight="semibold"
        tone={onInk ? "onInk" : "ink"}
        numberOfLines={1}
      >
        {reply.author.charAt(0).toUpperCase() + reply.author.slice(1)}
      </Text>
      <Text
        variant="label"
        weight="regular"
        tone={onInk ? "onInk" : "muted"}
        numberOfLines={2}
      >
        {reply.text}
      </Text>
    </Pressable>
  );
}

// Long press: a reaction row over the message and, under it, one card with
// «Svar», «Kopier» and (on someone else's message) «Rapporter», one per
// line, so nothing wraps on a 360 pt phone. Both sit over the bubble so the
// latest message's menu stays above the composer.
function ReactionBar({
  current,
  onReact,
  onReply,
  onCopy,
  onReport,
  alignEnd,
}: {
  current: string | undefined;
  /** Absent where you can't write (a guest, an archived chat). */
  onReact?: (emoji: string) => void;
  onReply?: () => void;
  onCopy?: () => void;
  /** Someone else's message only. */
  onReport?: () => void;
  alignEnd: boolean;
}) {
  const side = alignEnd ? "self-end" : "self-start";
  return (
    <View className={`gap-1 ${side}`}>
      {onReact ? (
        <View
          accessibilityRole="toolbar"
          accessibilityLabel="Reager på meldingen"
          className={`flex-row items-center rounded-full border border-line bg-surface px-2 py-1 ${side}`}
        >
          {REACTIONS.map((r) => (
            <UIPressable
              key={r}
              accessibilityRole="button"
              accessibilityLabel={`Reager med ${r}`}
              accessibilityState={{ selected: current === r }}
              onPress={() => onReact(r)}
              // 48 wide side by side, 48 tall with the slop (review 2026-11-18
              // CMP-04: about 32 before; 48 wide since 2026-12-24).
              hitSlop={REACTION_SLOP}
              style={REACTION_SIZE}
              press="small"
              fill
              contentClassName={`items-center justify-center rounded-full ${
                current === r ? "bg-surfaceMuted" : ""
              }`}
            >
              <Text variant="title">{r}</Text>
            </UIPressable>
          ))}
        </View>
      ) : null}
      {/* One card, one action per line, right under the reactions and over
          the message (sheets review 2026-12-24: pill rows wrapped
          «Rapporter» onto a row of its own). Rapporter last, in red. */}
      {onReply || onCopy || onReport ? (
        <Card
          padding="none"
          className={`overflow-hidden ${side}`}
          style={ACTION_CARD}
        >
          {onReply ? (
            <BarAction
              icon="arrow-undo-outline"
              label="Svar"
              onPress={onReply}
            />
          ) : null}
          {onCopy ? (
            <BarAction icon="copy-outline" label="Kopier" onPress={onCopy} />
          ) : null}
          {onReport ? (
            <>
              {onReply || onCopy ? <Divider /> : null}
              <BarAction
                icon="flag-outline"
                label="Rapporter"
                onPress={onReport}
                danger
              />
            </>
          ) : null}
        </Card>
      ) : null}
    </View>
  );
}

const ACTION_CARD = { minWidth: 200 } as const;

function BarAction({
  icon,
  label,
  onPress,
  danger = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  const tone = danger ? "danger" : "ink";
  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      feedback="fill"
      contentClassName="min-h-target flex-row items-center gap-3 px-4"
    >
      <Icon name={icon} size="md" tone={tone} />
      <Text variant="body" tone={tone} className="flex-1" numberOfLines={1}>
        {label}
      </Text>
    </UIPressable>
  );
}
