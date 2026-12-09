import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";

import { Screen, Text } from "@/components/ui";
import type { SceneName } from "@/features/onboarding/art/scenes.generated";
import {
  districtOf,
  nextOf,
  ORDER,
  panKind,
  prevOf,
  type StepId,
} from "@/features/onboarding/flow";
import { OnbStage } from "@/features/onboarding/motion/stage";
import { StepTransition } from "@/features/onboarding/motion/StepTransition";
import { useThemeColors } from "@/theme";

// R3 check (ledger 0656): the onboarding's step changes on their own, with a
// stand-in drawing per step, so push, back, walk and rise can be watched and
// measured before the real pages exist. Dev-only route.
const STAND_IN: SceneName[] = [
  "journey",
  "nameTag",
  "bdayCake",
  "placeSign",
  "dayCafe",
  "reach",
  "planWall",
  "room",
  "picnic",
  "park",
  "noticeBoard",
  "spend",
  "shop",
  "genderBadge",
  "bar",
  "spread",
  "globe",
  "photoBoard",
];
const sceneFor = (n: StepId) => STAND_IN[ORDER.indexOf(n) % STAND_IN.length]!;
const NONE = {};
const ALL = () => true;

function Page({ n }: { n: StepId }) {
  return (
    <View className="flex-1 gap-4 px-6 pt-6">
      <Text variant="caption">
        {n} · {districtOf(n)}
      </Text>
      <OnbStage name={sceneFor(n)} on={NONE} />
      <View className="gap-2">
        {["Ett", "To", "Tre"].map((l) => (
          <View key={l} className="rounded-sm border border-line p-4">
            <Text>{l}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function OnboardingMotion() {
  const c = useThemeColors();
  const [step, setStep] = useState<StepId>(ORDER[0]!);
  const [back, setBack] = useState(false);
  const go = useCallback(
    (dir: 1 | -1) => {
      const to = dir > 0 ? nextOf(step, ALL) : prevOf(step, ALL);
      if (to == null) return;
      setBack(dir < 0);
      setStep(to);
    },
    [step],
  );
  const renderStep = useCallback((n: StepId) => <Page n={n} />, []);
  const nx = nextOf(step, ALL);
  return (
    <Screen>
      <View className="flex-1">
        <StepTransition
          step={step}
          back={back}
          renderStep={renderStep}
          background={c.background ?? "transparent"}
        />
      </View>
      <View className="flex-row gap-2 p-4">
        <Pressable
          accessibilityRole="button"
          onPress={() => go(-1)}
          className="flex-1 items-center rounded-sm bg-surfaceMuted p-4"
        >
          <Text>Forrige</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => go(1)}
          className="flex-1 items-center rounded-sm bg-ink p-4"
        >
          <Text className="text-background">
            Neste {nx != null ? `(${panKind(step, nx)})` : ""}
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}
