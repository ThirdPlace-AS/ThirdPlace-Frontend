// The line under a chat's name in its thread (info walk B6, 2026-12-26: it
// said «Opplevelse-chat · Åpen · 7 i chatten», the app's own words for the
// chat). Like WhatsApp and Messenger's event chats, it says what matters
// in the conversation: an experience chat when and where it meets, a group
// how many are in it, a direct message nothing. How you get in («Åpen»)
// stays in Chat-info.
import {
  experienceById,
  placeById,
  CHAT_TYPE_LABEL,
  type MockChat,
} from "@/fixtures";
import { placeTypeLabel } from "@/components/map/services/itemType";
import { membersLabel } from "@/lib/format";
import { whenLabel } from "@/lib/whenLabel";

export function chatHeaderLine(
  chat: MockChat,
  now: Date = new Date(),
): string | null {
  if (chat.type === "dm") return null;
  const count = chat.members ? `${chat.members} i chatten` : null;
  if (chat.type === "experience") {
    const exp = chat.pinnedExperienceId
      ? experienceById(chat.pinnedExperienceId)
      : undefined;
    if (exp) {
      const where = placeById(exp.placeId)?.name ?? exp.meetingPoint.name;
      const when = exp.status === "cancelled" ? "Avlyst" : whenLabel(exp, now);
      return [when, where, count].filter(Boolean).join(" · ");
    }
  }
  if (chat.type === "user_created" || chat.type === "group_swipe")
    return chat.members
      ? membersLabel(chat.members)
      : CHAT_TYPE_LABEL[chat.type];
  if (chat.type === "place" || chat.type === "business") {
    const place = chat.placeId ? placeById(chat.placeId) : undefined;
    // The chat is often named after its place: then it says what kind of
    // place («Kafé»), not the name twice nor «Steds-chat».
    const what = !place
      ? null
      : place.name !== chat.name
        ? place.name
        : placeTypeLabel(place);
    return [what, count].filter(Boolean).join(" · ") || null;
  }
  // Marketplace and anything else: the count, else the kind of chat.
  return count ?? CHAT_TYPE_LABEL[chat.type];
}
