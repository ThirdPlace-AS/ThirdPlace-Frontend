// The heading cap of the user's location marker: a small white shard that
// hugs the ring's top edge and comes to a point, drawn in the puck's square
// box (pointing up; the map or a transform turns it to the heading). Its
// foot sits under the white ring, so the two read as one piece.
import Svg, { Path } from "react-native-svg";

import { PUCK_OUTER, USER_PUCK } from "./userPuck";

const C = USER_PUCK.wedgeBox / 2;

function at(deg: number, r: number) {
  const a = (deg * Math.PI) / 180;
  const r2 = (n: number) => Math.round(n * 100) / 100;
  return `${r2(C + r * Math.sin(a))} ${r2(C - r * Math.cos(a))}`;
}

const FOOT = PUCK_OUTER - 1.5;
const D = [
  `M ${at(-40, FOOT)}`,
  `Q ${at(-18, PUCK_OUTER + 5)} ${at(0, PUCK_OUTER + 7.5)}`,
  `Q ${at(18, PUCK_OUTER + 5)} ${at(40, FOOT)}`,
  `A ${FOOT} ${FOOT} 0 0 0 ${at(-40, FOOT)}`,
  "Z",
].join(" ");

export function PuckWedge() {
  const s = USER_PUCK.wedgeBox;
  return (
    <Svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
      <Path
        d={D}
        fill={USER_PUCK.ring}
        stroke={USER_PUCK.edge}
        strokeOpacity={0.18}
        strokeWidth={0.75}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
