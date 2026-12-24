import { useMemo, useState } from "react";
import { FlatList, View } from "react-native";

import {
  Avatar,
  Button,
  CheckboxMark,
  Icon,
  SearchBar,
  Pressable as UIPressable,
  Text,
  Sheet,
} from "@/components/ui";
import {
  CategoryArt,
  hasCategoryArt,
} from "@/components/illustrations/CategoryArt";
import { people, places, type MockPerson, type MockPlace } from "@/fixtures";
import { foldNb } from "@/lib/foldNb";
import { libThumb } from "@/fixtures/images";
import { isFollower, useFollowing, useRemovedFollowers } from "@/lib/following";
import { distanceFromOrigin, distanceLabelFor, useOrigin } from "@/lib/origin";
import { presentation } from "@/theme/motion";

// A picked person's chip is about 36 pt tall; 4 pt above and below make 44.
const CHIP_SLOP = { top: 4, bottom: 4 } as const;

// Shared pickers (PDF p24–p25): Velg sted, Velg kategori, Søk brukere. Search
// over fixture data only — no geocoding or user directory exists
// (BLOCKED_CONTRACT_GAP). Mount each only while open.

export function SearchField({
  value,
  onChange,
  placeholder,
  autoFocus = true,
  maxLength,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoFocus?: boolean;
  maxLength?: number;
}) {
  return (
    <SearchBar
      size="sm"
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      // In a sheet: once it has slid up, or Android shows no keyboard.
      focusAfterMs={autoFocus ? presentation.enter : undefined}
      maxLength={maxLength}
    />
  );
}

// Every match, nearest first, in a tall sheet that scrolls (controls review
// 2026-12-24 item 22: it stopped at eight with no way to the ninth), and the
// place already picked marked as picked.
export function PlacePicker({
  value,
  onPick,
  onClose,
}: {
  /** The place picked before, marked in the list. */
  value?: string | null;
  onPick: (p: MockPlace) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const origin = useOrigin();
  const needle = foldNb(q.trim());
  // Nearest first (Phase 19: places across Akershus).
  const list = useMemo(
    () =>
      places
        .filter((p) =>
          foldNb(`${p.name} ${p.category} ${p.address}`).includes(needle),
        )
        .sort(
          (a, b) =>
            distanceFromOrigin(a.coord, origin) -
            distanceFromOrigin(b.coord, origin),
        ),
    [needle, origin],
  );
  return (
    <Sheet visible onClose={onClose} title="Velg sted" fullHeight>
      {(close) => (
        <View className="flex-1 gap-2 pb-4">
          <SearchField
            value={q}
            onChange={setQ}
            placeholder="Søk etter sted …"
          />
          <FlatList
            data={list}
            keyExtractor={(p) => p.id}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            accessibilityRole="radiogroup"
            accessibilityLabel="Velg sted"
            contentContainerClassName="gap-2 pb-4"
            ListEmptyComponent={
              <Text variant="caption" tone="muted" className="py-6 text-center">
                Ingen steder matcher «{q}».
              </Text>
            }
            renderItem={({ item: p }) => {
              const picked = value === p.id;
              return (
                <UIPressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: picked }}
                  onPress={() => {
                    onPick(p);
                    close();
                  }}
                  contentClassName={`flex-row items-center gap-3 rounded-md border bg-surface p-3 ${
                    picked ? "border-ink" : "border-line"
                  }`}
                  press="card"
                >
                  <Icon name="location-outline" size="md" tone="ink" />
                  <View className="flex-1">
                    <Text variant="label">{p.name}</Text>
                    <Text variant="caption" tone="muted">
                      {p.category} · {distanceLabelFor(p.coord, origin)}
                    </Text>
                  </View>
                  {picked ? (
                    <Icon name="checkmark" size="md" tone="ink" />
                  ) : null}
                </UIPressable>
              );
            }}
          />
        </View>
      )}
    </Sheet>
  );
}

export function CategoryPicker({
  options,
  value,
  onPick,
  onClose,
}: {
  options: readonly string[];
  value: string | null;
  onPick: (c: string) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const list = options.filter((o) => foldNb(o).includes(foldNb(q.trim())));
  return (
    <Sheet visible onClose={onClose} title="Velg kategori">
      {(close) => (
        <View className="gap-2">
          {/* No keyboard on open (Add review 2026-12-15): it left about
              five categories in view; the list is short enough to scan. */}
          <SearchField
            value={q}
            onChange={setQ}
            placeholder="Søk kategori …"
            autoFocus={false}
          />
          {list.map((o) => (
            <UIPressable
              key={o}
              accessibilityRole="radio"
              accessibilityState={{ checked: value === o }}
              onPress={() => {
                onPick(o);
                close();
              }}
              press="card"
              contentClassName={`flex-row items-center gap-3 rounded-md border bg-surface px-4 py-3 ${
                value === o ? "border-ink" : "border-line"
              }`}
            >
              {hasCategoryArt(o) ? <CategoryArt name={o} size={32} /> : null}
              <Text variant="body" weight="medium" className="flex-1">
                {o}
              </Text>
              {value === o ? (
                <Icon name="checkmark" size="md" tone="ink" />
              ) : null}
            </UIPressable>
          ))}
        </View>
      )}
    </Sheet>
  );
}

// Søk brukere, several at a time (controls review 2026-12-24 item 81: it closed
// after one pick): a tap ticks a person, the picked ones sit as chips over
// the list (a tap takes one out again), and «Ferdig (n)» hands them back.
// Before anything is typed it suggests the people you follow and who follow
// you, never the whole list of hosts (CLAUDE.md, people and groups); a typed
// name searches everyone.
export function UserSearch({
  initial = [],
  onDone,
  onClose,
  title = "Søk brukere",
}: {
  /** Who is picked already (their ids). */
  initial?: readonly string[];
  /** «Ferdig»: everyone picked, in the order they were picked. */
  onDone: (picked: MockPerson[]) => void;
  onClose: () => void;
  title?: string;
}) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<readonly string[]>(initial);
  const following = useFollowing();
  useRemovedFollowers();
  const needle = foldNb(q.trim());
  const list = needle
    ? people.filter((p) => foldNb(`${p.name} ${p.handle}`).includes(needle))
    : people.filter((p) => following.has(p.id) || isFollower(p.id));
  const toggle = (id: string) =>
    setPicked((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const pickedPeople = picked.flatMap((id) => {
    const p = people.find((x) => x.id === id);
    return p ? [p] : [];
  });
  return (
    <Sheet visible onClose={onClose} title={title} fullHeight>
      {(close) => (
        <View className="flex-1 gap-3 pb-4">
          <SearchField
            value={q}
            onChange={setQ}
            placeholder="Navn eller brukernavn …"
          />
          {pickedPeople.length > 0 ? (
            <View className="flex-row flex-wrap gap-2">
              {pickedPeople.map((p) => (
                <UIPressable
                  key={p.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Fjern ${p.name}`}
                  hitSlop={CHIP_SLOP}
                  onPress={() => toggle(p.id)}
                  contentClassName="flex-row items-center gap-2 rounded-full border border-edge bg-surfaceMuted px-3 py-2"
                >
                  <Text variant="caption" weight="semibold">
                    {p.name}
                  </Text>
                  <Icon name="close" size="sm" tone="muted" />
                </UIPressable>
              ))}
            </View>
          ) : null}
          <FlatList
            data={list}
            keyExtractor={(p) => p.id}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            accessibilityLabel={title}
            ListHeaderComponent={
              needle || list.length === 0 ? undefined : (
                <Text variant="micro" tone="muted" className="pb-2">
                  Folk du følger og følgere
                </Text>
              )
            }
            ListEmptyComponent={
              <Text variant="caption" tone="muted" className="py-6 text-center">
                {needle
                  ? `Ingen brukere matcher «${q.trim()}».`
                  : "Søk etter navn eller brukernavn."}
              </Text>
            }
            renderItem={({ item: p }) => {
              const checked = picked.includes(p.id);
              return (
                <UIPressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                  accessibilityLabel={`${p.name}, ${p.handle}`}
                  onPress={() => toggle(p.id)}
                  feedback="fill"
                  contentClassName="min-h-target flex-row items-center gap-3 border-b border-line py-2"
                >
                  <Avatar
                    name={p.name}
                    source={libThumb(p.avatar)}
                    size="sm"
                    decorative
                  />
                  <View className="flex-1">
                    <Text variant="label">{p.name}</Text>
                    <Text variant="caption" tone="muted">
                      {p.handle} · {p.area}
                    </Text>
                  </View>
                  <CheckboxMark checked={checked} />
                </UIPressable>
              );
            }}
          />
          <Button
            label={
              pickedPeople.length > 0
                ? `Ferdig (${pickedPeople.length})`
                : "Ferdig"
            }
            variant="ink"
            onPress={() => {
              onDone(pickedPeople);
              close();
            }}
          />
        </View>
      )}
    </Sheet>
  );
}
