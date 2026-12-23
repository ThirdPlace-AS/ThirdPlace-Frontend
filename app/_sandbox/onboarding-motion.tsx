import { useCallback, useRef, useState } from "react";
import { Pressable, View, type HostInstance } from "react-native";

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
import { rectOf, TokenFlight } from "@/features/onboarding/motion/TokenFlight";
import {
  pauseTokens,
  type TokenGroup,
  type TokenSpec,
} from "@/features/onboarding/motion/tokenPlan";
import { useThemeColors } from "@/theme";

// R3 check (ledger 0656): the onboarding's step changes on their own, with a
// stand-in drawing per step, so push, back, walk and rise can be watched and
// measured before the real pages exist. Dev-only route. R4 (ledger 0657):
// «Tokens» settles a token onto each word of the line above the buttons.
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
const WORDS: { key: string; label: string; group: TokenGroup }[] = [
  { key: "w1", label: "kaffe", group: "int" },
  { key: "w2", label: "Grünerløkka", group: "area" },
  { key: "w3", label: "rolige kvelder", group: "pref" },
  { key: "w4", label: "Lagret", group: "save" },
];
const NO_TOKENS: TokenSpec[] = [];
const isBlank = (b: ReadonlySet<string>, word: string) =>
  [...b].some((k) => k.startsWith(`${word}-`));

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
  const wordRefs = useRef<(HostInstance | null)[]>([]);
  const run = useRef(0);
  const [tokens, setTokens] = useState<TokenSpec[]>(NO_TOKENS);
  const [blank, setBlank] = useState<ReadonlySet<string>>(new Set());
  const onLand = useCallback(
    (key: string) =>
      setBlank((b) => {
        if (!b.has(key)) return b;
        const n = new Set(b);
        n.delete(key);
        return n;
      }),
    [],
  );
  const flyTokens = useCallback(async () => {
    const rects = await Promise.all(wordRefs.current.map(rectOf));
    const n = ++run.current;
    const view = { x: 0, y: 0, w: 10000, h: 10000 };
    const plan = pauseTokens(
      WORDS.map((w, i) => ({
        ...w,
        key: `${w.key}-${n}`,
        rect: rects[i] ?? null,
      })),
      view,
    );
    setBlank(new Set(plan.map((t) => t.key)));
    setTokens(plan);
  }, []);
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
      <View className="flex-row flex-wrap gap-2 px-4">
        {WORDS.map((w, i) => (
          <View
            key={w.key}
            ref={(v) => {
              wordRefs.current[i] = v;
            }}
            className={`rounded-xs px-1 ${isBlank(blank, w.key) ? "bg-surfaceMuted" : ""}`}
          >
            <Text
              weight="semibold"
              style={isBlank(blank, w.key) ? { opacity: 0 } : undefined}
            >
              {w.label}
            </Text>
          </View>
        ))}
      </View>
      <View className="flex-row gap-2 p-4">
        <Pressable
          accessibilityRole="button"
          onPress={flyTokens}
          className="items-center rounded-sm bg-surfaceMuted p-4"
        >
          <Text>Tokens</Text>
        </Pressable>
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
      <TokenFlight tokens={tokens} onLand={onLand} />
    </Screen>
  );
}
