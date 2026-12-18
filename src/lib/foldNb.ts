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
    .replace(/å/g, "a");
}
