/**
 * The one search fold (walk 2026-12-12 M1): lower case, accents off, and the
 * Norwegian letters spelled out, ø → o, æ → ae, å → a, so a query typed on a
 * keyboard without them («Lillestrom», «lop», «grunerlokka») still matches.
 * Map search, Område, Interesser, Språk and Nasjonalitet all use it.
 */
export function foldNb(s: string): string {
  return s
    .toLocaleLowerCase("nb")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .normalize("NFC")
    .replace(/ø/g, "o")
    .replace(/æ/g, "ae")
    .replace(/å/g, "a")
    .replace(ACCENTED, (c) => PLAIN[c] ?? c);
}

// The accented letters spelled out by hand as well: on the device's engine
// normalize() can leave «ü» whole, so «Grunerløkka» missed «Grünerløkka»
// (onboarding walk 2026-12-21) while the tests, on Node, passed.
const PLAIN: Record<string, string> = {};
for (const [plain, letters] of [
  ["a", "àáâãäāă"],
  ["c", "çćč"],
  ["e", "èéêëēė"],
  ["i", "ìíîïī"],
  ["n", "ñń"],
  ["o", "òóôõöō"],
  ["s", "śš"],
  ["u", "ùúûüū"],
  ["y", "ýÿ"],
  ["z", "źżž"],
] as const) {
  for (const c of letters) PLAIN[c] = plain;
}
const ACCENTED = new RegExp(`[${Object.keys(PLAIN).join("")}]`, "g");
