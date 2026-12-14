// The splash's hand-over to Welcome fades instead of cutting (0648). The
// splash (app/index.tsx) marks the hand-over just before it replaces itself,
// the root stack gives the (auth) screen a fade while it is marked, and
// Welcome clears the mark once it is up, so the other ways into (auth)
// (Logg inn from a guest prompt, logging out) keep their own animation.
let handingOff = false;

export function startSplashHandoff() {
  handingOff = true;
}

export function endSplashHandoff() {
  handingOff = false;
}

export function isSplashHandoff() {
  return handingOff;
}
