// How a thread groups its messages (design audit 2026-12-25, walk 4 item 20,
// as Instagram and iMessage do): a centred time line opens the thread and
// comes back on a new day or after a long pause, so the bubbles carry no
// time of their own; a sender's run of messages, close in time and not split
// by a time line, shows their name once at the top and their face by the
// last one. Each bubble's screen-reader label still reads sender and time.
//
// The fixtures and this session's sends label a message with the clock
// today ("17.30") or with a day ("I går", "Fre", "12. juli"); nothing finer
// is known for a day label, so its messages count as one day with no gaps.

/** A pause this long (minutes) between two messages today gets a time line. */
export const TIME_LINE_GAP_MIN = 15;
/** Messages further apart than this (minutes) start a new run. */
export const RUN_GAP_MIN = 5;

type Msg = { id?: string; author: string; time: string; mine: boolean };

export type ThreadRow = {
  /** The time line over this message, if one opens here. */
  timeLine: string | null;
  /** The sender's name over this bubble (the first of a run). */
  showName: boolean;
  /** The sender's face by this bubble (the last of a run). */
  showFace: boolean;
  /** Follows the previous bubble in the same run: sits closer to it. */
  tight: boolean;
};

const CLOCK = /^(\d{1,2})[:.](\d{2})$/;

/** Minutes since midnight for a clock label; null for a day label. */
function minutesOf(label: string): number | null {
  const hm = CLOCK.exec(label);
  return hm ? Number(hm[1]) * 60 + Number(hm[2]) : null;
}

/** The day a label belongs to: today for a clock time, else the label. */
function dayOf(label: string): string {
  return minutesOf(label) === null ? label : "today";
}

/** Minutes between two labels of the same day; 0 for day labels. */
function gapMin(a: string, b: string): number {
  const ma = minutesOf(a);
  const mb = minutesOf(b);
  return ma === null || mb === null ? 0 : Math.abs(mb - ma);
}

function timeLineFor(prev: Msg | undefined, m: Msg): string | null {
  const day = dayOf(m.time);
  const newDay = !prev || dayOf(prev.time) !== day;
  if (newDay) return day === "today" ? `I dag ${m.time}` : m.time;
  if (day === "today" && gapMin(prev.time, m.time) >= TIME_LINE_GAP_MIN)
    return m.time;
  return null;
}

/** Time lines, names and faces for a thread, one row per message. `named`
 *  is false in a direct message (one other person: no names or faces). */
export function threadRows(
  messages: readonly Msg[],
  named: boolean,
  /** Messages a line sits over («Nye meldinger», «Du ble med»): a run breaks
   *  there, so the bubble under the line names its sender again (emulator
   *  check 2026-12-25: the line split a run and left its second bubble
   *  nameless). */
  breakAt: readonly (string | null | undefined)[] = [],
): ThreadRow[] {
  const lines = messages.map((m, i) => timeLineFor(messages[i - 1], m));
  // Same run: the same sender (you, or one other person), no time line
  // between, close in time.
  const joined = (i: number) => {
    const a = messages[i - 1];
    const b = messages[i];
    if (!a || !b || lines[i] !== null) return false;
    if (b.id !== undefined && breakAt.includes(b.id)) return false;
    const sameSender = a.mine ? b.mine : !b.mine && a.author === b.author;
    return sameSender && gapMin(a.time, b.time) <= RUN_GAP_MIN;
  };
  return messages.map((m, i) => ({
    timeLine: lines[i] ?? null,
    showName: named && !m.mine && !joined(i),
    showFace: named && !m.mine && !joined(i + 1),
    tight: joined(i),
  }));
}
