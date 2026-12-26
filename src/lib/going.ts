import { createStore, useStore } from "zustand";

import { attendeesForExperience, experienceById, people } from "@/fixtures";
import type { LibraryKey } from "@/fixtures/images";
import { getMyProfile, type ProfilePhoto } from "@/lib/myProfile";

// Who's going (Phase 16, founder 2026-11-07 after the section benchmark:
// opt-in per person, like Airbnb). A face only for people who chose "Vis meg
// som deltaker" (the viewer too, once joined and opted in); the count is
// everyone going. Faces and count come from the experience's attendee list
// (MOCK), so they never disagree with "Se deltakere".

export type GoingFace = {
  key: string;
  name: string;
  initials: string;
  avatar?: ProfilePhoto;
};
export type Going = { faces: GoingFace[]; count: number };

export const MAX_FACES = 3;

const portraitOf = (name: string): LibraryKey | undefined =>
  people.find((p) => p.name === name)?.avatar as LibraryKey | undefined;

export function goingFor(
  expId: string,
  viewer: { joined: boolean; showMe: boolean } = {
    joined: false,
    showMe: false,
  },
): Going {
  const exp = experienceById(expId);
  if (!exp) return { faces: [], count: 0 };
  const shown = attendeesForExperience(expId)
    .filter((a) => a.shown)
    .map((a) => ({
      key: a.id,
      name: a.name,
      initials: a.initials,
      avatar: portraitOf(a.name),
    }));
  const me: GoingFace[] =
    viewer.joined && viewer.showMe
      ? [
          {
            key: "me",
            name: "Du",
            initials: "DU",
            // Your own photo (0639: a picked photo or none, not the
            // demo portrait).
            avatar: getMyProfile().avatar,
          },
        ]
      : [];
  return {
    faces: [...me, ...shown].slice(0, MAX_FACES),
    count: exp.going + (viewer.joined ? 1 : 0),
  };
}

/** "5 skal" (Facebook's Norwegian "Skal" for going). */
export const goingLabel = (count: number) => `${count} skal`;

/** "3 plasser igjen" or "ingen ledige plasser". */
export function spotsLeftLabel(e: { capacity: number; going: number }): string {
  const left = Math.max(0, e.capacity - e.going);
  return left > 0 ? `${left} plasser igjen` : "ingen ledige plasser";
}

/** No free spots left: the card says «ingen ledige plasser». Lists put
 *  these last (user 2026-12-26: «Full ones last»). */
export function isFull(e: { capacity: number; going: number }): boolean {
  return e.capacity - e.going <= 0;
}

/** Cards: "5 skal · 3 plasser igjen" or "8 skal · ingen ledige plasser". */
export function goingLine(e: { capacity: number; going: number }): string {
  return `${goingLabel(e.going)} · ${spotsLeftLabel(e)}`;
}

// The viewer's own "Vis meg som deltaker" (Personvern). Off by default and,
// like the other Personvern switches, kept in memory only: visibility is an
// account setting (BLOCKED_CONTRACT_GAP).
const store = createStore(() => ({ showMe: false }));
const selectShowMe = (s: { showMe: boolean }) => s.showMe;

export function setShowMeAsAttendee(next: boolean) {
  if (store.getState().showMe === next) return;
  store.setState({ showMe: next });
}

export function useShowMeAsAttendee(): boolean {
  return useStore(store, selectShowMe);
}
