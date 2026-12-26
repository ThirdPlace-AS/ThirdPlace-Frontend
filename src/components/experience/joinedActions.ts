import { router, type Href } from "expo-router";
import { useMemo, useState } from "react";
import { Linking } from "react-native";

import { showToast } from "@/components/Toast";
import type { IconName } from "@/components/ui";
import {
  chatForExperience,
  sessionsFor,
  type MockExperience,
  type MockSession,
} from "@/fixtures";
import { addToCalendar, calendarEventFor } from "@/lib/addToCalendar";
import { shortSessionLabel } from "@/lib/dates";
import { openDirections } from "@/lib/directions";
import { joinChat } from "@/lib/joinedChats";
import { reminderTimes, setReminders } from "@/lib/reminders";

import { useExperienceSession } from "./useExperienceSession";

export type JoinedAction = {
  label: string;
  icon: IconName;
  onPress: () => void;
};

/**
 * The time the viewer joined: the picked one ("Velg tidspunkt") or the
 * next. Shared by the floating join card and the page's «Du er med» card
 * (PR-03) so both name the same time.
 */
export function useJoinSession(experience: MockExperience | undefined) {
  const [chosenId] = useExperienceSession(experience?.id ?? "");
  const [now] = useState(() => new Date());
  const sessions = useMemo(
    () => (experience ? sessionsFor(experience, now, 8) : []),
    [experience, now],
  );
  const session = sessions.find((s) => s.id === chosenId) ?? sessions[0];
  const when = session
    ? shortSessionLabel(session.start, now)
    : (experience?.when ?? "");
  return { session, sessions, now, when };
}

/**
 * Seats at the picked time (controls review 2026-12-24, item 15): the page's
 * «x av y plasser tatt» and the join card's «N igjen» both come from the
 * chosen session, the viewer's own seat counted once joined. Without a
 * session, the experience's own counts.
 */
export function seatsAt(
  experience: Pick<MockExperience, "capacity" | "going">,
  session: Pick<MockSession, "spotsLeft"> | undefined,
  joined: boolean,
): { left: number; taken: number } {
  const free = session?.spotsLeft ?? experience.capacity - experience.going;
  const left = Math.max(0, free - (joined ? 1 : 0));
  return { left, taken: Math.max(0, experience.capacity - left) };
}

/**
 * What you usually do once you are in: the calendar, the maps app, the
 * chat. `wrap` lets a sheet close before the action runs (JoinedSheet);
 * the page card runs them straight away. The chat row is left out for an
 * experience without one.
 */
export function joinedActions(
  experience: MockExperience,
  session:
    | (Pick<MockSession, "start" | "end"> & Partial<Pick<MockSession, "id">>)
    | undefined,
  wrap: (run: () => void) => () => void = (run) => run,
  /** On the page (the «Du er med» card): only what the page shows nowhere
   *  else. The chat has its bottom bar and Samtalen section, the route its
   *  «Hvor vi møtes» (info walk 2026-12-26 C2: the chat showed three times). */
  onPage = false,
): JoinedAction[] {
  const chat = chatForExperience(experience.id);
  // Reminders a day before and an hour before (D4), while one is ahead.
  const ahead = session ? reminderTimes(session.start) : [];
  const reminderKey = `${experience.id}:${session?.id ?? session?.start.getTime()}`;
  return [
    ...(session && ahead.length
      ? [
          {
            label: "Minn meg på det",
            icon: "notifications-outline" as const,
            onPress: wrap(() => {
              void setReminders({
                key: reminderKey,
                experienceId: experience.id,
                title: experience.title,
                start: session.start,
              }).then((r) => showToast(reminderToast(r, ahead.length)));
            }),
          },
        ]
      : []),
    ...(session
      ? [
          {
            label: "Legg til i kalender",
            icon: "calendar-outline" as const,
            onPress: wrap(() => {
              void addToCalendar(calendarEventFor(experience, session)).then(
                (r) => {
                  if (r === "unavailable")
                    showToast({
                      title: "Fikk ikke åpnet kalenderen",
                      icon: "alert-circle-outline",
                    });
                },
              );
            }),
          },
        ]
      : []),
    ...(onPage
      ? []
      : [
          {
            label: "Veibeskrivelse",
            icon: "navigate-outline" as const,
            onPress: wrap(() => {
              void openDirections(experience.meetingPoint.coord).then((ok) => {
                if (!ok)
                  showToast({
                    title: "Fikk ikke åpnet kartappen",
                    tone: "error",
                  });
              });
            }),
          },
        ]),
    ...(chat && !onPage
      ? [
          {
            label: "Til samtalen",
            icon: "chatbubbles-outline" as const,
            // Choosing the chat makes the viewer a member, so it shows in
            // Chat (J2, phone review 2026-12-15). Joining the experience alone
            // does not: chat membership is its own step (spec §12).
            onPress: wrap(() => {
              joinChat(chat.id);
              router.push(`/chat/${chat.id}` as Href);
            }),
          },
        ]
      : []),
  ];
}

function reminderToast(
  r: Awaited<ReturnType<typeof setReminders>>,
  count: number,
) {
  switch (r) {
    case "set":
      return {
        title:
          count > 1
            ? "Du får en påminnelse dagen før og en time før"
            : "Du får en påminnelse en time før",
        icon: "notifications-outline" as const,
      };
    case "already":
      return {
        title: "Påminnelsen er allerede satt",
        icon: "notifications-outline" as const,
      };
    case "denied":
      return {
        title: "Varsler er slått av for ThirdPlace",
        body: "Slå dem på i telefonens innstillinger.",
        icon: "notifications-off-outline" as const,
        // The way back is the phone's settings: one tap there (HIG review
        // ACCOUNT-09, 0848).
        action: {
          label: "Åpne innstillinger",
          onPress: () => void Linking.openSettings(),
        },
      };
    default:
      return {
        title: "Fikk ikke satt påminnelsen",
        icon: "alert-circle-outline" as const,
      };
  }
}
