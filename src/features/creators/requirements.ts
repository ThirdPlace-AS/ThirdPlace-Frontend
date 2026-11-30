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
      next: { label: "Legg til en opplevelse", href: "/add" as Href },
    },
    { label: "Gjennomsnittlig vurdering 4,0+" },
    {
      label: "Verifisert identitet",
      next: { label: "Start verifisering", href: "/age-verification" as Href },
    },
  ];
}
