import { useState } from "react";
import { View } from "react-native";

import { SearchField } from "@/components/pickers/Pickers";
import { Icon, Pressable, Segmented, Sheet, Text } from "@/components/ui";
import { experiences, places } from "@/fixtures";
import { distanceFromOrigin, useOrigin } from "@/lib/origin";
import type { StoryTag } from "@/lib/stories";

const KINDS = ["Steder", "Opplevelser"] as const;

// Merk et sted (stories, user 2026-12-18): one place or experience a story
// is from. Nearest first, as Legg til's place picker lists them.
export function StoryTagPicker({
  onPick,
  onClose,
}: {
  onPick: (t: StoryTag) => void;
  onClose: () => void;
}) {
  const [kind, setKind] = useState(0);
  const [q, setQ] = useState("");
  const origin = useOrigin();
  const query = q.trim().toLowerCase();
  const rows =
    kind === 0
      ? places
          .filter((p) =>
            `${p.name} ${p.category}`.toLowerCase().includes(query),
          )
          .sort(
            (a, b) =>
              distanceFromOrigin(a.coord, origin) -
              distanceFromOrigin(b.coord, origin),
          )
          .slice(0, 8)
          .map((p) => ({
            tag: { kind: "place", id: p.id } as StoryTag,
            title: p.name,
            sub: p.category,
          }))
      : experiences
          .filter((e) => e.title.toLowerCase().includes(query))
          .slice(0, 8)
          .map((e) => ({
            tag: { kind: "experience", id: e.id } as StoryTag,
            title: e.title,
            sub: e.when,
          }));

  return (
    <Sheet visible onClose={onClose} title="Merk historien">
      {(close) => (
        <View className="gap-3">
          <Segmented
            options={KINDS}
            index={kind}
            onChange={setKind}
            label="Hva du merker"
          />
          <SearchField
            value={q}
            onChange={setQ}
            placeholder={
              kind === 0 ? "Søk etter sted …" : "Søk etter opplevelse …"
            }
            autoFocus={false}
          />
          {rows.length === 0 ? (
            <Text variant="caption" tone="muted" className="py-6 text-center">
              Ingen treff på «{q}».
            </Text>
          ) : null}
          {rows.map((r) => (
            <Pressable
              key={r.tag.id}
              accessibilityRole="button"
              onPress={() => {
                onPick(r.tag);
                close();
              }}
              pressedScale={0.99}
              contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-3"
            >
              <Icon
                name={
                  r.tag.kind === "place" ? "location-outline" : "tp-experience"
                }
                size="md"
              />
              <View className="flex-1">
                <Text variant="label" weight="semibold" numberOfLines={1}>
                  {r.title}
                </Text>
                <Text variant="caption" tone="muted" numberOfLines={1}>
                  {r.sub}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </Sheet>
  );
}
