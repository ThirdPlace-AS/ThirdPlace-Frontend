// The route param an experience page reads to say who invited the viewer
// (walk 4, 2026-12-25, user: an experience opened from a Varsler invite shows
// «<Name> inviterte deg» at the top of its body). The value is a person id
// from the fixtures. Shared by the Varsler row that adds it and the pages
// that read it: /experience/[id] reads it from its own params; /map reads it
// beside `focus` and keeps it here while that experience is the sheet's root,
// so the page sheet (rendered in the app-root portal) can read it.
import { createStore, useStore } from "zustand";

export const INVITED_BY_PARAM = "invitedBy" as const;

/** Godta on a Varsler invite: the page answers the invite on arrival, as a
 *  press on its own primary button would (the pay or waiting-list sheet, or
 *  joining with «Du er med» when it is free). Value "1". */
export const ACCEPT_INVITE_PARAM = "join" as const;

/** Whether a route param value asks the page to accept the invite. */
export function acceptsInvite(value: string | string[] | undefined): boolean {
  const v = Array.isArray(value) ? value[0] : value;
  return v === "1";
}

/** The person id in a route param value, or null when there is none. */
export function invitedByFrom(
  value: string | string[] | undefined,
): string | null {
  const v = Array.isArray(value) ? value[0] : value;
  return v && v.trim().length > 0 ? v : null;
}

type MapInvite = { experienceId: string; personId: string } | null;

const store = createStore<{ invite: MapInvite }>(() => ({ invite: null }));

/** The map's open invite: set when /map opens an experience with the param,
 *  cleared once another item (or none) is the sheet's root. */
export function setMapInvite(invite: MapInvite) {
  const now = store.getState().invite;
  if (
    now?.experienceId === invite?.experienceId &&
    now?.personId === invite?.personId
  )
    return;
  store.setState({ invite });
}

/** Who invited the viewer to this experience, as the map opened it. */
export function useMapInvitedBy(experienceId: string): string | null {
  return useStore(store, (s) =>
    s.invite?.experienceId === experienceId ? s.invite.personId : null,
  );
}
