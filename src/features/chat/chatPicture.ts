// A chat's own picture: the person's photo, the experience's first photo, the
// place's cover or the group's cover. The chat row draws it small (review
// 2026-12-22, F8: groups and places showed initials or a glyph) and the peek
// draws it large.

import {
  experienceById,
  groups,
  people,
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

const authorPhotos = new Map<string, PhotoSource | undefined>();

/** A message author's photo: the person the display name stands for
 *  («Sofie» or «Sofie L.» is Sofie Lind), as chat info and the chat list
 *  draw them (walk 2026-12-25: the thread showed «SO» instead). A name that
 *  is nobody in `people` keeps its initials. */
export function authorPhoto(author: string): PhotoSource | undefined {
  if (authorPhotos.has(author)) return authorPhotos.get(author);
  const [first, initial] = author.replace(/\./g, "").split(" ");
  const person = people.find((p) => {
    const [pFirst, pLast] = p.name.split(" ");
    return pFirst === first && (!initial || (pLast ?? "").startsWith(initial));
  });
  const photo = person?.avatar ? libImage(person.avatar) : undefined;
  authorPhotos.set(author, photo);
  return photo;
}

/** The name a chat goes by. The rule (design audit 2026-12-25, walk 4 item
 *  24): a direct message is named by its person's full name, as their
 *  profile, chat info's person row and Varsler name them, in the chat list,
 *  the thread's header and chat info alike (the list said «Maria M.», chat
 *  info «Maria Movik»). Any other chat keeps its own name. */
export function chatTitle(chat: MockChat): string {
  if (chat.type !== "dm" || !chat.personId) return chat.name;
  return personById(chat.personId)?.name ?? chat.name;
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
