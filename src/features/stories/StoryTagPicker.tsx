import { useMemo, useState } from "react";
import { FlatList, View } from "react-native";

import { SearchField } from "@/components/pickers/Pickers";
import { Icon, Pressable, Segmented, Sheet, Text } from "@/components/ui";
import { experiences, places } from "@/fixtures";
import { distanceFromOrigin, useOrigin } from "@/lib/origin";
import type { StoryTag } from "@/lib/stories";

const KINDS = ["Steder", "Opplevelser"] as const;

// Merk et sted (stories, user 2026-12-18): one place or experience a story
// is from. Nearest first, as Legg til's place picker lists them: every
// match in a list that scrolls, an experience by its meeting point, and no
// cancelled experience (controls review 2026-12-24, item 21).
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
  const rows = useMemo(
    () =>
      kind === 0
        ? places
            .filter((p) =>
              `${p.name} ${p.category}`.toLowerCase().includes(query),
            )
            .map((p) => ({ p, d: distanceFromOrigin(p.coord, origin) }))
            .sort((a, b) => a.d - b.d)
            .map(({ p }) => ({
              tag: { kind: "place", id: p.id } as StoryTag,
              title: p.name,
              sub: p.category,
            }))
        : experiences
            .filter(
              (e) =>
                e.status !== "cancelled" &&
                e.title.toLowerCase().includes(query),
            )
            .map((e) => ({
              e,
              d: distanceFromOrigin(e.meetingPoint.coord, origin),
            }))
            .sort((a, b) => a.d - b.d)
            .map(({ e }) => ({
              tag: { kind: "experience", id: e.id } as StoryTag,
              title: e.title,
              sub: e.when,
            })),
    [kind, query, origin],
  );

  return (
    <Sheet visible onClose={onClose} title="Merk historien" fullHeight>
      {(close) => (
        <View className="flex-1 gap-3">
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
          <FlatList
            data={rows}
            keyExtractor={(r) => r.tag.id}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            initialNumToRender={12}
            contentContainerClassName="gap-3 pb-4"
            ListEmptyComponent={
              <Text variant="caption" tone="muted" className="py-6 text-center">
                Ingen treff på «{q}».
              </Text>
            }
            renderItem={({ item: r }) => (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onPick(r.tag);
                  close();
                }}
                press="card"
                contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-3"
              >
                <Icon
                  name={
                    r.tag.kind === "place"
                      ? "location-outline"
                      : "tp-experience"
                  }
                  size="md"
                />
                <View className="flex-1">
                  <Text variant="label" numberOfLines={1}>
                    {r.title}
                  </Text>
                  <Text variant="caption" tone="muted" numberOfLines={1}>
                    {r.sub}
                  </Text>
                </View>
              </Pressable>
            )}
          />
        </View>
      )}
    </Sheet>
  );
}
