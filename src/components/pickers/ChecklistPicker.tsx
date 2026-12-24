import { useMemo, useState, type ReactNode } from "react";
import { FlatList, View } from "react-native";

import {
  CheckboxMark,
  Icon,
  Pressable,
  SearchBar,
  Text,
} from "@/components/ui";
import { SEARCH_MAX } from "@/features/onboarding/data/limits";
import { foldNb } from "@/lib/foldNb";

// A long list of answers where several can be picked, with a search on top
// (user 2026-12-18, 0870: Rediger profil's controls «must use the right
// tools for each job»): Språk and Nasjonalitet were typed with commas, now
// each is a field that opens this list in a sheet, as the onboarding asks
// them. What is picked sits first; the search folds æøå and accents.

export function ChecklistPicker({
  label,
  options,
  value,
  onToggle,
  placeholder,
  leading,
}: {
  /** What the list is, for a screen reader («Språk»). */
  label: string;
  options: readonly string[];
  value: readonly string[];
  onToggle: (option: string) => void;
  placeholder: string;
  /** Something before each option, such as a flag. */
  leading?: (option: string) => ReactNode;
}) {
  const [q, setQ] = useState("");
  // Picked first in the order they were picked, frozen while the sheet is
  // open so a row does not jump away under the finger.
  const [first] = useState(() => value.filter((v) => options.includes(v)));
  const rows = useMemo(() => {
    const f = foldNb(q.trim());
    const rest = options.filter((o) => !first.includes(o));
    const all = [...first, ...rest];
    return f ? all.filter((o) => foldNb(o).includes(f)) : all;
  }, [q, options, first]);

  return (
    <View className="flex-1 gap-3">
      <SearchBar
        size="sm"
        value={q}
        onChangeText={setQ}
        placeholder={placeholder}
        accessibilityLabel={placeholder}
        maxLength={SEARCH_MAX}
      />
      <FlatList
        data={rows}
        keyExtractor={(o) => o}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        accessibilityLabel={label}
        initialNumToRender={20}
        ListEmptyComponent={
          <Text variant="label" weight="medium" tone="muted" className="py-4">
            Fant ingen treff for «{q.trim()}».
          </Text>
        }
        renderItem={({ item }) => {
          const checked = value.includes(item);
          return (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              accessibilityLabel={item}
              onPress={() => onToggle(item)}
              feedback="none"
              contentClassName="min-h-target flex-row items-center gap-3 border-b border-line py-2"
            >
              {leading ? leading(item) : null}
              <Text
                variant="body"
                weight={checked ? "semibold" : "regular"}
                className="flex-1"
              >
                {item}
              </Text>
              <CheckboxMark checked={checked} />
            </Pressable>
          );
        }}
      />
    </View>
  );
}

/** A form field that opens a picker: looks like Rediger profil's text
 *  fields, shows what is picked, and says it opens a list. */
export function PickerField({
  label,
  value,
  placeholder,
  onPress,
}: {
  label: string;
  /** What is picked, already written out; empty shows the placeholder. */
  value: ReactNode;
  placeholder: string;
  onPress: () => void;
}) {
  const empty = value === "" || value === null || value === undefined;
  return (
    <View className="w-full gap-2">
      <Text variant="label" weight="medium" importantForAccessibility="no">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${
          typeof value === "string" && value ? value : placeholder
        }`}
        accessibilityHint="Åpner en liste"
        onPress={onPress}
        press="card"
        // Rediger profil's text field look (Input: 56 px, edge border).
        contentClassName="min-h-14 flex-row items-center gap-2 rounded-sm border border-edge bg-surface px-4 py-3"
      >
        <View className="flex-1">
          {empty ? (
            <Text variant="body" tone="muted">
              {placeholder}
            </Text>
          ) : typeof value === "string" ? (
            <Text variant="body">{value}</Text>
          ) : (
            value
          )}
        </View>
        <Icon name="chevron-down" size="sm" tone="muted" />
      </Pressable>
    </View>
  );
}
