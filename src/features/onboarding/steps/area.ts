// Område's areas: the app's catalogue (src/fixtures/catalog/areas.ts), keyed
// by a slug as the prototype keys them (the name folded to a-z0-9 and dashes),
// so the draft keeps a short string and finds the area again after a restart.
import { AREAS, type MockArea } from "@/fixtures/catalog/areas";

const fold = (s: string) =>
  s
    .toLocaleLowerCase("nb")
    .replace(/æ/g, "ae")
    .replace(/ø/g, "o")
    .replace(/å/g, "a")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

export const areaSlug = (a: Pick<MockArea, "name">) =>
  fold(a.name)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const BY_SLUG = new Map(AREAS.map((a) => [areaSlug(a), a]));

export function areaBySlug(slug: string | null): MockArea | null {
  return slug ? (BY_SLUG.get(slug) ?? null) : null;
}

/** The draft's area as the reveal pages take it. */
export function onbArea(
  slug: string | null,
): { name: string; coord: [number, number] } | null {
  const a = areaBySlug(slug);
  return a ? { name: a.name, coord: a.coord } : null;
}
