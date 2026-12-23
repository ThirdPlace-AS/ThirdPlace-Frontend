import { Image } from "expo-image";
import { useState } from "react";
import { View } from "react-native";

import {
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

export function PlacePicker({
  onPick,
  onClose,
}: {
  onPick: (p: MockPlace) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const origin = useOrigin();
  // Nearest first (Phase 19: places across Akershus).
  const list = places
    .filter((p) =>
      foldNb(`${p.name} ${p.category} ${p.address}`).includes(foldNb(q.trim())),
    )
    .sort(
      (a, b) =>
        distanceFromOrigin(a.coord, origin) -
        distanceFromOrigin(b.coord, origin),
    );
  return (
    <Sheet visible onClose={onClose} title="Velg sted">
      {(close) => (
        <View className="gap-2">
          <SearchField
            value={q}
            onChange={setQ}
            placeholder="Søk etter sted …"
          />
          {list.length === 0 ? (
            <Text variant="caption" tone="muted" className="py-6 text-center">
              Ingen steder matcher «{q}».
            </Text>
          ) : null}
          {list.slice(0, 8).map((p) => (
            <UIPressable
              key={p.id}
              accessibilityRole="button"
              onPress={() => {
                onPick(p);
                close();
              }}
              contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-3"
              pressedScale={0.99}
            >
              <Icon name="location-outline" size="md" tone="ink" />
              <View className="flex-1">
                <Text variant="label" weight="semibold">
                  {p.name}
                </Text>
                <Text variant="caption" tone="muted">
                  {p.category} · {distanceLabelFor(p.coord, origin)}
                </Text>
              </View>
            </UIPressable>
          ))}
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
              pressedScale={0.99}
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

export function UserSearch({
  onPick,
  onClose,
  title = "Søk brukere",
}: {
  onPick: (p: MockPerson) => void;
  onClose: () => void;
  title?: string;
}) {
  const [q, setQ] = useState("");
  const list = people.filter((p) =>
    foldNb(`${p.name} ${p.handle}`).includes(foldNb(q.trim())),
  );
  return (
    <Sheet visible onClose={onClose} title={title}>
      {(close) => (
        <View className="gap-2">
          <SearchField
            value={q}
            onChange={setQ}
            placeholder="Navn eller brukernavn …"
          />
          {list.length === 0 ? (
            <Text variant="caption" tone="muted" className="py-6 text-center">
              Ingen brukere matcher «{q}».
            </Text>
          ) : null}
          {list.map((p) => (
            <UIPressable
              key={p.id}
              accessibilityRole="button"
              onPress={() => {
                onPick(p);
                close();
              }}
              contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-3"
              pressedScale={0.99}
            >
              <Image
                source={libThumb(p.avatar)}
                style={{ height: 36, width: 36, borderRadius: 18 }}
              />
              <View className="flex-1">
                <Text variant="label" weight="semibold">
                  {p.name}
                </Text>
                <Text variant="caption" tone="muted">
                  {p.handle} · {p.area}
                </Text>
              </View>
            </UIPressable>
          ))}
        </View>
      )}
    </Sheet>
  );
}
