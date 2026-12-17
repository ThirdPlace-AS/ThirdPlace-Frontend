import { View } from "react-native";

import { IconButton, Text } from "@/components/ui";

// Any start time in 15-minute steps (A2, phone review 2026-12-15; Luma and
// Meetup take any time). Hours and minutes each get − and + buttons around
// the value, as the filter sheet's Stepper does, so a screen reader and a
// thumb both reach every time; the four quick times stay as chips beside
// it in Legg til. `value` and `onChange` are "HH:MM".

const STEP = 15;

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
    <View
      className="flex-row items-center justify-center gap-6 rounded-md border border-line bg-surface p-4"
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
      <Text variant="title" weight="bold">
        :
      </Text>
      <Column
        value={String(minute).padStart(2, "0")}
        less="15 minutter tidligere"
        more="15 minutter senere"
        onLess={() => setMinute(minute - STEP)}
        onMore={() => setMinute(minute + STEP)}
      />
    </View>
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
  return (
    <View className="items-center gap-2">
      <IconButton
        icon="chevron-up"
        label={more}
        variant="filled"
        size="sm"
        onPress={onMore}
      />
      <Text variant="title" weight="bold" className="w-12 text-center">
        {value}
      </Text>
      <IconButton
        icon="chevron-down"
        label={less}
        variant="filled"
        size="sm"
        onPress={onLess}
      />
    </View>
  );
}
