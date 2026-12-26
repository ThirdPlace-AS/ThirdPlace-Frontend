import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { Avatar, Icon, Pressable, Text } from "@/components/ui";
import type { RingState } from "@/lib/stories";
import { brandGradient } from "@/theme";
import type { ImageProps } from "expo-image";

const RING = 3;
const GAP = 3;

// The ring around a photo that has a story (user 2026-12-18, as Instagram
// and Snapchat draw it): the brand gradient while one is not seen yet, a
// thin grey line once all are seen, nothing without a live story. The
// inner gap is the page's background, so the ring reads on any photo.
// Longer than about a circle's width at caption size: such a word gets one
// line with «…» rather than a mid-word break.
const LONG_WORD = /\S{12,}/;

export function StoryRing({
  ring,
  size,
  children,
}: {
  ring: RingState;
  /** The photo's own diameter (ring and gap go outside it). */
  size: number;
  children: ReactNode;
}) {
  if (ring === "none") return <>{children}</>;
  const outer = size + 2 * (RING + GAP);
  return (
    <View
      style={{ width: outer, height: outer }}
      className="items-center justify-center"
    >
      {ring === "new" ? (
        <LinearGradient
          colors={brandGradient}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
          style={[StyleSheet.absoluteFill, { borderRadius: outer / 2 }]}
          pointerEvents="none"
        />
      ) : (
        <View
          pointerEvents="none"
          className="absolute inset-0 rounded-full border-2 border-line"
        />
      )}
      <View
        className="items-center justify-center rounded-full bg-background"
        style={{ width: size + 2 * GAP, height: size + 2 * GAP }}
      >
        {children}
      </View>
    </View>
  );
}

/** The width a ringed photo takes, for rows that line circles up. */
export function ringedSize(size: number) {
  return size + 2 * (RING + GAP);
}

/** One circle of a story row: the ringed photo over a short name. */
export function StoryCircle({
  name,
  source,
  ring,
  label,
  hint,
  onPress,
  add,
  onAdd,
}: {
  name: string;
  source?: ImageProps["source"];
  ring: RingState;
  /** The name under the circle (a first name, «Din historie»). */
  label: string;
  hint?: string;
  onPress: () => void;
  /** A + on the photo's corner (your own circle). */
  add?: boolean;
  /** The +'s own action; without it the circle's press covers it. */
  onAdd?: () => void;
}) {
  // Avatar "lg" (56); every circle takes the ringed size, ring or not,
  // so the row's photos and names line up.
  const size = 56;
  const outer = ringedSize(size);
  const spoken =
    ring === "new"
      ? `${label}, ny historie`
      : ring === "seen"
        ? `${label}, historie`
        : label;
  return (
    <View style={{ width: outer + 8 }} className="items-center gap-1">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={spoken}
        accessibilityHint={hint}
        onPress={onPress}
        press="small"
      >
        <View
          style={{ width: outer, height: outer }}
          className="items-center justify-center"
        >
          <StoryRing ring={ring} size={size}>
            <Avatar name={name} source={source} size="lg" decorative />
          </StoryRing>
        </View>
      </Pressable>
      {add ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ny historie"
          onPress={onAdd ?? onPress}
          // 21 px drawn, 48 to the finger (DESIGN_SYSTEM.md §4 targets).
          hitSlop={14}
          className="absolute"
          style={{ top: outer - 24, right: 4 }}
          contentClassName="h-6 w-6 items-center justify-center rounded-full border-2 border-background bg-ink"
        >
          <Icon name="add" size="sm" tone="onInk" />
        </Pressable>
      ) : null}
      <Text
        variant="caption"
        tone={ring === "new" ? "ink" : "muted"}
        // A name wider than the circle («Din historie» at larger text,
        // phone walk 2026-12-20; a group's name) takes a second line at
        // the same size: shrinking it to fit drew a group's name far
        // smaller than Chat's names (walk 2026-12-25; Android ignores
        // minimumFontScale). A single word too long for the circle
        // («Morgenkaffe-gjengen») would break mid-word on a second line, so
        // it stays on one line and ends in «…», as Instagram's row does
        // (emulator check 2026-12-25).
        numberOfLines={LONG_WORD.test(label) ? 1 : 2}
        ellipsizeMode="tail"
        className="text-center"
        // The circle's button already says the name: TalkBack read the
        // names a second time as their own stops (walk 2026-12-24).
        importantForAccessibility="no"
        accessibilityElementsHidden
      >
        {label}
      </Text>
    </View>
  );
}
