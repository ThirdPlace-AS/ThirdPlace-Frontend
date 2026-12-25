import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import {
  Button,
  Card,
  Icon,
  IconDisc,
  type IconName,
  Text,
} from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useElevation, motion } from "@/theme";

// A one-time tip for a gesture the screen does not show (Phase 18, from the
// screen benchmark: one coach mark for one hidden gesture, YouTube / Apple
// TipKit). The caller decides when it shows (src/lib/hints.ts: once per
// phone, one per session) and marks it seen on "Skjønner" or when the
// gesture is used. Layout on plain Views, fade on the Animated one.
export function HintBanner({
  icon,
  text,
  onDone,
}: {
  icon: IconName;
  text: string;
  onDone: () => void;
}) {
  const elev = useElevation();
  const reduced = useReducedMotion();
  return (
    <Animated.View
      entering={reduced ? undefined : FadeIn.duration(motion.duration.base)}
      exiting={reduced ? undefined : FadeOut.duration(motion.duration.fast)}
    >
      <Card
        accessibilityLiveRegion="polite"
        className="flex-row items-center gap-3"
        padding="compact"
        style={elev.card}
      >
        <IconDisc>
          <Icon name={icon} size="md" tone="ink" />
        </IconDisc>
        <Text variant="label" weight="regular" className="flex-1">
          {text}
        </Text>
        <Button
          label="Skjønner"
          size="sm"
          variant="outline"
          rounded="full"
          fullWidth={false}
          onPress={onDone}
        />
      </Card>
    </Animated.View>
  );
}
