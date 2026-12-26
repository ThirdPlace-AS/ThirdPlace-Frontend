// The shape of a web address typed into a form (walk 2026-12-26: business
// onboarding's Nettside took «osloka»). A name with a dot and a top-level
// part of two or more letters, with or without http(s):// and www., then
// any path. Nothing is fetched or looked up: shape only.

const WEB_SHAPE =
  /^(https?:\/\/)?([a-z0-9æøå](?:[a-z0-9æøå-]*[a-z0-9æøå])?\.)+[a-z]{2,}(?::\d+)?([/?#]\S*)?$/i;

export const WEB_BAD = "Skriv en gyldig nettadresse, som bedrift.no."; // [F]

export const isWebAddress = (v: string) => WEB_SHAPE.test(v.trim());

/** "" for an empty (optional) field or a web address, else the error. */
export function webAddressError(v: string): string {
  return !v.trim() || isWebAddress(v) ? "" : WEB_BAD;
}
