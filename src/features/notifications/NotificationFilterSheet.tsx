// Filtrer for Varsler (user 2026-11-27, 0561, Instagram's notification
// filter): Kategorier (the kinds of notice) and Kontotyper (people you follow,
// verified accounts), Fjern alt to clear and Bruk to apply side by side. The picks
// stay a draft until Bruk. "Merk alle lest" sits here too (user 2026-11-27):
// it acts at once and closes the sheet. It is a quiet action under the
// filters, so the filters come first (sheets review 2026-12-24).
import { useState } from "react";
import { View } from "react-native";

import { CheckboxRow } from "@/components/CheckboxRow";
import {
  Button,
  Icon,
  LINK_SLOP,
  Pressable as UIPressable,
  Section,
  Sheet,
  Text,
} from "@/components/ui";
import type { NotificationType } from "@/fixtures";

import {
  NO_NOTIFICATION_FILTER,
  NOTIFICATION_CATEGORIES,
  isNotificationFilterOn,
  type NotificationFilter,
} from "./notificationFilters";

export function NotificationFilterSheet({
  value,
  onApply,
  onClose,
  unread,
  onMarkAllRead,
}: {
  value: NotificationFilter;
  onApply: (next: NotificationFilter) => void;
  onClose: () => void;
  /** Unread notices; Merk alle lest is off at 0. */
  unread: number;
  onMarkAllRead: () => void;
}) {
  const [draft, setDraft] = useState<NotificationFilter>(value);
  const toggleType = (t: NotificationType) =>
    setDraft((d) => {
      const types = new Set(d.types);
      if (types.has(t)) types.delete(t);
      else types.add(t);
      return { ...d, types };
    });
  const on = isNotificationFilterOn(draft);
  return (
    <Sheet visible onClose={onClose} title="Filtrer">
      {(close) => (
        <View className="gap-6">
          <Section title="Kategorier" rows>
            {NOTIFICATION_CATEGORIES.map((c) => (
              <CheckboxRow
                key={c.type}
                label={c.label}
                checked={draft.types.has(c.type)}
                onToggle={() => toggleType(c.type)}
              />
            ))}
          </Section>
          <Section title="Kontotyper" rows>
            <CheckboxRow
              label="Personer du følger"
              checked={draft.onlyFollowing}
              onToggle={() =>
                setDraft((d) => ({ ...d, onlyFollowing: !d.onlyFollowing }))
              }
            />
            <CheckboxRow
              label="Verifisert"
              checked={draft.onlyVerified}
              onToggle={() =>
                setDraft((d) => ({ ...d, onlyVerified: !d.onlyVerified }))
              }
            />
          </Section>
          {/* A sheet row on the other rows' left edge (design audit
              2026-12-25: the ghost button's padding indented it); faded
              and inert with nothing unread. */}
          <UIPressable
            accessibilityRole="button"
            accessibilityLabel="Merk alle lest"
            disabled={unread === 0}
            onPress={() => {
              onMarkAllRead();
              close();
            }}
            feedback="fill"
            contentClassName="min-h-target flex-row items-center gap-3 py-3"
          >
            <Icon name="checkmark-done-outline" size="md" followText />
            <Text variant="body">Merk alle lest</Text>
          </UIPressable>
          {/* Filtre's footer (design audit 2026-12-25): «Fjern alt» as a
              text button, then the main button filling the rest. */}
          <View className="flex-row items-center gap-4">
            <UIPressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !on }}
              disabled={!on}
              // The muted label says it; a dim on top hid it.
              dimWhenDisabled={false}
              onPress={() => setDraft(NO_NOTIFICATION_FILTER)}
              hitSlop={LINK_SLOP}
              contentClassName="py-3"
            >
              <Text
                variant="body"
                weight="semibold"
                tone={on ? "ink" : "muted"}
              >
                Fjern alt
              </Text>
            </UIPressable>
            <View className="flex-1">
              <Button
                label="Bruk"
                variant="ink"
                onPress={() => {
                  onApply(draft);
                  close();
                }}
              />
            </View>
          </View>
        </View>
      )}
    </Sheet>
  );
}
