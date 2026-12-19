// Varsler's row media (0460, Instagram benchmark 2, user
// 2026-11-17; the type pills were removed 2026-11-26). Pure: who an actor is, and what a row's
// thumbnail shows. MOCK fixtures only (BLOCKED_CONTRACT_GAP: no notification
// feed exists).
import type { ImageSourcePropType } from "react-native";

import {
  businessForPlace,
  experienceById,
  groupById,
  people,
  personById,
  placeById,
  type MockNotification,
  type MockPerson,
  type NotificationType,
} from "@/fixtures";
import { coverForPlace, libImage } from "@/fixtures/images";

/** The person behind a notice, when the actor is one (for their photo). */
export function notificationPerson(
  n: MockNotification,
): MockPerson | undefined {
  if (n.target.kind === "person") {
    const p = personById(n.target.id);
    if (p) return p;
  }
  return people.find((p) => p.name === n.actorName);
}

/** The place a notice is from, when the place itself is the actor
 *  («Oslo Kaffebar fikk en ny anmeldelse»). */
function actorPlace(n: MockNotification) {
  if (n.target.kind !== "place" && n.target.kind !== "reviews") return;
  const p = placeById(n.target.id);
  return p && p.name === n.actorName ? p : undefined;
}

/** The actor's round photo, as Instagram: the person's portrait, or the
 *  place's own photo when the place is the actor; none for a group chat
 *  (it has no photo), which keeps its initials. */
export function notificationActorPhoto(
  n: MockNotification,
): ImageSourcePropType | undefined {
  const person = notificationPerson(n);
  if (person) return libImage(person.avatar);
  const place = actorPlace(n);
  return place ? libImage(coverForPlace(place)) : undefined;
}

/** Whether the actor is verified: a person with the badge, or a place whose
 *  business is verified (MOCK flags, user 2026-11-27). */
export function notificationVerified(n: MockNotification): boolean {
  const p = notificationPerson(n);
  if (p) return p.verified === true;
  if (n.target.kind === "place" || n.target.kind === "reviews")
    return businessForPlace(n.target.id)?.verified === true;
  return false;
}

/** The photo of what a notice names: an experience, place or group. */
export function notificationThumb(
  n: MockNotification,
): ImageSourcePropType | undefined {
  const { kind, id } = n.target;
  // The place is already the round photo: no second copy on the right.
  if (actorPlace(n)) return undefined;
  if (kind === "experience") return experienceById(id)?.photos[0];
  if (kind === "group") {
    const g = groupById(id);
    return g ? libImage(g.cover) : undefined;
  }
  if (kind === "place" || kind === "reviews") {
    const p = placeById(id);
    return p ? libImage(coverForPlace(p)) : undefined;
  }
  return undefined;
}

// Filtrer (user 2026-11-27, 0561, Instagram's Varsler filter): which kinds of
// notice to show and whether only people the viewer follows or verified
// accounts (user 2026-11-27). Empty kinds = every kind; both account kinds
// picked keep either. Screen state only, like the rest of the inbox.
export type NotificationFilter = {
  types: ReadonlySet<NotificationType>;
  onlyFollowing: boolean;
  onlyVerified: boolean;
};

export const NO_NOTIFICATION_FILTER: NotificationFilter = {
  types: new Set(),
  onlyFollowing: false,
  onlyVerified: false,
};

/** Filtrer's Kategorier, in the order they show. */
export const NOTIFICATION_CATEGORIES: {
  type: NotificationType;
  label: string;
}[] = [
  { type: "follow", label: "Følgere" },
  { type: "message", label: "Meldinger" },
  { type: "join", label: "Påmeldinger" },
  { type: "invite", label: "Invitasjoner" },
  { type: "review", label: "Anmeldelser" },
];

export function isNotificationFilterOn(f: NotificationFilter): boolean {
  return f.types.size > 0 || f.onlyFollowing || f.onlyVerified;
}

/** The notices a filter keeps. `followingIds`: people the viewer follows. */
export function applyNotificationFilter(
  items: readonly MockNotification[],
  f: NotificationFilter,
  followingIds: ReadonlySet<string>,
): MockNotification[] {
  return items.filter((n) => {
    if (f.types.size > 0 && !f.types.has(n.type)) return false;
    if (f.onlyFollowing || f.onlyVerified) {
      const p = notificationPerson(n);
      const followed = f.onlyFollowing && !!p && followingIds.has(p.id);
      const verified = f.onlyVerified && notificationVerified(n);
      if (!followed && !verified) return false;
    }
    return true;
  });
}
