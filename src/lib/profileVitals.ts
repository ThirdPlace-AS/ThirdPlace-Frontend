import type { IconName } from "@/components/ui";

import { COUNTRY_CODES } from "./countryCodes.generated";

// The short facts under a name on every person page (user 2026-12-18:
// "display the interest, gender, nationality … in a more interesting way"):
// gender with its sign, each nationality with its flag, and for someone
// else the part of town, as pills in one row (Hinge's and Bumble's
// "vitals"). «Vil ikke si» and unanswered questions show nothing.

export type Vital = {
  key: string;
  /** An icon, or a flag (an emoji) in its place. */
  icon?: IconName;
  flag?: string;
  label: string;
  /** What a screen reader says: the question with the answer. */
  spoken: string;
};

const GENDER_ICON: Record<string, IconName> = {
  Kvinne: "female",
  Mann: "male",
  "Ikke-binær": "male-female",
};

/** The flag emoji for a country as Nasjonalitet names it, or null. */
export function flagOf(country: string): string | null {
  const code = COUNTRY_CODES[country];
  // Kosovo's XK has no flag in most emoji fonts.
  if (!code || code === "XK") return null;
  const A = 0x1f1e6;
  return String.fromCodePoint(
    A + code.charCodeAt(0) - 65,
    A + code.charCodeAt(1) - 65,
  );
}

export function profileVitals(p: {
  gender?: string | null;
  nationalities?: readonly string[];
  area?: string;
}): Vital[] {
  const out: Vital[] = [];
  const icon = p.gender ? GENDER_ICON[p.gender] : undefined;
  if (p.gender && icon)
    out.push({
      key: "gender",
      icon,
      label: p.gender,
      spoken: `Kjønn: ${p.gender}`,
    });
  for (const n of p.nationalities ?? []) {
    const flag = flagOf(n);
    out.push({
      key: `nat-${n}`,
      ...(flag ? { flag } : { icon: "flag-outline" as IconName }),
      label: n,
      spoken: `Nasjonalitet: ${n}`,
    });
  }
  if (p.area)
    out.push({
      key: "area",
      icon: "location-outline",
      label: p.area,
      spoken: `Område: ${p.area}`,
    });
  return out;
}
