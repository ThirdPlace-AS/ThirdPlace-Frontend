// One look for a vertical list of steps (design audit 2026-12-25: Verifisering,
// Jazz-samarbeid and Betalingsstatus drew three). Verifisering's stepper is
// the pattern (business review 2026-12-25, B-21): a check on a green disc
// when done, an ink ring with a dot on the step under way, a hollow ring to
// come, and a line down to the next step, green below a done step.
import { View } from "react-native";

import { Icon, Text } from "@/components/ui";

export type StepState = "done" | "current" | "todo";
export type Step = { label: string; meta?: string; state: StepState };

const SPOKEN: Record<StepState, string> = {
  done: "fullført",
  current: "pågår",
  todo: "ikke ennå",
};

export function Stepper({ steps }: { steps: readonly Step[] }) {
  return (
    // One block, so the connector runs unbroken from disc to disc.
    <View className="gap-0">
      {steps.map((s, i) => (
        <View
          key={s.label}
          className="flex-row gap-3"
          accessible
          accessibilityLabel={`${s.label}: ${SPOKEN[s.state]}${
            s.meta ? `, ${s.meta}` : ""
          }`}
        >
          <View className="items-center">
            {s.state === "done" ? (
              <View className="h-6 w-6 items-center justify-center rounded-full bg-success">
                <Icon name="checkmark" size="sm" tone="onEmber" />
              </View>
            ) : s.state === "current" ? (
              <View className="h-6 w-6 items-center justify-center rounded-full border-2 border-ink bg-surface">
                <View className="h-2 w-2 rounded-full bg-ink" />
              </View>
            ) : (
              <View className="h-6 w-6 rounded-full border-2 border-line bg-surface" />
            )}
            {i < steps.length - 1 ? (
              <View
                className={`w-0.5 flex-1 ${
                  s.state === "done" ? "bg-success" : "bg-line"
                }`}
                style={{ minHeight: 28 }}
              />
            ) : null}
          </View>
          <View className="flex-1 pb-4">
            <Text
              variant="body"
              weight={s.state === "todo" ? undefined : "semibold"}
              tone={s.state === "todo" ? "muted" : "ink"}
            >
              {s.label}
            </Text>
            {s.meta ? (
              <Text variant="caption" tone="muted">
                {s.meta}
              </Text>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}
