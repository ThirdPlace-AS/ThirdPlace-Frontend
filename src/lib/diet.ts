// Mat: the 24 diet answers (onboarding v69 round 18, user 2026-12-05: «We
// need to have all the food preferences») in three groups, shared by the
// onboarding's question and Filtre's Mat section (F28, user 2026-12-07:
// Filtre gets the same options). Kosthold and Tro og tradisjon [F]; the
// allergens are the fourteen the food rules name, plus Laktose [F]. Each is
// an answer about the person, never a promise about a place (master spec:
// dietary labels and allergens are provenance-aware claims, not guarantees).
// Icons are the prototype's (`mci:` MaterialCommunityIcons, `fa6:`).
import type { MenuLabel } from "@/fixtures/menus";

export type DietOption = { label: string; icon: string };

export const DIET_GROUPS: readonly {
  title: string;
  items: readonly DietOption[];
}[] = [
  {
    title: "Kosthold",
    items: [
      { label: "Vegetar", icon: "ion:leaf-outline" },
      { label: "Vegansk", icon: "mci:sprout-outline" },
      { label: "Pescetarianer", icon: "mci:fish" },
      { label: "Lavkarbo", icon: "mci:bread-slice-outline" },
      { label: "Sukkerfri", icon: "mci:spoon-sugar" },
    ],
  },
  {
    title: "Tro og tradisjon",
    items: [
      { label: "Halal", icon: "mci:food-halal" },
      { label: "Kosher", icon: "mci:food-kosher" },
      { label: "Uten svinekjøtt", icon: "mci:pig-variant-outline" },
      { label: "Uten storfekjøtt", icon: "mci:cow-off" },
    ],
  },
  {
    title: "Allergier og intoleranser",
    items: [
      { label: "Gluten", icon: "mci:barley-off" },
      { label: "Laktose", icon: "mci:cup-off-outline" },
      { label: "Melk", icon: "mci:cheese-off" },
      { label: "Egg", icon: "mci:egg-off-outline" },
      { label: "Fisk", icon: "mci:fish-off" },
      { label: "Skalldyr", icon: "fa6:shrimp" },
      { label: "Bløtdyr", icon: "mci:snail" },
      { label: "Peanøtter", icon: "mci:peanut-off-outline" },
      { label: "Nøtter", icon: "mci:seed-off-outline" },
      { label: "Soya", icon: "mci:soy-sauce-off" },
      { label: "Sesam", icon: "mci:seed-outline" },
      { label: "Selleri", icon: "mci:leaf-off" },
      { label: "Sennep", icon: "mci:bottle-tonic-outline" },
      { label: "Sulfitt", icon: "mci:glass-wine" },
      { label: "Lupin", icon: "mci:flower-outline" },
    ],
  },
];

export const DIET_OPTIONS: readonly string[] = DIET_GROUPS.flatMap((g) =>
  g.items.map((i) => i.label),
);

/** Mat's exclusive first answer: stored «Ingen», shown «Jeg spiser alt». [F] */
export const DIET_NONE = "Ingen";
export const DIET_NONE_LABEL = "Jeg spiser alt";

/** Diet answers a venue's own menu label speaks for (MENU_LABELS). Nuts are
 *  never read as nut-free; the other answers have no fact on any place yet,
 *  so they narrow nothing. */
export const DIET_MENU_LABEL: Readonly<Record<string, MenuLabel>> = {
  Vegansk: "Vegansk",
  Vegetar: "Vegetar",
  Gluten: "Glutenfri",
  Laktose: "Laktosefri",
};

/** The menu labels a set of diet answers asks for. */
export function dietMenuLabels(diet: readonly string[]): MenuLabel[] {
  return [
    ...new Set(
      diet.map((d) => DIET_MENU_LABEL[d]).filter((l) => l !== undefined),
    ),
  ];
}
