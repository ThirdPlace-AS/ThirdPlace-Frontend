import { useMemo, useState, type ReactNode } from "react";
import { FlatList, View } from "react-native";

import {
  Divider,
  Icon,
  ListRow,
  Pressable,
  SearchBar,
  Field,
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
        contentContainerClassName="pb-4"
        ItemSeparatorComponent={Divider}
        ListEmptyComponent={
          <Text variant="body" tone="muted" className="py-6 text-center">
            Fant ingen treff for «{q.trim()}».
          </Text>
        }
        // The sheet’s check rows: one weight for every name, not only the
        // picked (sheets review 2026-12-24).
        renderItem={({ item }) => (
          <ListRow
            variant="sheet"
            leading={leading ? leading(item) : undefined}
            title={item}
            selected={value.includes(item)}
            selection="check"
            accessibilityLabel={item}
            onPress={() => onToggle(item)}
          />
        )}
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
    // Field's label, hidden from a screen reader: the field says it first.
    <Field label={label} labelHidden className="w-full">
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
    </Field>
  );
}
