// The payoffs' run state (prototype v67d TK): the pause's tokens play only on
// the way forward and once a run; back to the pause shows its sentence at
// rest. The shell notes each move's direction here; the pause reads it when
// it mounts.
export const payoffRun = {
  /** Whether the last step change went back. */
  back: false,
  /** Whether the pause's tokens have played in this run. */
  pauseDone: false,
};

/** A new run (the onboarding opened): the pause plays its tokens again. */
export function resetPayoffRun() {
  payoffRun.back = false;
  payoffRun.pauseDone = false;
}
