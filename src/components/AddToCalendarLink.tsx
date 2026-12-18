import { Pressable } from "react-native";

import { showToast } from "@/components/Toast";
import { Button, LINK_SLOP, Text } from "@/components/ui";
import type { MockExperience, MockSession } from "@/fixtures";
import { addToCalendar, calendarEventFor } from "@/lib/addToCalendar";

/** "Legg til i kalender" (Phase 16): the given time of an experience, in
 *  the phone's calendar app. A text link, like "Se alle tider". */
export function AddToCalendarLink({
  exp,
  session,
  tone = "ink",
  button = false,
}: {
  exp: Pick<MockExperience, "id" | "title" | "about" | "meetingPoint">;
  session: Pick<MockSession, "start" | "end"> | undefined;
  /** "ember" in plan rows, where the other actions are pink. */
  tone?: "ink" | "ember";
  /** A small «Kalender» button with an icon (Mine planer's cards, 0863). */
  button?: boolean;
}) {
  if (!session) return null;
  const label = `Legg til ${exp.title} i kalender`;
  const hint = "Åpner kalenderen med opplevelsen fylt inn";
  const open = () => {
    void addToCalendar(calendarEventFor(exp, session)).then((r) => {
      if (r === "unavailable")
        showToast({
          title: "Fikk ikke åpnet kalenderen",
          icon: "alert-circle-outline",
        });
    });
  };
  if (button)
    return (
      <Button
        label="Kalender"
        icon="calendar-outline"
        variant="secondary"
        size="sm"
        fullWidth={false}
        accessibilityLabel={label}
        accessibilityHint={hint}
        onPress={open}
      />
    );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      hitSlop={LINK_SLOP}
      onPress={open}
    >
      <Text
        variant="label"
        weight="semibold"
        tone={tone}
        className={tone === "ink" ? "underline" : "pt-1"}
      >
        Legg til i kalender
      </Text>
    </Pressable>
  );
}
