// Every onboarding page, by step id: the page groups put together.
import { FIND_STEPS } from "./findSteps";
import { PROFILE_STEPS } from "./profileSteps";
import { REVEAL_STEPS } from "./revealSteps";
import { RHYTHM_STEPS } from "./rhythmSteps";
import { START_STEPS } from "./startSteps";
import type { StepDefs } from "./types";

export const STEP_DEFS: StepDefs = {
  ...START_STEPS,
  ...FIND_STEPS,
  ...RHYTHM_STEPS,
  ...PROFILE_STEPS,
  ...REVEAL_STEPS,
};
