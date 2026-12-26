import { useCallback } from "react";
import { createStore, useStore } from "zustand";

import { generatedNames, messagesForChat, type MockMessage } from "@/fixtures";
import { clockLabel } from "@/lib/format";
import { getMyProfile } from "@/lib/myProfile";
import { isNewAccount, keepWithAccount } from "@/lib/newAccount";

// What the viewer adds to a chat this session (Phase 16): messages they send,
// replies that quote a message, and reactions (one per message, tapping the
// same one again removes it). In memory like the other demo stores; nothing
// is delivered (BLOCKED_CONTRACT_GAP: no messaging backend, no receipts).
export const REACTIONS = ["❤️", "😂", "👍", "😮", "😢", "🙏"] as const;

export type Reply = { author: string; text: string };
export type ThreadMessage = MockMessage & { replyTo?: Reply };
export type Thread = {
  sent: ThreadMessage[];
  /** messageId → the viewer's reaction. */
  reactions: Readonly<Record<string, string>>;
  /** Order of the viewer's last send across chats (higher is newer). */
  sentAt?: number;
};

const EMPTY: Thread = { sent: [], reactions: {} };
type State = { threads: Readonly<Record<string, Thread>> };
const store = createStore<State>(() => ({ threads: {} }));
// Counts sends this session, so the Chat list can put the chat you wrote in
// last on top without a clock.
let sends = 0;

function update(chatId: string, fn: (t: Thread) => Thread) {
  store.setState(({ threads }) => ({
    threads: { ...threads, [chatId]: fn(threads[chatId] ?? EMPTY) },
  }));
}

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();

export function sendMessage(chatId: string, text: string, replyTo?: Reply) {
  // The account's own name, not the demo person's (review 2026-12-19,
  // Chat #14).
  const me = getMyProfile().name.trim() || "Du";
  sends += 1;
  const sentAt = sends;
  update(chatId, (t) => ({
    ...t,
    sentAt,
    sent: [
      ...t.sent,
      {
        id: `local-${chatId}-${t.sent.length}`,
        author: me.split(" ")[0] ?? me,
        initials: initialsOf(me),
        text,
        time: clockLabel(),
        mine: true,
        ...(replyTo ? { replyTo } : {}),
      },
    ],
  }));
}

/** A chat just made: on top of the Chat list, as if you had written in it
 *  last (walk 2026-12-20: «Testchat» sat under a chat written in earlier). */
export function touchChat(chatId: string) {
  sends += 1;
  const sentAt = sends;
  update(chatId, (t) => ({ ...t, sentAt }));
}

export function toggleReaction(
  chatId: string,
  messageId: string,
  emoji: string,
) {
  update(chatId, (t) => {
    const next = { ...t.reactions };
    if (next[messageId] === emoji) delete next[messageId];
    else next[messageId] = emoji;
    return { ...t, reactions: next };
  });
}

// A chat's written history as the viewer sees it (C2, phone review
// 2026-12-15). The fixtures' «mine» lines are the demo person's: a new
// account never wrote them, so for it they come from one more member, a
// made-up name (never a `people` name, never one already in the chat).
const asOthers = new Map<string, MockMessage[]>();
export function chatMessagesFor(chatId: string): MockMessage[] {
  const base = messagesForChat(chatId);
  if (!isNewAccount() || !base.some((m) => m.mine)) return base;
  const hit = asOthers.get(chatId);
  if (hit) return hit;
  const taken = new Set(base.filter((m) => !m.mine).map((m) => m.author));
  const name = (generatedNames(chatId, 1, taken)[0] ?? "Kim").split(" ")[0]!;
  const initials = name.slice(0, 2).toUpperCase();
  const out = base.map((m) =>
    m.mine ? { ...m, mine: false, author: name, initials } : m,
  );
  asOthers.set(chatId, out);
  return out;
}

/** Tests and logout. */
export function resetThreads() {
  store.setState({ threads: {} });
  sends = 0;
}

const selectThreads = (s: State) => s.threads;

/** Every chat's session additions, for lists that show a last message. */
export function useThreads(): Readonly<Record<string, Thread>> {
  return useStore(store, selectThreads);
}

/** A chat as a list shows it once the viewer has written in it this session:
 *  their last message as the preview and its time (phone check 2026-11-26: the
 *  Chat list kept the fixture's last line after a send). */
export function withLastSent<
  C extends { id: string; last: string; time: string },
>(chat: C, threads: Readonly<Record<string, Thread>>): C {
  const sent = threads[chat.id]?.sent;
  const last = sent?.[sent.length - 1];
  return last ? { ...chat, last: `Du: ${last.text}`, time: last.time } : chat;
}

const WEEKDAYS = ["Søn", "Man", "Tir", "Ons", "Tor", "Fre", "Lør"];

/** How many days back a list's time label is ("18:42" today, under 1; "I går" 1,
 *  a weekday the days since it, a date or anything else further back than
 *  a week); null for no label. Only orders what the list already shows. */
export function labelDaysAgo(
  label: string | undefined,
  now: Date,
): number | null {
  if (!label) return null;
  // Today: a later time is fewer days back (still under one). A clock later
  // than now was yesterday's, as the row shows it (chatTimeLabel).
  const hm = /^(\d{1,2})[:.](\d{2})$/.exec(label);
  if (hm) {
    const min = Number(hm[1]) * 60 + Number(hm[2]);
    if (min > now.getHours() * 60 + now.getMinutes()) return 1;
    return (1440 - min) / 1441;
  }
  if (label === "I går") return 1;
  const day = WEEKDAYS.indexOf(label);
  if (day >= 0) return (now.getDay() - day + 7) % 7 || 7;
  return 8;
}

/** Chats you wrote in this session first, the latest send on top; the rest
 *  newest first by the time the row shows (walk 2026-12-24: "I går / Man /
 *  I går / Søn" read as unsorted), in their own order where it is the same
 *  (phone sweep 2026-11-26: a chat stayed where it was in the Chat list
 *  after a send). */
export function byLastSent<C extends { id: string; time?: string }>(
  list: readonly C[],
  threads: Readonly<Record<string, Thread>>,
  now: Date = new Date(),
): C[] {
  const at = (c: C) => threads[c.id]?.sentAt ?? 0;
  const ago = (c: C) => labelDaysAgo(c.time, now) ?? 0;
  return list
    .map((c, i) => ({ c, i }))
    .sort((a, b) => at(b.c) - at(a.c) || ago(a.c) - ago(b.c) || a.i - b.i)
    .map(({ c }) => c);
}

export function useThread(chatId: string): Thread {
  const select = useCallback(
    (s: State) => s.threads[chatId] ?? EMPTY,
    [chatId],
  );
  return useStore(store, select);
}

// Kept with a new account across Logg ut (R1, src/lib/newAccount.ts).
keepWithAccount(
  "chatThreads",
  () => store.getState(),
  (s) => store.setState(s, true),
);
