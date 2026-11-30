// Illustrations (docs/design/DESIGN_SYSTEM.md §6) — small hand-drawn scenes
// for empty, error and system states. One hand for all of them:
//   · 160 × 120 canvas, ground line at y 104
//   · ink outlines 2.5 px, round caps and joins
//   · flat fills only (surface, surfaceMuted, line) — no gradients
//   · ONE ember accent per scene; success green only for nature
//   · everyday Oslo objects (trikk, café cup, bench paint) instead of
//     generic blobs or faceless people
// Colours come from the theme, so every scene works in light and dark.
// Decorative: the state's title and text carry the meaning.
import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";

import { useThemeColors } from "@/theme";

export type IllustrationName =
  | "offline"
  | "error"
  | "maintenance"
  | "update"
  | "emptySaved"
  | "emptyDeck"
  | "emptyPlans"
  | "guestKey"
  | "guestBell"
  | "guestChat"
  | "guestInvite"
  | "guestShop"
  | "guestWallet"
  | "guestCreate"
  | "guestProfile";

type Palette = {
  ink: string;
  surface: string;
  muted: string;
  fill: string;
  line: string;
  ember: string;
};

const W = 2.5;
const stroke = (color: string, width = W) =>
  ({
    stroke: color,
    strokeWidth: width,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  }) as const;

function Ground({ p }: { p: Palette }) {
  return <Path d="M22 104h104m10 0h6" {...stroke(p.line, 2)} />;
}

/** Offline — a trikk with its pantograph down, under a broken wire. */
function Offline({ p }: { p: Palette }) {
  return (
    <>
      <Path d="M12 22h54m20 0h62" {...stroke(p.muted, 2)} />
      <Path d="M76 52 88 40l-10-6" {...stroke(p.ink)} fill="none" />
      <Rect x={34} y={52} width={92} height={44} rx={10} fill={p.surface} />
      <Rect x={34} y={80} width={92} height={7} fill={p.ember} />
      <Rect
        x={34}
        y={52}
        width={92}
        height={44}
        rx={10}
        fill="none"
        {...stroke(p.ink)}
      />
      {[44, 70, 96].map((x) => (
        <Rect
          key={x}
          x={x}
          y={60}
          width={20}
          height={14}
          rx={3}
          fill={p.fill}
          {...stroke(p.ink, 2)}
        />
      ))}
      <Circle cx={54} cy={99} r={5} fill={p.ink} />
      <Circle cx={106} cy={99} r={5} fill={p.ink} />
      <Ground p={p} />
    </>
  );
}

/** Error — a coffee cup tipped over on its saucer. */
function ErrorScene({ p }: { p: Palette }) {
  return (
    <>
      <Path d="M92 97c10 1 18 4 32 4 8 0 8 4 0 4H88z" fill={p.line} />
      <Circle cx={132} cy={97} r={2} fill={p.line} />
      <Ellipse
        cx={62}
        cy={100}
        rx={38}
        ry={4}
        fill={p.fill}
        {...stroke(p.ink, 2)}
      />
      <Path d="M54 71c0-13 19-14 18-3" fill="none" {...stroke(p.ink)} />
      <Path d="M40 72v22l48 6V64z" fill={p.surface} {...stroke(p.ink)} />
      <Path d="M77 66v31" {...stroke(p.ember, 3)} />
      <Ellipse
        cx={88}
        cy={82}
        rx={6}
        ry={18}
        fill={p.fill}
        {...stroke(p.ink)}
      />
      <Ground p={p} />
    </>
  );
}

/** Maintenance ("Vi pusser opp") — a paint bucket and a roller mid-stroke. */
function Maintenance({ p }: { p: Palette }) {
  return (
    <>
      <Rect
        x={96}
        y={18}
        width={42}
        height={34}
        rx={3}
        fill={p.ember}
        opacity={0.2}
      />
      <Path d="M50 74h30l-4 28H54z" fill={p.surface} {...stroke(p.ink)} />
      <Ellipse
        cx={65}
        cy={74}
        rx={15}
        ry={4}
        fill={p.ember}
        {...stroke(p.ink, 2)}
      />
      <Path d="M50 74c0-14 30-14 30 0" fill="none" {...stroke(p.ink, 2)} />
      <Rect
        x={98}
        y={44}
        width={38}
        height={13}
        rx={6.5}
        fill={p.ember}
        {...stroke(p.ink)}
      />
      <Path d="M117 57v7h-15v20" fill="none" {...stroke(p.ink)} />
      <Rect x={97} y={84} width={10} height={18} rx={4} fill={p.ink} />
      <Ground p={p} />
    </>
  );
}

/** Update — a phone with a fresh arrow. */
function Update({ p }: { p: Palette }) {
  return (
    <>
      <Rect
        x={58}
        y={20}
        width={44}
        height={82}
        rx={9}
        fill={p.surface}
        {...stroke(p.ink)}
      />
      <Rect x={64} y={31} width={32} height={60} rx={3} fill={p.fill} />
      <Path d="M75 26h10" {...stroke(p.ink, 2)} />
      <Circle cx={80} cy={61} r={12} fill={p.ember} />
      <Path d="M80 67V55m-5 5 5-5 5 5" fill="none" {...stroke(p.surface)} />
      <Ground p={p} />
    </>
  );
}

/** Nothing saved yet — a café table, a warm cup, an empty bookmark. */
function EmptySaved({ p }: { p: Palette }) {
  return (
    <>
      <Path
        d="M66 54c-2-3 2-5 0-8m7 8c-2-3 2-5 0-8"
        fill="none"
        {...stroke(p.muted, 2)}
      />
      <Path
        d="M60 60h20v10a7 7 0 0 1-7 7h-6a7 7 0 0 1-7-7z"
        fill={p.surface}
        {...stroke(p.ink)}
      />
      <Path
        d="M80 63h3a3.5 3.5 0 0 1 0 7h-3"
        fill="none"
        {...stroke(p.ink, 2)}
      />
      <Path d="M94 48h18v30l-9-7-9 7z" fill={p.surface} {...stroke(p.ink)} />
      <Path d="M103 48v-6" {...stroke(p.ember, 3)} />
      <Path d="M34 78h92" {...stroke(p.ink, 3)} />
      <Path d="M46 78v24m68-24v24" {...stroke(p.ink)} />
      <Ground p={p} />
    </>
  );
}

/** Seen them all — a fanned stack with a check on top. */
function EmptyDeck({ p }: { p: Palette }) {
  return (
    <>
      <Rect
        x={56}
        y={22}
        width={48}
        height={68}
        rx={8}
        fill={p.fill}
        transform="rotate(-12 80 56)"
        {...stroke(p.ink, 2)}
      />
      <Rect
        x={56}
        y={22}
        width={48}
        height={68}
        rx={8}
        fill={p.fill}
        transform="rotate(9 80 56)"
        {...stroke(p.ink, 2)}
      />
      <Rect
        x={56}
        y={22}
        width={48}
        height={68}
        rx={8}
        fill={p.surface}
        {...stroke(p.ink)}
      />
      <Path d="m69 57 8 8 15-16" fill="none" {...stroke(p.ember, 3.5)} />
      <Ground p={p} />
    </>
  );
}

/** No plans yet — a calendar page with every day still open. */
function EmptyPlans({ p }: { p: Palette }) {
  const days = [60, 73, 86, 99];
  return (
    <>
      <Rect
        x={48}
        y={30}
        width={64}
        height={66}
        rx={8}
        fill={p.surface}
        {...stroke(p.ink)}
      />
      <Path
        d="M48 47v-9a8 8 0 0 1 8-8h48a8 8 0 0 1 8 8v9z"
        fill={p.ember}
        {...stroke(p.ink)}
      />
      <Path d="M62 24v12m36-12v12" {...stroke(p.ink, 3)} />
      {[59, 71, 83].map((y) =>
        days.map((x) => (
          <Circle key={`${x}-${y}`} cx={x} cy={y} r={2.5} fill={p.line} />
        )),
      )}
      <Ground p={p} />
    </>
  );
}

// Guest pages (user 2026-11-29, 0608: "Add illustrations to the pages that
// the guest users can't access"). One scene per kind of locked page,
// shown by GuestPage above its lock line and Logg inn.

/** Account and settings pages — a front door, its key on the hook. */
function GuestKey({ p }: { p: Palette }) {
  return (
    <>
      <Rect x={46} y={100} width={68} height={4} rx={2} fill={p.line} />
      <Path
        d="M54 102V46a26 26 0 0 1 52 0v56"
        fill={p.surface}
        {...stroke(p.ink)}
      />
      <Rect
        x={63}
        y={48}
        width={34}
        height={22}
        rx={4}
        fill={p.fill}
        {...stroke(p.ink, 2)}
      />
      <Rect
        x={63}
        y={76}
        width={34}
        height={20}
        rx={4}
        fill={p.fill}
        {...stroke(p.ink, 2)}
      />
      <Circle cx={100} cy={73} r={2.5} fill={p.ink} />
      <Path d="M124 48h8" {...stroke(p.ink)} />
      <Circle cx={128} cy={58} r={6} fill="none" {...stroke(p.ember, 3)} />
      <Path d="M128 64v18m0-6h4m-4 6h4" fill="none" {...stroke(p.ember, 3)} />
      <Ground p={p} />
    </>
  );
}

/** Varsler — a bell, its clapper swinging. */
function GuestBell({ p }: { p: Palette }) {
  return (
    <>
      <Path
        d="M44 50c-4 6-4 14 0 20m72-20c4 6 4 14 0 20"
        fill="none"
        {...stroke(p.muted, 2)}
      />
      <Path d="M80 42v-7" {...stroke(p.ink)} />
      <Circle cx={84} cy={91} r={6} fill={p.ember} {...stroke(p.ink, 2)} />
      <Path
        d="M56 82c4-4 6-10 6-22a18 18 0 0 1 36 0c0 12 2 18 6 22z"
        fill={p.surface}
        {...stroke(p.ink)}
      />
      <Path d="M52 82h56" {...stroke(p.ink, 3)} />
      <Ground p={p} />
    </>
  );
}

/** Chat — two speech bubbles, the newest one still typing. */
function GuestChat({ p }: { p: Palette }) {
  return (
    <>
      <Path d="M46 64 40 76l14-10" fill={p.fill} {...stroke(p.ink)} />
      <Rect
        x={30}
        y={30}
        width={64}
        height={36}
        rx={14}
        fill={p.fill}
        {...stroke(p.ink)}
      />
      <Path d="M44 44h36m-36 10h22" {...stroke(p.line, 3)} />
      <Path d="M112 88l8 12-16-8" fill={p.surface} {...stroke(p.ink)} />
      <Rect
        x={66}
        y={58}
        width={64}
        height={32}
        rx={14}
        fill={p.surface}
        {...stroke(p.ink)}
      />
      {[86, 98, 110].map((x) => (
        <Circle key={x} cx={x} cy={74} r={3.5} fill={p.ember} />
      ))}
      <Ground p={p} />
    </>
  );
}

/** Inviter — a park bench for two, with two cups waiting. */
function GuestInvite({ p }: { p: Palette }) {
  return (
    <>
      <Rect
        x={36}
        y={50}
        width={88}
        height={14}
        rx={4}
        fill={p.surface}
        {...stroke(p.ink)}
      />
      <Path d="M50 64v16m60-16v16" {...stroke(p.ink, 2)} />
      <Path
        d="M58 60c-2-3 2-5 0-8m44 8c-2-3 2-5 0-8"
        fill="none"
        {...stroke(p.muted, 2)}
      />
      <Path
        d="M52 68h12v6a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4z"
        fill={p.surface}
        {...stroke(p.ink, 2)}
      />
      <Path
        d="M96 68h12v6a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4z"
        fill={p.ember}
        {...stroke(p.ink, 2)}
      />
      <Path d="M32 80h96" {...stroke(p.ink, 3)} />
      <Path d="M42 80v22m76-22v22" {...stroke(p.ink)} />
      <Ground p={p} />
    </>
  );
}

/** Bedrift, listings, Samarbeid, Skaper — a small shopfront. */
function GuestShop({ p }: { p: Palette }) {
  return (
    <>
      <Rect
        x={38}
        y={38}
        width={84}
        height={66}
        fill={p.surface}
        {...stroke(p.ink)}
      />
      <Path d="M34 46h92l-6 14H40z" fill={p.ember} {...stroke(p.ink)} />
      <Rect
        x={46}
        y={68}
        width={34}
        height={24}
        rx={3}
        fill={p.fill}
        {...stroke(p.ink, 2)}
      />
      <Path d="M90 104V70h22v34" fill={p.fill} {...stroke(p.ink, 2)} />
      <Circle cx={107} cy={88} r={1.8} fill={p.ink} />
      <Rect
        x={58}
        y={26}
        width={44}
        height={12}
        rx={3}
        fill={p.surface}
        {...stroke(p.ink, 2)}
      />
      <Ground p={p} />
    </>
  );
}

/** Betaling, Utbetalinger — a wallet with a coin beside it. */
function GuestWallet({ p }: { p: Palette }) {
  return (
    <>
      <Rect
        x={54}
        y={40}
        width={48}
        height={18}
        rx={3}
        fill={p.fill}
        {...stroke(p.ink, 2)}
      />
      <Rect
        x={44}
        y={52}
        width={72}
        height={48}
        rx={8}
        fill={p.surface}
        {...stroke(p.ink)}
      />
      <Path d="M116 66H94a8 8 0 0 0 0 16h22" fill={p.fill} {...stroke(p.ink)} />
      <Circle cx={95} cy={74} r={2.5} fill={p.ink} />
      <Circle cx={130} cy={95} r={8} fill={p.ember} {...stroke(p.ink, 2)} />
      <Ground p={p} />
    </>
  );
}

/** Legg til, Importer — a folded map with a fresh pin on it. */
function GuestCreate({ p }: { p: Palette }) {
  return (
    <>
      <Path
        d="M34 58l28-8 32 8 32-8v44l-32 8-32-8-28 8z"
        fill={p.surface}
        {...stroke(p.ink)}
      />
      <Path d="M62 50v44m32-36v44" {...stroke(p.ink, 2)} />
      <Path
        d="M44 86c10-6 18 4 28-4s16-8 24-4"
        fill="none"
        strokeDasharray="3 5"
        {...stroke(p.line, 2.5)}
      />
      <Path
        d="M100 62c0-8 6-14 13-14s13 6 13 14c0 10-13 22-13 22s-13-12-13-22z"
        fill={p.ember}
        {...stroke(p.ink)}
      />
      <Circle cx={113} cy={62} r={4.5} fill={p.surface} />
      <Ground p={p} />
    </>
  );
}

/** Profil (guest) — a member card on its lanyard, photo still a view. */
function GuestProfile({ p }: { p: Palette }) {
  return (
    <>
      <Path d="M68 14l12 22 12-22" fill="none" {...stroke(p.ember, 3)} />
      <Rect
        x={46}
        y={34}
        width={68}
        height={66}
        rx={8}
        fill={p.surface}
        {...stroke(p.ink)}
      />
      <Rect x={72} y={30} width={16} height={8} rx={2} fill={p.ink} />
      <Rect
        x={56}
        y={46}
        width={26}
        height={30}
        rx={4}
        fill={p.fill}
        {...stroke(p.ink, 2)}
      />
      <Path d="M58 74l8-10 6 6 4-4 5 8" fill="none" {...stroke(p.ink, 2)} />
      <Circle cx={75} cy={54} r={2.5} fill={p.muted} />
      <Path d="M90 52h14m-14 10h10m-14 26h32" {...stroke(p.line, 3)} />
      <Ground p={p} />
    </>
  );
}

const SCENES: Record<
  IllustrationName,
  (props: { p: Palette }) => React.JSX.Element
> = {
  offline: Offline,
  error: ErrorScene,
  maintenance: Maintenance,
  update: Update,
  emptySaved: EmptySaved,
  emptyDeck: EmptyDeck,
  emptyPlans: EmptyPlans,
  guestKey: GuestKey,
  guestBell: GuestBell,
  guestChat: GuestChat,
  guestInvite: GuestInvite,
  guestShop: GuestShop,
  guestWallet: GuestWallet,
  guestCreate: GuestCreate,
  guestProfile: GuestProfile,
};

export function Illustration({
  name,
  width = 160,
}: {
  name: IllustrationName;
  /** Rendered width; height keeps the 4:3 canvas. */
  width?: number;
}) {
  const c = useThemeColors();
  const p: Palette = {
    ink: String(c.ink),
    surface: String(c.surface),
    muted: String(c.muted),
    fill: String(c.surfaceMuted),
    line: String(c.line),
    ember: String(c.ember),
  };
  const Scene = SCENES[name];
  return (
    <Svg
      width={width}
      height={(width * 120) / 160}
      viewBox="0 0 160 120"
      fill="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Scene p={p} />
    </Svg>
  );
}
