import type { Href } from "expo-router";

import { profile } from "@/fixtures";

// The Skaper requirements from the design (PDF p14). Master spec §10: the real
// creator criteria are not defined, so these are the design's illustrative
// copy and nothing is evaluated (BLOCKED_CONTRACT_GAP). Shared by Bli Skaper
// and onboarding's locked Skaper card (onboarding review 2026-11-29, 0640).
export type CreatorRequirement = {
  label: string;
  next?: { label: string; href: Href };
};

export function creatorRequirements(): CreatorRequirement[] {
  const { required } = profile.creatorPath;
  return [
    {
      label: `Arranger ${required} opplevelser`,
      // The experience flow itself, not the menu (controls review
      // 2026-12-24, item 65); the stamp tells repeat taps apart.
      next: {
        label: "Legg til en opplevelse",
        href: {
          pathname: "/add",
          params: { kind: "experience", at: String(Date.now()) },
        } as Href,
      },
    },
    { label: "Gjennomsnittlig vurdering 4,0+" },
    {
      label: "Verifisert identitet",
      next: { label: "Start verifisering", href: "/age-verification" as Href },
    },
  ];
}
