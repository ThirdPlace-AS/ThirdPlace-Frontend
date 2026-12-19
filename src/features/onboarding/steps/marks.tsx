// Onboarding's picked look (prototype v69 .ck and .opt, round 24 «Ink
// everywhere»): a 24 pt mark with a 2 pt grey ring, filled ink with a white
// tick when picked (round for one answer, square for several), and a row frame
// that turns ink without moving what is inside it (audit 0688: the old
// 1 → 2 pt border shifted the row's content; the ring was the line grey,
// too faint in dark).
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { Text } from "@/components/ui";
import { useThemeColors } from "@/theme";

/** The prototype's tick (CK / TICK): a 16 pt round-capped stroke, bolder
 *  than the icon font's checkmark (parity audit 2026-12-13, Low). */
export function BoldTick({ color }: { color: string | undefined }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24">
      <Path
        d="m6 12.5 4 4L18 8"
        fill="none"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function OnbMark({
  checked,
  square = false,
}: {
  checked: boolean;
  square?: boolean;
}) {
  const c = useThemeColors();
  return (
    <View
      className={`h-6 w-6 items-center justify-center border-2 ${
        square ? "rounded-xs" : "rounded-full"
      } ${checked ? "border-ink bg-ink" : "border-muted bg-surface"}`}
    >
      {checked ? <BoldTick color={c.onInk} /> : null}
    </View>
  );
}

/** The second pt of a picked row's ink frame, inside its 1 pt border (the
 *  prototype's inset box-shadow), so the row keeps its size. Put it last in
 *  a row whose border turns ink when picked. */
export function PickedRing({
  on,
  pill = false,
}: {
  on: boolean;
  pill?: boolean;
}) {
  if (!on) return null;
  return (
    <View
      pointerEvents="none"
      className={`absolute inset-0 border border-ink ${
        pill ? "rounded-full" : "rounded-md"
      }`}
    />
  );
}

/** A small grey pill under a place's name (the prototype's .why; audit
 *  0691): the reveal pages' one fact. «Du valgte …» is never shown (user
 *  2026-12-18, 0859). */
export function WhyChip({ text }: { text: string }) {
  return (
    <View className="self-start rounded-full bg-surfaceMuted px-2 py-1">
      <Text variant="caption" weight="semibold" numberOfLines={2}>
        {text}
      </Text>
    </View>
  );
}
