// A chat's own picture: the person's photo, the experience's first photo, the
// place's cover or the group's cover. The chat row draws it small (review
// 2026-12-22, F8: groups and places showed initials or a glyph) and the peek
// draws it large.

import {
  experienceById,
  groups,
  personById,
  placeById,
  type MockChat,
} from "@/fixtures";
import { coverForPlace, libImage } from "@/fixtures/images";

import type { PhotoSource } from "@/fixtures/photoSource";
import type { IconName } from "@/components/ui";

/** The glyph a chat without a face shows (experience or place). */
export function chatIcon(chat: MockChat): IconName | undefined {
  return chat.type === "experience"
    ? "tp-experience"
    : chat.type === "place" || chat.type === "business"
      ? "cafe-outline"
      : undefined;
}

/** The chat's own picture, when it has one. */
export function chatPicture(chat: MockChat): PhotoSource | undefined {
  if (chat.personId) {
    const avatar = personById(chat.personId)?.avatar;
    return avatar ? libImage(avatar) : undefined;
  }
  if (chat.pinnedExperienceId) {
    return experienceById(chat.pinnedExperienceId)?.photos[0];
  }
  if (chat.placeId) {
    const place = placeById(chat.placeId);
    return place ? libImage(coverForPlace(place)) : undefined;
  }
  const group = groups.find((g) => g.chatId === chat.id);
  return group ? libImage(group.cover) : undefined;
}
