import { useState, type ReactNode } from "react";
import { View } from "react-native";
import {
  Card,
  Icon,
  type IconName,
  ListRow,
  Pressable as UIPressable,
  Text,
} from "@/components/ui";
import { Switch } from "@/components/ui/Switch";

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
    <View className="gap-2">
      {title ? (
        <Text
          variant="label"
          tone="muted"
          accessibilityRole="header"
          className="px-1"
        >
          {title}
        </Text>
      ) : null}
      <SettingsCard>{children}</SettingsCard>
    </View>
  );
}

/** Rows in one rounded card (user 2026-12-18, 0865: grouped as iOS
 *  Settings and Airbnb's account page do). Each row draws its own hairline
 *  under it; the card clips the last one. */
export function SettingsCard({ children }: { children: ReactNode }) {
  return (
    <Card className="overflow-hidden" padding="none">
      <View style={{ marginBottom: -1 }}>{children}</View>
    </Card>
  );
}

export function NavRow({
  icon,
  label,
  value,
  onPress,
  danger,
  locked,
}: {
  icon: IconName;
  label: string;
  value?: string;
  /** Without onPress the row is plain text (no chevron, no press). */
  onPress?: () => void;
  danger?: boolean;
  /** A guest's account-only row: a lock where the chevron was, and the
   *  press asks them to sign in (phone walk 2026-12-24: the rows looked
   *  like they would open). */
  locked?: boolean;
}) {
  return (
    <View className="border-b border-line">
      <ListRow
        icon={icon}
        title={label}
        value={value}
        onPress={onPress}
        danger={danger}
        chevron={locked ? false : undefined}
        trailing={
          locked ? (
            <Icon name="lock-closed-outline" size="sm" tone="muted" />
          ) : undefined
        }
        accessibilityHint={locked ? "Krever innlogging" : undefined}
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
    // The whole row toggles (the switch alone was a 27 dp target) and is
    // the one switch the screen reader meets: label, hint and state on one
    // node, so TalkBack reads the hint with it (controls review 2026-12-24
    // item 96). The drawn Switch is hidden from it; a double tap presses the
    // row.
    <UIPressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: value }}
      onPress={() => onValueChange(!value)}
      contentClassName="flex-row items-center gap-3 border-b border-line px-gutter py-3"
      feedback="fill"
    >
      <Icon name={icon} size="md" tone="ink" followText />
      <View className="flex-1 gap-1">
        <Text variant="body">{label}</Text>
        {hint ? (
          <Text variant="label" weight="regular" tone="muted">
            {hint}
          </Text>
        ) : null}
      </View>
      <View
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        <Switch value={value} onValueChange={onValueChange} label={label} />
      </View>
    </UIPressable>
  );
}

/** Toggle rows: local state, or a store's values through `values` +
 *  `onChange` (Varsler, review 2026-11-18 IJ4). The rows only: put them in a
 *  SettingsSection or SettingsCard (design audit 2026-12-25: a card of its
 *  own inside SettingsSection's card drew a doubled border on Varsler). */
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
    <>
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
    </>
  );
}
