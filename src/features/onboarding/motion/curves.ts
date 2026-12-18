// The onboarding's step-change curves as worklets: a CSS cubic-bezier solved
// with a few Newton steps (the prototype's bez()), so one linear progress value
// can carry keyframes at fixed times, each eased on its own.

export type Curve = readonly [number, number, number, number];

/** cubic-bezier(.05,.7,.1,1): things arriving (motion.ts's easing.enter). */
export const DEC: Curve = [0.05, 0.7, 0.1, 1];
/** cubic-bezier(.45,0,.25,1): the walk along the street. */
export const INOUT: Curve = [0.45, 0, 0.25, 1];

export function bez(c: Curve, t: number): number {
  "worklet";
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const [x1, y1, x2, y2] = c;
  let u = t;
  for (let i = 0; i < 8; i++) {
    const x =
      3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u - t;
    const dx =
      3 * (1 - u) * (1 - u) * x1 +
      6 * (1 - u) * u * (x2 - x1) +
      3 * u * u * (1 - x2);
    if (Math.abs(x) < 1e-5 || !dx) break;
    u -= x / dx;
  }
  return 3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u;
}

/** A value held until `at`, then eased to 1 over the rest of the time. */
export function after(c: Curve, t: number, at: number): number {
  "worklet";
  return t <= at ? 0 : bez(c, (t - at) / (1 - at));
}

/** Piecewise-linear keyframes in time: [t0, v0], [t1, v1], … */
export function keys(
  t: number,
  ks: readonly (readonly [number, number])[],
): number {
  "worklet";
  if (t <= ks[0]![0]) return ks[0]![1];
  for (let i = 1; i < ks.length; i++) {
    const [ta, va] = ks[i - 1]!;
    const [tb, vb] = ks[i]!;
    if (t <= tb)
      return tb === ta ? vb : va + ((vb - va) * (t - ta)) / (tb - ta);
  }
  return ks[ks.length - 1]![1];
}
