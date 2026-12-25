// One chat in a list (Chat tab, Arkiverte chatter): avatar, name, last
// message, time and the unread count. Unread rows read as unread. Phase 18:
// a pinned chat shows a pin, and the Chat tab's rows open quick actions on a
// long press ("Flere valg" for screen readers). A tap on the picture shows
// it larger with the chat's actions (ChatPeek, user 2026-11-26; "Vis bilde"
// for screen readers). The same quick actions sit behind a swipe to the
// left (ChatSwipe; HIG review CREATE-19), for people who do not hold.
import { useRef, type ReactNode } from "react";
import { Pressable, View, type HostInstance } from "react-native";
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";

import {
  useTitleWrap,
  Avatar,
  Icon,
  measureRect,
  Pressable as UIPressable,
  type Rect,
  Text,
  type IconName,
} from "@/components/ui";
import type { MockChat } from "@/fixtures";
import { unreadOf, useChatReads } from "@/lib/chatReads";
import { chatDraft } from "@/lib/chatDrafts";
import { useIsChatMuted } from "@/lib/mutedChats";

import { chatIcon, chatPicture } from "./chatPicture";

export { chatIcon };

export function ChatRow({
  chat,
  onPress,
  onLongPress,
  onPicturePress,
  pinned = false,
}: {
  chat: MockChat;
  onPress: () => void;
  onLongPress?: () => void;
  /** The picture's window rect, so the card grows out of it (null from a
   *  screen reader's action). */
  onPicturePress?: (from: Rect | null) => void;
  pinned?: boolean;
}) {
  const icon = chatIcon(chat);
  // Name and last message take two lines at large text (HIG review
  // PHONE-04, 0837: the name was mostly lost).
  const wrap = useTitleWrap();
  // Opening a chat reads it this session (src/lib/chatReads.ts).
  const count = unreadOf(chat, useChatReads());
  const unread =
    count > 0 ? `, ${count} ${count === 1 ? "ulest" : "uleste"}` : "";
  const pin = pinned ? ", festet" : "";
  // A muted chat shows a struck bell and says so (controls review
  // 2026-12-24 item 82); a half-written message shows as «Utkast: …» in place of
  // the last message, as WhatsApp and Telegram show it (item 83). The draft map
  // is read on each render; the Chat tab renders again when it comes back
  // into focus.
  const muted = useIsChatMuted(chat.id);
  const draft = chatDraft(chat.id).trim();
  const preview = draft ? `Utkast: ${draft}` : chat.last;
  const mute = muted ? ", dempet" : "";
  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={`${chat.name}, ${preview}, ${chat.time}${unread}${pin}${mute}`}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={320}
      accessibilityActions={[
        ...(onLongPress ? [{ name: "longpress", label: "Flere valg" }] : []),
        ...(onPicturePress ? [{ name: "picture", label: "Vis bilde" }] : []),
      ]}
      onAccessibilityAction={(e) => {
        const name = e.nativeEvent.actionName;
        if (name === "longpress") onLongPress?.();
        else if (name === "picture") onPicturePress?.(null);
      }}
      press="card"
      // A flat row with a 56 dp picture, as Instagram's, WhatsApp's and
      // Messenger's inboxes (user 2026-12-25, «optimize the hierarchy and
      // layout»): the picture and the bold unread name carry the row, no card
      // frame around each chat (was a bordered card, HIG review PHONE-20).
      contentClassName="flex-row items-center gap-3 rounded-md bg-background py-2"
    >
      <Pressable
        onPress={(e) =>
          measureRect(e.currentTarget as unknown as HostInstance, (rect) =>
            onPicturePress?.(rect),
          )
        }
        disabled={!onPicturePress}
        hitSlop={6}
        // The row reads as one button; its "Vis bilde" action opens this.
        // Android kept the press as a nameless node for TalkBack (HIG review
        // PHONE-29, 0841), so it is hidden there too.
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      >
        <Avatar
          name={chat.name}
          initials={chat.initials}
          // Its own photo where it has one (review 2026-12-22, F8), as
          // WhatsApp and Instagram show on every row.
          source={chatPicture(chat)}
          icon={icon}
          size="lg"
          decorative
        />
      </Pressable>
      {/* Unread rows read as unread: bold name, ink preview and time. */}
      <View className="flex-1 gap-1">
        <Text variant="body" weight={count > 0 ? "bold" : "semibold"} {...wrap}>
          {chat.name}
        </Text>
        {/* layout review 2026-12-24: the preview reads a step above the time. */}
        <Text
          variant="label"
          tone={draft ? "ember" : count > 0 ? "ink" : "muted"}
          weight={count > 0 ? "medium" : "regular"}
          {...wrap}
        >
          {preview}
        </Text>
      </View>
      <View className="items-end gap-1">
        <Text
          variant="caption"
          tone={count > 0 ? "ink" : "muted"}
          weight="regular"
        >
          {chat.time}
        </Text>
        <View className="h-5 flex-row items-center gap-1">
          {muted ? (
            <Icon name="notifications-off-outline" size="sm" tone="muted" />
          ) : null}
          {pinned ? <Icon name="pin" size="sm" tone="muted" /> : null}
          {count > 0 ? (
            <View className="h-5 min-w-5 items-center justify-center rounded-full bg-emberStrong px-2">
              <Text
                variant="micro"
                weight="bold"
                tone="onEmber"
                className="normal-case"
                // Fixed size like the tab badge: at large text the count
                // outgrew its 20 dp pill (0976).
                allowFontScaling={false}
              >
                {String(count)}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </UIPressable>
  );
}

const ACTION_W = 72;

export type SwipeAction = {
  /** What a screen reader says ("Fest øverst"). */
  label: string;
  /** The word under the icon ("Fest"). */
  short: string;
  icon: IconName;
  onPress: () => void;
};

/** A chat row with its quick actions behind a swipe to the left, as in the
 *  notifications list. One row open at a time through `onOpen`. */
export function ChatSwipe({
  actions,
  onOpen,
  children,
}: {
  actions: readonly SwipeAction[];
  onOpen: (row: SwipeableMethods) => void;
  children: ReactNode;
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
        // Behind the row and the same as its "Flere valg" action, so a
        // screen reader does not meet them twice.
        <View
          className="flex-row gap-2 pl-2"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {actions.map((a) => (
            <Pressable
              key={a.label}
              accessibilityRole="button"
              accessibilityLabel={a.label}
              onPress={() => {
                ref.current?.close();
                a.onPress();
              }}
              className="items-center justify-center gap-1 rounded-md bg-surfaceMuted"
              style={{ width: ACTION_W }}
            >
              <Icon name={a.icon} size="md" tone="ink" />
              <Text variant="caption" weight="semibold" numberOfLines={1}>
                {a.short}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    >
      {children}
    </ReanimatedSwipeable>
  );
}
