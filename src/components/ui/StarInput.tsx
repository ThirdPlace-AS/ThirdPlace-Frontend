// StarInput — one to five stars, picked with a tap (controls review
// 2026-12-24 item 113): Skriv anmeldelse and «Hvordan var det?» had two looks
// (ink «n stjerner», ember «n av 5»). One colour (ink, as Airbnb's), one
// label, and a radio group: one choice of five, each star 48 × 48.
import { View } from "react-native";

import { Icon } from "./Icon";
import { ICON_TARGET, Pressable } from "./Pressable";

const STARS = [1, 2, 3, 4, 5] as const;

/** «3 av 5 stjerner» — what a screen reader hears for each star («1 av 5
 *  stjerner» too: the noun goes with the five). */
export function starLabel(n: number): string {
  return `${n} av 5 stjerner`;
}

export function StarInput({
  value,
  onChange,
  label = "Vurdering",
}: {
  /** 0 while nothing is picked. */
  value: number;
  onChange: (stars: number) => void;
  /** The group's accessible name. */
  label?: string;
}) {
  return (
    <View
      className="flex-row"
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
    >
      {STARS.map((n) => (
        <Pressable
          key={n}
          accessibilityRole="radio"
          accessibilityState={{ checked: n === value }}
          accessibilityLabel={starLabel(n)}
          onPress={() => onChange(n)}
          style={ICON_TARGET}
        >
          <Icon
            name={n <= value ? "star" : "star-outline"}
            size="xl"
            tone={n <= value ? "ink" : "muted"}
          />
        </Pressable>
      ))}
    </View>
  );
}
