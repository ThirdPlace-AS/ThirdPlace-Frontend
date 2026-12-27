import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import {
  Button,
  Card,
  Icon,
  Text,
  Pressable as UIPressable,
} from "@/components/ui";
import { CancelSheet } from "@/components/actions/ActionSheets";
import {
  attendeesForExperience,
  experienceById,
  type ExperienceStatus,
} from "@/fixtures";

import type { PushFn } from "../sheetTypes";

const statusLabel: Record<ExperienceStatus, string> = {
  open: "Åpen",
  waitlist: "Venteliste",
  full: "Fullt",
  joined: "Påmeldt",
  cancelled: "Avlyst",
};

export function HostContent({ id, push }: { id: string; push: PushFn }) {
  const exp = experienceById(id);
  const [status, setStatus] = useState<ExperienceStatus | null>(
    exp?.status ?? null,
  );
  const [cancelOpen, setCancelOpen] = useState(false);

  if (!exp) {
    return (
      <Text variant="label" weight="regular" tone="muted">
        Fant ikke arrangementet.
      </Text>
    );
  }

  const attendees = attendeesForExperience(exp.id);

  return (
    <View className="gap-4">
      <View>
        <Text variant="body" weight="semibold">
          {exp.title}
        </Text>
        <Text variant="label" weight="regular" tone="muted">
          {exp.when} · Status: {status ? statusLabel[status] : "—"}
        </Text>
      </View>

      <UIPressable
        press="card"
        accessibilityRole="button"
        // The host sees every guest (the public list names only those who
        // opted in, Phase 16).
        onPress={() => push({ kind: "guests", id: exp.id })}
      >
        <Card padding="compact">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Icon name="people-outline" size="md" tone="ink" />
              <Text variant="body">
                Deltakere ({attendees.length}/{exp.capacity})
              </Text>
            </View>
            <Icon name="chevron-forward" size="md" tone="muted" />
          </View>
        </Card>
      </UIPressable>

      {/* Host actions (PDF p6): Rediger opens the Add flow; Avlys confirms in
          a sheet first. The earlier "Marker som fullført" / "Gjenåpne"
          controls were invented and are removed. */}
      <Button
        label="Rediger"
        variant="secondary"
        onPress={() =>
          router.navigate({
            pathname: "/add",
            params: { edit: exp.id, at: String(Date.now()) },
          })
        }
      />

      {/* Avlys reads as the destructive one, set apart from Rediger
          (controls review 2026-12-24 item 61); the sheet still asks first.
          16 above and below the line (sheets review 2026-12-24: 28 / 16). */}
      {status === "cancelled" ? null : (
        <View className="border-t border-line pt-4">
          <Button
            label="Avlys"
            variant="danger"
            onPress={() => setCancelOpen(true)}
          />
        </View>
      )}
      {cancelOpen ? (
        <CancelSheet
          title={exp.title}
          going={exp.going}
          onClose={() => setCancelOpen(false)}
          onConfirm={() => setStatus("cancelled")}
        />
      ) : null}
    </View>
  );
}
