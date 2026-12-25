import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { View } from "react-native";

import { Card, IconButton, Text } from "@/components/ui";

// Any start time in 15-minute steps (A2, phone review 2026-12-15; Luma and
// Meetup take any time). Hours and minutes each get − and + buttons around
// the value, as the filter sheet's Stepper does, so a screen reader and a
// thumb both reach every time; the four quick times stay as chips beside
// it in Legg til. `value` and `onChange` are "HH:MM". Holding a button
// keeps stepping until it is let go (HIG review CREATE-12, 0850: 18:00 to
// 07:00 took eleven taps), as the system's steppers do.

const STEP = 15;
const TABULAR = { fontVariant: ["tabular-nums" as const] };

/** A hold starts repeating after this long. */
export const HOLD_DELAY_MS = 400;
/** The first steps of a hold, then faster ones. */
export const REPEAT_MS = 150;
export const REPEAT_FAST_MS = 75;
const FAST_AFTER = 6;

// One step on a tap; on a hold, a step now and then one every REPEAT_MS
// (REPEAT_FAST_MS after a few) until the finger lifts. Each step reads the
// latest callback, so it works from the value the last step set.
function useHoldRepeat(step: () => void) {
  const latest = useRef(step);
  useLayoutEffect(() => {
    latest.current = step;
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stop = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  useEffect(() => stop, [stop]);
  const start = useCallback(() => {
    stop();
    let count = 0;
    const tick = () => {
      latest.current();
      count += 1;
      timer.current = setTimeout(
        tick,
        count < FAST_AFTER ? REPEAT_MS : REPEAT_FAST_MS,
      );
    };
    tick();
  }, [stop]);
  return {
    onPress: step,
    onLongPress: start,
    onPressOut: stop,
    delayLongPress: HOLD_DELAY_MS,
  };
}

export function parseClock(value: string | null): number {
  const [h, m] = (value ?? "").split(":").map(Number);
  if (h === undefined || m === undefined || Number.isNaN(h) || Number.isNaN(m))
    return 19 * 60;
  return h * 60 + m;
}

export function formatClock(minutes: number): string {
  const day = 24 * 60;
  const t = ((minutes % day) + day) % day;
  const h = Math.floor(t / 60);
  const m = t % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** The next quarter hour at or after `value` (a picked 18:00 → 18:15). */
export function nextQuarter(value: string | null): string {
  const t = parseClock(value);
  return formatClock(Math.floor(t / STEP) * STEP + STEP);
}

export function TimeSteppers({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  const t = parseClock(value);
  const hour = Math.floor(t / 60);
  const minute = t % 60;
  // Minutes wrap within the hour, so changing them never moves the hour.
  const setMinute = (m: number) =>
    onChange(formatClock(hour * 60 + ((m + 60) % 60)));
  return (
    // One adjustable control for a screen reader: swipe up or down for 15
    // minutes, the actions for an hour (HIG review CREATE-13, 0841: the
    // label sat on a View no reader could reach).
    <Card
      className="flex-row items-center justify-center gap-6"
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Starter"
      accessibilityValue={{ text: formatClock(t) }}
      accessibilityActions={[
        { name: "increment", label: "15 minutter senere" },
        { name: "decrement", label: "15 minutter tidligere" },
        { name: "hourUp", label: "Én time senere" },
        { name: "hourDown", label: "Én time tidligere" },
      ]}
      onAccessibilityAction={(e) => {
        const name = e.nativeEvent.actionName;
        if (name === "increment") setMinute(minute + STEP);
        else if (name === "decrement") setMinute(minute - STEP);
        else if (name === "hourUp") onChange(formatClock(t + 60));
        else if (name === "hourDown") onChange(formatClock(t - 60));
      }}
    >
      <Column
        value={String(hour).padStart(2, "0")}
        less="Én time tidligere"
        more="Én time senere"
        onLess={() => onChange(formatClock(t - 60))}
        onMore={() => onChange(formatClock(t + 60))}
      />
      {/* Times keep the full stop on screen (DESIGN_SYSTEM.md Numbers:
          «kl. 12.00»); the value stays "HH:MM". */}
      <Text variant="display">.</Text>
      <Column
        value={String(minute).padStart(2, "0")}
        less="15 minutter tidligere"
        more="15 minutter senere"
        onLess={() => setMinute(minute - STEP)}
        onMore={() => setMinute(minute + STEP)}
      />
    </Card>
  );
}

function Column({
  value,
  less,
  more,
  onLess,
  onMore,
}: {
  value: string;
  less: string;
  more: string;
  onLess: () => void;
  onMore: () => void;
}) {
  const up = useHoldRepeat(onMore);
  const down = useHoldRepeat(onLess);
  return (
    <View className="items-center gap-2">
      <IconButton
        icon="chevron-up"
        label={more}
        variant="filled"
        size="sm"
        {...up}
      />
      {/* The time is the point of the control: display size, as a time
          picker shows it, with even-width digits so 11 and 18 sit alike. */}
      <Text variant="display" className="min-w-12 text-center" style={TABULAR}>
        {value}
      </Text>
      <IconButton
        icon="chevron-down"
        label={less}
        variant="filled"
        size="sm"
        {...down}
      />
    </View>
  );
}
