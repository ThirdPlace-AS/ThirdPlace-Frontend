// React Native Reusables' Card (https://reactnativereusables.com/docs/components/card),
// adapted to our tokens: the `md` radius of every card, the `line` border and
// the `surface` fill, no shadow (the raised look is `useElevation`), padding
// by role instead of RNR's py-6 gap-6 (DESIGN_SYSTEM.md §4 "Card").

/** The card shell: radius, border and fill. */
export const cardClass = "rounded-md border border-line bg-surface";

export type CardPadding = "none" | "compact" | "default";

/** Inner padding per role: default 16, compact 12 (dense rows), none for a
 *  card whose rows bring their own (a list in a card, a photo on top). */
export const cardPadding: Record<CardPadding, string> = {
  none: "",
  compact: "p-3",
  default: "p-4",
};
