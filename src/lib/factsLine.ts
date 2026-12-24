// A line of facts joined by " · " ("Kafé · Grünerløkka · ★ 4,5") that wraps
// only after a separator: no space inside a fact breaks ("100 m", "Ons 09:00",
// "★ 4,7") and no line starts with a "·". At large text the plain join left
// "★" at a line's end or "· ★ 4,7" at the next line's start (0976).

const NBSP = "\u00A0";
const SEP = " · ";

/** Facts joined for display, breakable only after each separator. */
export function factsLine(facts: readonly string[]): string {
  return facts
    .filter(Boolean)
    .map((f) => f.replace(/ /g, NBSP))
    .join(`${NBSP}· `);
}

/** The same for a line already joined with " · ". */
export function wrapFactsLine(line: string): string {
  return factsLine(line.split(SEP));
}
