/**
 * The one search fold (walk 2026-12-12 M1): lower case, accents off, and the
 * Norwegian letters spelled out, ø → o, æ → ae, å → a, so a query typed on a
 * keyboard without them («Lillestrom», «lop», «grunerlokka») still matches.
 * Map search, Område, Interesser, Språk and Nasjonalitet all use it.
 */
export function foldNb(s: string): string {
  // Fast path (map walk 2026-12-23): on Hermes for Android the locale-aware
  // lower case and normalize() call out to the platform, and the map search
  // folds every word of every place, so Søk spent about 3 s on them. A
  // text that is plain ASCII once lower-cased and once the Norwegian and
  // accented letters are spelled out folds to exactly that; anything else
  // still takes the full fold below.
  const lower = s.toLowerCase();
  if (!NOT_PLAIN.test(lower)) return lower;
  const quick = lower.replace(QUICK_LETTERS, (c) => QUICK[c] ?? c);
  if (!NOT_PLAIN.test(quick)) return quick;
  return fullFold(s);
}

function fullFold(s: string): string {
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

// The fast path's letters: the hand-spelled accents and ø, æ, å.
const QUICK: Record<string, string> = { ...PLAIN, ø: "o", æ: "ae", å: "a" };
const QUICK_LETTERS = new RegExp(`[${Object.keys(QUICK).join("")}]`, "g");
// Anything but printable ASCII (a line break or a dash takes the full fold).
const NOT_PLAIN = /[^ -~]/;
