import { useLayoutEffect } from "react";
import { View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { haptics } from "@/lib/haptics";
import {
  Button,
  Card,
  Icon,
  IconDisc,
  Pressable as UIPressable,
  Sheet,
  Text,
} from "@/components/ui";
import type { MockExperience, MockSession } from "@/fixtures";

import { joinedActions } from "./joinedActions";
import { presentation } from "@/theme";

// "Du er med" (Phase 18, from the screen benchmark: Airbnb's trip
// confirmation, Uber's request card): after joining, the time and the
// meeting point, then what you usually do next. Each action closes the sheet
// first; the calendar, the maps app and the chat open after it has gone.
export function JoinedSheet({
  experience,
  session,
  when,
  onClose,
}: {
  experience: MockExperience;
  session: Pick<MockSession, "start" | "end"> | undefined;
  /** The chosen time as the join card shows it ("Ons 09:00"). */
  when: string;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  // Joining is a real local completion: the success tick as the sheet opens
  // (user 2026-11-09: haptics where it makes sense). In the mount's commit,
  // not after its first paint: a passive effect came ~0.3 s later (flow
  // review 2026-12-22, F5).
  useLayoutEffect(() => {
    haptics.success();
  }, []);
  return (
    <Sheet visible onClose={onClose} title="Du er med">
      {(close) => (
        <JoinedBody
          experience={experience}
          when={when}
          reduced={reduced}
          close={close}
          actions={joinedActions(experience, session, (run) => () => {
            close();
            setTimeout(run, presentation.afterExit);
          })}
        />
      )}
    </Sheet>
  );
}

function JoinedBody({
  experience,
  when,
  reduced,
  close,
  actions,
}: {
  experience: MockExperience;
  when: string;
  reduced: boolean;
  close: () => void;
  actions: ReturnType<typeof joinedActions>;
}) {
  return (
    <View className="gap-4">
      <Card className="flex-row items-center gap-3" padding="compact">
        {/* The check springs in just after the sheet has slid up. The
              animated wrapper carries no className (dropped on a cold
              start, CLAUDE.md); the circle inside does. */}
        <Animated.View
          entering={
            reduced ? undefined : ZoomIn.delay(180).springify().damping(13)
          }
        >
          <IconDisc tone="success">
            <Icon name="checkmark" size="md" tone="success" />
          </IconDisc>
        </Animated.View>
        <View className="flex-1 gap-1">
          {/* Sheets review 2026-12-24: the name sat at 14 pt, under the
              rows below it. */}
          <Text variant="title" numberOfLines={2}>
            {experience.title}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={2}>
            {when} · {experience.meetingPoint.name}
          </Text>
        </View>
      </Card>
      <View className="gap-1">
        {actions.map((a) => (
          <UIPressable
            key={a.label}
            accessibilityRole="button"
            onPress={a.onPress}
            contentClassName="flex-row items-center gap-3 rounded-sm py-3"
          >
            <IconDisc>
              <Icon name={a.icon} size="md" tone="ink" />
            </IconDisc>
            <Text variant="body" className="flex-1">
              {a.label}
            </Text>
          </UIPressable>
        ))}
      </View>
      {/* The sheet’s one button, filled: the grey one read as disabled
          (sheets review 2026-12-24). */}
      <Button label="Ferdig" variant="ink" onPress={close} />
    </View>
  );
}
