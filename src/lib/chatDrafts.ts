// Half-written messages, one per chat, kept while the app runs (HIG review
// CREATE-04, 0846): leaving a thread, or opening its info page and coming
// back, used to drop what was typed. Memory only, like every other piece of
// account content (nothing about the account is stored on the device).
const drafts = new Map<string, string>();

/** The unsent text for a chat, or "" when there is none. */
export function chatDraft(chatId: string): string {
  return drafts.get(chatId) ?? "";
}

/** Keep (or, when blank, drop) the unsent text for a chat. */
export function setChatDraft(chatId: string, text: string): void {
  if (text.trim().length === 0) drafts.delete(chatId);
  else drafts.set(chatId, text);
}

/** Forget every draft (sign-out: the next account starts without them). */
export function resetChatDrafts(): void {
  drafts.clear();
}
