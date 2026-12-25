// Område's areas: the app's catalogue (src/fixtures/catalog/areas.ts), keyed
// by a slug as the prototype keys them (the name folded to a-z0-9 and dashes),
// so the draft keeps a short string and finds the area again after a restart.
import {
  AREAS,
  COVERAGE_BBOX,
  areaFor,
  type MockArea,
} from "@/fixtures/catalog/areas";
import { askLocationPermission } from "@/lib/permissions";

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

/** «Nær meg»'s answer: the nearest area, or why there is none. */
export type NearMe =
  | { area: MockArea }
  | { none: "denied" | "unavailable" | "no-fix" | "outside" };

/** A fix this recent and accurate is used at once, as the map does. */
const LAST_KNOWN_MAX_AGE_MS = 2 * 60_000;
const LAST_KNOWN_ACCURACY_M = 500;
/** A fresh fix gets this long (the map's Posisjon waits as long). */
const FIX_TIMEOUT_MS = 10_000;

function within<T>(p: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    p,
    new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

/** The area nearest the phone, asked for once (walk 4, user 2026-12-25:
 *  Område's «Nær meg»). The phone is asked through the same lazy, guarded
 *  path as the map's Posisjon and onboarding's permissions page; with no
 *  native module, a no or no fix in time, it answers why and keeps nothing.
 *  A fix outside Oslo and Akershus has no area of the step's own. */
export async function nearestAreaToPhone(): Promise<NearMe> {
  const perm = await askLocationPermission();
  if (perm !== "granted") return { none: perm };
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Location = require("expo-location") as typeof import("expo-location");
    const last = await Location.getLastKnownPositionAsync({
      maxAge: LAST_KNOWN_MAX_AGE_MS,
      requiredAccuracy: LAST_KNOWN_ACCURACY_M,
    }).catch(() => null);
    const fix =
      last ??
      (await within(
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        }),
        FIX_TIMEOUT_MS,
      ).catch(() => null));
    if (!fix) return { none: "no-fix" };
    const coord: [number, number] = [fix.coords.longitude, fix.coords.latitude];
    const b = COVERAGE_BBOX;
    if (
      coord[0] < b.west ||
      coord[0] > b.east ||
      coord[1] < b.south ||
      coord[1] > b.north
    )
      return { none: "outside" };
    return { area: areaFor(coord) };
  } catch {
    return { none: "unavailable" };
  }
}
