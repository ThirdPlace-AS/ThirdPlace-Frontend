// One picker for every place that chooses interests (Phase 19 S5, founder
// 2026-11-08): onboarding's "Hva liker du?", Rediger profil and the Gruppe
// wizard. The design's 22 come first, then the other 62 under the eight
// category headings; a search matches a name or an older one ("Bøker" finds
// Litteratur). Values are interest labels, as the stores keep them.
import { type ReactNode, useMemo, useState } from "react";
import { ScrollView, View } from "react-native";

import { MARKER_LABEL } from "@/components/map/services/markerCategory";
import { ChipGroup, Text } from "@/components/ui";
import {
  DESIGN_INTEREST_IDS,
  INTEREST_CATEGORIES,
  INTERESTS,
  interestById,
  interestWords,
  interestsInCategory,
  type Interest,
} from "@/fixtures/catalog/interests";

import { foldNb } from "@/lib/foldNb";

import { SearchField } from "./Pickers";

export type InterestSection = { title: string; items: Interest[] };

/** The picker's sections: "Forslag" (the design's 22) and the categories
 *  with the rest, or, while searching, the matches under "Treff". */
export function interestSections(query: string): InterestSection[] {
  // Folded, so «lop» finds «Løping» (review 2026-12-19, Legg til #9).
  const q = foldNb(query.trim());
  if (q) {
    const hits = (INTERESTS as readonly Interest[]).filter((i) =>
      interestWords(i.id).some((w) => foldNb(w).includes(q)),
    );
    return hits.length > 0 ? [{ title: "Treff", items: hits }] : [];
  }
  const design = DESIGN_INTEREST_IDS.flatMap((id) => {
    const i = interestById(id);
    return i ? [i] : [];
  });
  const first = new Set<string>(DESIGN_INTEREST_IDS);
  const rest = INTEREST_CATEGORIES.map((cat) => ({
    title: MARKER_LABEL[cat],
    items: interestsInCategory(cat).filter((i) => !first.has(i.id)),
  })).filter((s) => s.items.length > 0);
  return [{ title: "Forslag", items: design }, ...rest];
}

export function InterestPicker({
  value,
  onToggle,
  autoFocus = false,
  fill = false,
  footer,
  maxLength,
}: {
  /** The chosen interests' labels. */
  value: readonly string[];
  onToggle: (label: string) => void;
  autoFocus?: boolean;
  /** In a tall sheet: the search stays put and the sections scroll under
   *  it (controls review 2026-12-24, item 90). */
  fill?: boolean;
  /** After the list, given the search: Kategori’s «Bruk «…»» row, so the
   *  search is the one field before the choices (sheets review 2026-12-24). */
  footer?: (query: string) => ReactNode;
  /** Caps the search, when what is typed can become a name. */
  maxLength?: number;
}) {
  const [query, setQuery] = useState("");
  const sections = useMemo(() => interestSections(query), [query]);
  const search = (
    <SearchField
      value={query}
      onChange={setQuery}
      placeholder="Søk etter en interesse"
      autoFocus={autoFocus}
      maxLength={maxLength}
    />
  );
  // Sentence-case headings, as every sheet’s sections (sheets review
  // 2026-12-24: they were grey micro caps).
  const body = (
    <>
      {sections.length === 0 ? (
        <Text variant="body" tone="muted" className="py-6 text-center">
          {`Ingen interesser passer «${query.trim()}».`}
        </Text>
      ) : (
        sections.map((s) => (
          <View key={s.title} className="gap-2">
            <Text variant="title" accessibilityRole="header">
              {s.title}
            </Text>
            <ChipGroup
              multiple
              label={s.title}
              options={s.items.map((i) => i.label)}
              value={value}
              onChange={onToggle}
            />
          </View>
        ))
      )}
      {footer ? footer(query) : null}
    </>
  );
  if (fill)
    return (
      <View className="flex-1 gap-3">
        {search}
        <ScrollView
          className="flex-1"
          contentContainerClassName="gap-4 pb-4"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {body}
        </ScrollView>
      </View>
    );
  return (
    <View className="gap-4">
      {search}
      {body}
    </View>
  );
}
