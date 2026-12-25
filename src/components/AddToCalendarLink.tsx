import { showToast } from "@/components/Toast";
import { QuickAction } from "@/components/QuickAction";
import { LINK_SLOP, LINK_TARGET, Text, Pressable } from "@/components/ui";
import type { MockExperience, MockSession } from "@/fixtures";
import { addToCalendar, calendarEventFor } from "@/lib/addToCalendar";

/** "Legg til i kalender" (Phase 16): the given time of an experience, in
 *  the phone's calendar app. A text link, like "Se alle tider". */
export function AddToCalendarLink({
  exp,
  session,
  button = false,
}: {
  exp: Pick<MockExperience, "id" | "title" | "about" | "meetingPoint">;
  session: Pick<MockSession, "start" | "end"> | undefined;
  /** A «Kalender» tile, icon over the word (Mine planer's cards, 0863). */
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
      <QuickAction
        icon="calendar-outline"
        label="Kalender"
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
      feedback="dim"
      style={LINK_TARGET}
      onPress={open}
    >
      {/* An ink link in the label weight, as «Se alle tider», no underline
          (user 2026-12-25; the pink plan-row variant went in 0863). */}
      <Text variant="label">Legg til i kalender</Text>
    </Pressable>
  );
}
