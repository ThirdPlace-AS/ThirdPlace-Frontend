import { Fragment, useMemo, useState } from "react";
import { FlatList, View } from "react-native";

import {
  Avatar,
  Button,
  Chip,
  Divider,
  ListRow,
  SearchBar,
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
        // One row design for every pick list (sheets review 2026-12-24):
        // the sheet’s radio rows between hairlines, no extra bottom pad.
        <View className="flex-1 gap-3">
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
            contentContainerClassName="pb-4"
            ItemSeparatorComponent={Divider}
            ListEmptyComponent={
              <Text variant="body" tone="muted" className="py-6 text-center">
                Ingen steder matcher «{q.trim()}».
              </Text>
            }
            renderItem={({ item: p }) => (
              <ListRow
                variant="sheet"
                icon="location-outline"
                title={p.name}
                subtitle={`${p.category} · ${distanceLabelFor(p.coord, origin)}`}
                selected={value === p.id}
                onPress={() => {
                  onPick(p);
                  close();
                }}
              />
            )}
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
        <View className="gap-3">
          {/* No keyboard on open (Add review 2026-12-15): it left about
              five categories in view; the list is short enough to scan. */}
          <SearchField
            value={q}
            onChange={setQ}
            placeholder="Søk kategori …"
            autoFocus={false}
          />
          {/* The sheet's radio rows between hairlines, as Velg sted
              (design audit 2026-12-25: they were bordered cards). */}
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel="Velg kategori"
          >
            {list.map((o, i) => (
              <Fragment key={o}>
                {i > 0 ? <Divider /> : null}
                <ListRow
                  variant="sheet"
                  leading={
                    hasCategoryArt(o) ? (
                      <CategoryArt name={o} size={32} />
                    ) : undefined
                  }
                  title={o}
                  selected={value === o}
                  onPress={() => {
                    onPick(o);
                    close();
                  }}
                />
              </Fragment>
            ))}
          </View>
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
        <View className="flex-1 gap-3">
          <SearchField
            value={q}
            onChange={setQ}
            placeholder="Navn eller brukernavn …"
          />
          {pickedPeople.length > 0 ? (
            <View className="flex-row flex-wrap gap-2">
              {pickedPeople.map((p) => (
                <Chip
                  key={p.id}
                  size="sm"
                  trailingIcon="close"
                  label={p.name}
                  accessibilityLabel={`Fjern ${p.name}`}
                  onPress={() => toggle(p.id)}
                />
              ))}
            </View>
          ) : null}
          <FlatList
            data={list}
            keyExtractor={(p) => p.id}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            accessibilityLabel={title}
            contentContainerClassName="pb-4"
            ItemSeparatorComponent={Divider}
            ListHeaderComponent={
              needle || list.length === 0 ? undefined : (
                <Text variant="title" accessibilityRole="header">
                  Folk du følger og følgere
                </Text>
              )
            }
            ListEmptyComponent={
              <Text variant="body" tone="muted" className="py-6 text-center">
                {needle
                  ? `Ingen brukere matcher «${q.trim()}».`
                  : "Søk etter navn eller brukernavn."}
              </Text>
            }
            renderItem={({ item: p }) => (
              <ListRow
                variant="sheet"
                leading={
                  <Avatar
                    name={p.name}
                    source={libThumb(p.avatar)}
                    size="sm"
                    decorative
                  />
                }
                title={p.name}
                subtitle={`${p.handle} · ${p.area}`}
                selected={picked.includes(p.id)}
                selection="check"
                accessibilityLabel={`${p.name}, ${p.handle}`}
                onPress={() => toggle(p.id)}
              />
            )}
          />
          <View className="border-t border-line bg-background pt-3">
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
        </View>
      )}
    </Sheet>
  );
}
