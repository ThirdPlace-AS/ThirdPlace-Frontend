// The heading cap of the user's location marker (user's reference shot,
// matched 2026-12-26): a short chevron just outside the ring, filled with the
// dot's colour inside a white outline, with a hair of map between it and the
// ring. Drawn in the puck's square box pointing up; the map or a transform
// turns it to the heading.
import Svg, { Path } from "react-native-svg";

import { PUCK_OUTER, USER_PUCK } from "./userPuck";

const C = USER_PUCK.wedgeBox / 2;
/** The white outline, two thirds of the ring's width. */
const CAP_STROKE = 2;
/** Map showing between the ring and the cap's outline. */
const GAP = 0.8;

function at(deg: number, r: number) {
  const a = (deg * Math.PI) / 180;
  const r2 = (n: number) => Math.round(n * 100) / 100;
  return `${r2(C + r * Math.sin(a))} ${r2(C - r * Math.cos(a))}`;
}

// Radii of the path itself; the outline straddles them by half its width.
const INNER = PUCK_OUTER + GAP + CAP_STROKE / 2;
const SHOULDER = INNER + 3.2;
const TIP = INNER + 4.4;
const D = [
  `M ${at(-34, INNER)}`,
  `L ${at(-20, SHOULDER)}`,
  `L ${at(0, TIP)}`,
  `L ${at(20, SHOULDER)}`,
  `L ${at(34, INNER)}`,
  `A ${INNER} ${INNER} 0 0 0 ${at(-34, INNER)}`,
  "Z",
].join(" ");

export function PuckWedge() {
  const s = USER_PUCK.wedgeBox;
  return (
    <Svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
      <Path
        d={D}
        fill={USER_PUCK.dot}
        stroke={USER_PUCK.ring}
        strokeWidth={CAP_STROKE}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
