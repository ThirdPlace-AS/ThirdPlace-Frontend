// Chip (docs/design/DESIGN_SYSTEM.md §4) — the one selectable pill.
// "filled": selected = ink fill (filters, interests, segmented choices).
// "outline": selected = 2 px ink ring, optional icon (map "Filtre" type grids,
// per the PDF video). Replaces <Chip>, <TypeChip> and inline pills.
// Shell tables: base/toggle.
import { memo, type ReactNode } from "react";
import { ActivityIndicator, View } from "react-native";
import { touchTarget, useThemeColors } from "@/theme";

import { Icon, type IconName } from "./Icon";
import { Pressable, type PressableProps } from "./Pressable";
import { Text } from "./Text";
import {
  toggleClass,
  toggleHeight,
  toggleShell,
  type ToggleSize,
  type ToggleVariant,
} from "./base/toggle";

export type ChipVariant = ToggleVariant;
export type ChipSize = ToggleSize;

export type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  variant?: ChipVariant;
  size?: ChipSize;
  icon?: IconName;
  /** Drawn before the label instead of an icon (an interest's pin disc). */
  leading?: ReactNode;
  /** Drawn after the label: a ✕ on a removable chip, a ▾ on one that
   *  opens a menu (design audit 2026-12-25). */
  trailingIcon?: IconName;
  disabled?: boolean;
  /** Waiting on something real (a GPS fix): a spinner in place of the icon,
   *  presses ignored, announced as busy. Never set on a timer. */
  busy?: boolean;
  /** "radio" when the chip is one of a single-choice group. */
  role?: "button" | "radio" | "checkbox";
  testID?: string;
  /** Extra screen-reader actions, e.g. "Flytt opp" on a sortable chip (P9). */
  accessibilityActions?: PressableProps["accessibilityActions"];
  onAccessibilityAction?: PressableProps["onAccessibilityAction"];
  accessibilityHint?: string;
  /** Spoken name when it should say more than the label (default: label). */
  accessibilityLabel?: string;
};

export const Chip = memo(function Chip({
  label,
  selected = false,
  onPress,
  variant = "filled",
  size = "md",
  icon,
  leading,
  trailingIcon,
  disabled,
  busy = false,
  role = "button",
  testID,
  accessibilityActions,
  onAccessibilityAction,
  accessibilityHint,
  accessibilityLabel = label,
}: ChipProps) {
  const filledOn = variant === "filled" && selected;
  const c = useThemeColors();
  const shell = toggleClass({ size, shell: toggleShell(variant, selected) });
  const body = (
    <>
      {leading}
      {busy ? (
        <ActivityIndicator
          size="small"
          color={filledOn ? c.onInk : c.ink}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      ) : icon ? (
        <Icon
          name={icon}
          size="md"
          tone={filledOn ? "onInk" : selected ? "ink" : "muted"}
          followText
        />
      ) : null}
      <Text
        variant={size === "sm" ? "caption" : "label"}
        // A filled chip says it is picked with its ink fill; turning the
        // words bold as well widened it and shifted the chips after it
        // (onboarding walk 2026-12-26, Interesser). Outline chips keep bold.
        weight={selected && !filledOn ? "semibold" : "medium"}
        tone={filledOn ? "inverse" : "ink"}
      >
        {label}
      </Text>
      {trailingIcon ? (
        <Icon
          name={trailingIcon}
          size="sm"
          tone={filledOn ? "onInk" : "ink"}
          followText
        />
      ) : null}
    </>
  );
  // A plain chip without an action is a label (tags, vibes, interests): no
  // press scale, not announced as a button. Radio/checkbox chips
  // stay controls.
  if (!onPress && role === "button") {
    return (
      <View
        testID={testID}
        accessible
        accessibilityLabel={accessibilityLabel}
        className={shell}
        style={{ minHeight: toggleHeight[size] }}
      >
        {body}
      </View>
    );
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{
        ...(role === "button" ? { selected } : { checked: selected }),
        busy,
        disabled: !!disabled,
      }}
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={onAccessibilityAction}
      onPress={busy ? undefined : onPress}
      disabled={disabled}
      press="small"
      // A 32 or 40 px chip still gets a 48 dp target vertically.
      hitSlop={(touchTarget - toggleHeight[size]) / 2}
      contentClassName={shell}
      contentStyle={{ minHeight: toggleHeight[size] }}
    >
      {body}
    </Pressable>
  );
});
