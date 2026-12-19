// Hold on a person to peek at their profile, as Instagram does (user
// 2026-12-19, «Add the effect that happens when u hold on a profile in
// Instagram», picked «Every person photo/row»): a long press on a person's
// row or photo opens a floating card over the dimmed screen with Følg,
// Melding and Se profil (`PersonPeekHost`, mounted once in the root
// layout). A tap still opens the page; the peek is a shortcut, never the
// only way. BLOCKED_CONTRACT_GAP: the people are MOCK fixtures.
import type { AccessibilityActionEvent } from "react-native";
import { createStore, useStore } from "zustand";

import { personById } from "@/fixtures";
import { haptics } from "@/lib/haptics";

const store = createStore<{ id: string | null }>(() => ({ id: null }));
const selectId = (s: { id: string | null }) => s.id;

/** Opens the peek for a fixture person; false (nothing opens) for anyone
 *  else, such as you or a made-up crowd name. A screen reader's action
 *  stays silent, as ListRow's does. */
export function openPersonPeek(
  id: string,
  { haptic = true }: { haptic?: boolean } = {},
): boolean {
  if (!personById(id)) return false;
  if (haptic) haptics.longPress();
  store.setState({ id });
  return true;
}

export function closePersonPeek() {
  store.setState({ id: null });
}

/** The person being peeked at, or null. */
export function usePersonPeekId(): string | null {
  return useStore(store, selectId);
}

/** For tests. */
export function personPeekId(): string | null {
  return store.getState().id;
}

/** The screen reader's name for the long press. */
export const PEEK_ACTION_LABEL = "Forhåndsvis profilen";

/** Spread on a Pressable to give it the peek: the long press and the same
 *  choice for a screen reader. Empty for someone who has no page. */
export function peekProps(id: string | undefined) {
  if (!id || !personById(id)) return {};
  return {
    onLongPress: () => {
      openPersonPeek(id);
    },
    delayLongPress: 320,
    accessibilityActions: [{ name: "longpress", label: PEEK_ACTION_LABEL }],
    onAccessibilityAction: (e: AccessibilityActionEvent) => {
      if (e.nativeEvent.actionName === "longpress")
        openPersonPeek(id, { haptic: false });
    },
  };
}
