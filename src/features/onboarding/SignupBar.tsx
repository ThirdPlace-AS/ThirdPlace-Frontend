// The onboarding's one progress bar, shared with the two pages after it
// («Lag kontoen din» and «Sjekk innboksen», spec §2.23–2.24 round 23): the
// last segment «Til slutt» runs 22 → account → code, full on the code page.
import { ProgressBar } from "@/components/ui";

import { useOnbDraft } from "./draft";
import { barFill } from "./flow";
import { useRevealHas } from "./steps/revealSteps";

// The bar itself is shared: @/components/ui ProgressBar.
export { ProgressBar };

/** The bar as it stands on the account page or the code page. */
export function SignupBar({ at }: { at: "reg" | "code" }) {
  const skippedAll = useOnbDraft((s) => s.skippedAll);
  const revealHas = useRevealHas();
  return <ProgressBar fill={barFill(at, { skippedAll, revealHas })} />;
}
