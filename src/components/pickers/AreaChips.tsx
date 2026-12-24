// The area chips of the location sheet, Legg til and business onboarding
// (Phase 19 S4): every area across Oslo and Akershus, grouped by region
// ("Oslo", "Asker og Bærum", "Follo", "Romerike", "Hadeland"), one choice.
// `query` narrows them to the areas whose name contains it (business
// onboarding's search, onboarding review 2026-11-29, 0638); the chosen area
// stays in view. Accents fold as in map search, so «Gruner» finds
// Grünerløkka (phone walk 2026-11-30, 0645). It also matches the
// municipality, so «Bærum» finds Sandvika and Fornebu (phone check
// 2026-12-16); areas whose own name matches come first.
import { View } from "react-native";

import { ChipGroup, Text } from "@/components/ui";
import { foldText } from "@/components/map/services/mapSearch";
import { areasByRegion, type MockArea } from "@/fixtures";

const fold = (s: string) => foldText(s.trim());

export function AreaChips({
  value,
  onChange,
  query = "",
  hitsLabel,
}: {
  /** The chosen area's name, or null. */
  value: string | null;
  onChange: (area: MockArea) => void;
  query?: string;
  /** With a query, show every match in one group under this heading instead
   *  of by region (onboarding's «Treff», as the prototype). */
  hitsLabel?: string;
}) {
  const q = fold(query);
  const byRegion = areasByRegion()
    .map(({ region, areas }) => ({
      region,
      areas: q
        ? [
            ...areas.filter(
              (a) => fold(a.name).includes(q) || a.name === value,
            ),
            ...areas.filter(
              (a) =>
                !fold(a.name).includes(q) &&
                a.name !== value &&
                fold(a.municipality).includes(q),
            ),
          ]
        : areas,
    }))
    .filter((g) => g.areas.length > 0);
  const groups =
    q && hitsLabel && byRegion.length > 0
      ? [{ region: hitsLabel, areas: byRegion.flatMap((g) => g.areas) }]
      : byRegion;
  if (groups.length === 0)
    return (
      <Text variant="body" tone="muted" className="py-6 text-center">
        Fant ingen områder for «{query.trim()}».
      </Text>
    );
  return (
    <View className="gap-4">
      {groups.map(({ region, areas }) => (
        <View key={region} className="gap-2">
          {/* Sentence-case headings (sheets review 2026-12-24). */}
          <Text variant="title" accessibilityRole="header">
            {region}
          </Text>
          <ChipGroup
            label={region}
            options={areas.map((a) => a.name)}
            value={value}
            onChange={(name) => {
              const a = areas.find((x) => x.name === name);
              if (a) onChange(a);
            }}
          />
        </View>
      ))}
    </View>
  );
}
