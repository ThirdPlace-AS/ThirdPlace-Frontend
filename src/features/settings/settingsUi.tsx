import { useState, type ReactNode } from "react";
import { View } from "react-native";
import {
  Icon,
  ListRow,
  type IconName,
  Text,
  Pressable as UIPressable,
} from "@/components/ui";
import { Switch } from "@/components/ui/Switch";
import { gutterPx } from "@/theme";

// Shared building blocks for the Settings + Privacy routes. All inert/demo:
// toggles keep local state only and persist nothing (BLOCKED_CONTRACT_GAP — no
// settings/consent backend). Kept together so both routes read as one system.

export function SettingsSection({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <View>
      {title ? (
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      {/* Rows run edge to edge (hairlines full width), text on the gutter. */}
      <View style={{ marginHorizontal: -gutterPx }}>{children}</View>
    </View>
  );
}

export function NavRow({
  icon,
  label,
  value,
  onPress,
  danger,
}: {
  icon: IconName;
  label: string;
  value?: string;
  /** Without onPress the row is plain text (no chevron, no press). */
  onPress?: () => void;
  danger?: boolean;
}) {
  return (
    <View className="border-b border-line">
      <ListRow
        icon={icon}
        title={label}
        value={value}
        onPress={onPress}
        danger={danger}
      />
    </View>
  );
}

export function ToggleRow({
  icon,
  label,
  hint,
  value,
  onValueChange,
}: {
  icon: IconName;
  label: string;
  hint?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) {
  return (
    // The whole row toggles (the switch alone was a 27 dp target); the
    // Switch stays the one accessible control, so the row is not focusable.
    <UIPressable
      accessible={false}
      onPress={() => onValueChange(!value)}
      contentClassName="flex-row items-center gap-3 border-b border-line px-gutter py-3"
      pressedScale={0.99}
    >
      <Icon name={icon} size="md" tone="ink" followText />
      <View className="flex-1 gap-1">
        <Text variant="body">{label}</Text>
        {hint ? (
          <Text variant="caption" tone="muted">
            {hint}
          </Text>
        ) : null}
      </View>
      <Switch value={value} onValueChange={onValueChange} label={label} />
    </UIPressable>
  );
}

/** A card of toggle rows: local state (export sheet), or a store's values
 *  through `values` + `onChange` (Varsler, review 2026-11-18 IJ4). */
export function ToggleList({
  items,
  initial = {},
  values,
  onChange,
}: {
  items: { label: string; hint?: string; icon: IconName }[];
  initial?: Record<string, boolean>;
  values?: Record<string, boolean>;
  onChange?: (label: string, value: boolean) => void;
}) {
  const [local, setLocal] = useState(initial);
  const state = values ?? local;
  return (
    <View style={{ marginHorizontal: -gutterPx }}>
      {items.map((i) => (
        <ToggleRow
          key={i.label}
          icon={i.icon}
          label={i.label}
          hint={i.hint}
          value={!!state[i.label]}
          onValueChange={(v) =>
            onChange
              ? onChange(i.label, v)
              : setLocal((st) => ({ ...st, [i.label]: v }))
          }
        />
      ))}
    </View>
  );
}
