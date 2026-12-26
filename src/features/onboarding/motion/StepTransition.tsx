import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type ComponentRef,
} from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useScheme } from "@/theme/scheme";

import { SceneView } from "../art/SceneView";
import { SCENES, type Scene } from "../art/scenes.generated";
import {
  districtOf,
  panKind,
  PAN_MS,
  type District,
  type PanKind,
  type StepId,
} from "../flow";
import { after, bez, DEC, INOUT, keys, type Curve } from "./curves";
import {
  HiddenProvider,
  StageProvider,
  StepScope,
  type StageInfo,
} from "./stage";
import { FarTown, Street, type FarGeom, type StreetGeom } from "./Street";
import { Walker } from "./Walker";

// The onboarding's step change (v67a «Byen», kept in v69). One linear progress
// value t (0 → 1 over the kind's time) drives everything; each piece reads its
// keyframes from t and eases them itself, so offsets are in time as in the
// prototype. Two pages are mounted while a step changes: the old one (no
// longer touchable, hidden from screen readers) and the new one, which renders
// at once so no answer waits on a move.
//
//   push / back  Material's shared axis X for the whole page, drawing
//                included: the old fades out by 35 % and slides 20–24 pt, the
//                new slides 24 pt in after it (user 2026-12-11: the street
//                world here cost 1–1.8 s per page on the emulator).
//   walk         at a change of part, longer (560 ms): the words and answers
//                as above, the two drawings move as one world with the street
//                between them, a sign in the street, your pin crossing and
//                the far town behind.
//   rise         into or out of the map pages: the old is gone by 30 %, the
//                new rises 12 pt.
//   fade         reduced motion: a 180 ms cross-fade, nothing moves.
//
// No Reanimated `entering` with an animated transform on the same view
// (Reanimated #7354); no springs. The moving layers render to a hardware
// texture during a move only.

type World = {
  T: number;
  oScene: StageInfo;
  nScene: StageInfo;
  street: StreetGeom;
  far: FarGeom;
  walker: { cx: number; foot0: number; foot1: number; kw: number } | null;
};

type Move = {
  seq: number;
  from: StepId;
  to: StepId;
  kind: Exclude<PanKind, "cut">;
  dir: 1 | -1;
  district: District;
  /** Set when the move starts (after the new page has laid out). */
  world: World | null;
  started: boolean;
  /** The move runs: set once the world has laid out (or there is none). */
  run: boolean;
};

type Props = {
  step: StepId;
  /** The change to this step was a back (system back, the header arrow). */
  back?: boolean;
  /** Show the step without a move (a route change, a restored draft). */
  cut?: boolean;
  renderStep: (n: StepId) => ReactNode;
  /** The page background, behind each drawing in the world. */
  background: string;
};

const NO_STEPS: readonly StepId[] = [];
/** Frames to wait for the new drawing to report before moving without the
 *  world. Kept short: a page with no drawing never reports, and the new page
 *  stays unseen while this waits (up to 7 frames were 0.3–1.2 s on Android). */
const WAIT_FRAMES = 2;
/** Moves that carry the drawings along the street (user 2026-12-11: only a
 *  change of part; a plain push or back mounted two SVG copies and took
 *  1–1.8 s on the emulator). */
const PANS = new Set<PanKind>(["walk"]);

export function StepTransition({
  step,
  back = false,
  cut = false,
  renderStep,
  background,
}: Props) {
  const reduced = useReducedMotion();
  const scheme = useScheme();
  const t = useSharedValue(0);
  const [cur, setCur] = useState(step);
  const [count, setCount] = useState(0);
  const [move, setMove] = useState<Move | null>(null);
  const stages = useRef(new Map<StepId, StageInfo>());
  const box = useRef<ComponentRef<typeof View>>(null);
  const moving = useRef<Move | null>(null);
  useLayoutEffect(() => {
    moving.current = move;
  }, [move]);

  // A new step (derived in render, React's "adjust state on a prop change"):
  // the move under way ends at once, the next starts from where it rests.
  if (step !== cur) {
    const kind = panKind(cur, step, { back, reduced, cut });
    setCur(step);
    setCount(count + 1);
    setMove(
      kind === "cut"
        ? null
        : {
            seq: count + 1,
            from: cur,
            to: step,
            kind,
            dir: back ? -1 : 1,
            district: districtOf(step),
            world: null,
            started: false,
            run: false,
          },
    );
  }

  const end = useCallback((s: number) => {
    if (moving.current?.seq === s) setMove(null);
  }, []);

  const run = useCallback(
    (m: Move) => {
      setMove({ ...m, run: true });
      // Only the number goes into the worklet: a captured `m` would be copied
      // whole, world and its drawings' overlay (a React element) included,
      // which Worklets refuses («Cannot copy value of type FiberNode»).
      const seq = m.seq;
      t.set(
        withSequence(
          withTiming(0, { duration: 0 }),
          withTiming(
            1,
            { duration: PAN_MS[m.kind], easing: Easing.linear },
            (f) => {
              if (f) runOnJS(end)(seq);
            },
          ),
        ),
      );
    },
    [end, t],
  );

  // With a world, it mounts first, unseen at its start (t = 0); the move runs
  // once it has laid out, so the drawings never blink out.
  const start = useCallback(
    (m: Move, world: World | null) => {
      cancelAnimation(t);
      t.set(0);
      if (world) setMove({ ...m, world, started: true });
      else run({ ...m, started: true });
    },
    [run, t],
  );
  const worldReady = useCallback(() => {
    const m = moving.current;
    if (m?.world && !m.run) run(m);
  }, [run]);

  // Once the new page has laid out (its drawing reported), build the world and go.
  useEffect(() => {
    if (!move || move.started) return;
    const m = move;
    let frames = 0;
    let raf = 0;
    const tryStart = () => {
      if (moving.current?.seq !== m.seq) return;
      if (!PANS.has(m.kind)) {
        start(m, null);
        return;
      }
      const o = stages.current.get(m.from);
      const n = stages.current.get(m.to);
      // The world needs both drawings; without the old one, go at once.
      if (o && !n && frames++ < WAIT_FRAMES) {
        raf = requestAnimationFrame(tryStart);
        return;
      }
      if (!o || !n || !box.current) {
        start(m, null);
        return;
      }
      box.current.measureInWindow((bx, by, bw) => {
        if (moving.current?.seq !== m.seq) return;
        start(m, worldOf(m, o, n, { x: bx, y: by, w: bw }));
      });
    };
    raf = requestAnimationFrame(tryStart);
    return () => cancelAnimationFrame(raf);
  }, [move, start]);

  const report = useCallback((s: StepId, info: StageInfo | null) => {
    const m = moving.current;
    // A drawing measured mid-move would be off its rest place.
    if (m?.started && (s === m.from || s === m.to)) return;
    if (info) stages.current.set(s, info);
    else stages.current.delete(s);
  }, []);
  const ctx = useMemo(() => ({ report }), [report]);
  const hiddenSteps = useMemo(
    () => (move?.world && move.run ? [move.from, move.to] : NO_STEPS),
    [move],
  );

  const pages = move ? [move.from, cur] : [cur];
  const curve: Curve = move?.kind === "walk" ? INOUT : DEC;
  return (
    <StageProvider value={ctx}>
      <HiddenProvider value={hiddenSteps}>
        <View ref={box} collapsable={false} style={styles.box}>
          {pages.map((n) => (
            <PageLayer
              key={n}
              role={!move ? "rest" : n === move.from ? "old" : "new"}
              kind={move?.kind ?? "push"}
              dir={move?.dir ?? 1}
              t={t}
              started={!!move?.run}
              moving={!!move}
            >
              <StepPage n={n} render={renderStep} />
            </PageLayer>
          ))}
          {move?.world ? (
            <WorldLayer
              key={move.seq}
              move={move}
              world={move.world}
              scheme={scheme}
              t={t}
              curve={curve}
              background={background}
              onReady={worldReady}
            />
          ) : null}
        </View>
      </HiddenProvider>
    </StageProvider>
  );
}

/** A page, rendered again only when its step or render function changes: the
 *  step change re-renders this component four or five times per move. */
const StepPage = memo(function StepPage({
  n,
  render,
}: {
  n: StepId;
  render: (n: StepId) => ReactNode;
}) {
  return <StepScope value={n}>{render(n)}</StepScope>;
});

function worldOf(
  m: Move,
  o: StageInfo,
  n: StageInfo,
  b: { x: number; y: number; w: number },
): World {
  const dir = m.dir;
  const walk = m.kind === "walk";
  // everything below in the box's own coordinates
  const oR = { ...o, x: o.x - b.x, y: o.y - b.y };
  const nR = { ...n, x: n.x - b.x, y: n.y - b.y };
  const ground = (s: StageInfo, r: { y: number; h: number }) =>
    r.y + ((SCENES[s.name] as Scene).ground ?? 1) * r.h;
  const oG = ground(o, oR);
  const nG = ground(n, nR);
  const k = (oR.w / SCENES[o.name].w + nR.w / SCENES[n.name].w) / 2;
  const gap = b.w * (walk ? 1.15 : 0.62);
  const T = (dir > 0 ? oR.x + oR.w - nR.x : nR.x + nR.w - oR.x) + gap;
  const x0 = dir > 0 ? oR.x + oR.w - 10 : nR.x + nR.w - T - 10;
  const x1 = dir > 0 ? nR.x + T + 10 : oR.x + 10;
  const sTop = Math.min(oR.y, nR.y);
  const sBot = Math.max(oG, nG) + 8 * k;
  const [gl, gr] = dir > 0 ? [oG, nG] : [nG, oG];
  const sw = x1 - x0;
  const street: StreetGeom = {
    x: x0,
    y: sTop,
    w: sw,
    h: sBot - sTop,
    k,
    gl: gl - sTop,
    gr: gr - sTop,
  };
  const gy = (oG + nG) / 2 - 38 * k;
  const fTop = Math.max(0, gy - 120 * k);
  const far: FarGeom = {
    x: dir > 0 ? 0 : -T / 2,
    y: fTop,
    w: b.w + T / 2,
    h: gy - fTop + 2,
    k,
    gy: gy - fTop,
  };
  let walker: World["walker"] = null;
  if (walk) {
    const kw = k * 0.92;
    const cx = b.w / 2;
    const foot = (p: number) =>
      gl + ((gr - gl) * (cx + T * dir * p - x0)) / sw - 22 * k;
    walker = { cx, foot0: foot(0), foot1: foot(1), kw };
  }
  return {
    T,
    oScene: oR,
    nScene: { ...nR, x: nR.x + T * dir },
    street,
    far,
    walker,
  };
}

type Role = "rest" | "old" | "new";

function PageLayer({
  role,
  kind,
  dir,
  t,
  started,
  moving,
  children,
}: {
  role: Role;
  kind: Exclude<PanKind, "cut">;
  dir: 1 | -1;
  t: SharedValue<number>;
  started: boolean;
  moving: boolean;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const v = t.value;
    if (role === "rest")
      return { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }] };
    if (!started && role === "old")
      return { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }] };
    if (!started)
      return { opacity: 0, transform: [{ translateX: 0 }, { translateY: 0 }] };
    if (kind === "fade")
      return {
        opacity: role === "old" ? 1 - v : v,
        transform: [{ translateX: 0 }, { translateY: 0 }],
      };
    if (kind === "rise") {
      if (role === "old")
        return {
          opacity: keys(v, [
            [0, 1],
            [0.3, 0],
            [1, 0],
          ]),
          transform: [{ translateX: 0 }, { translateY: 0 }],
        };
      const e = after(DEC, v, 0.3);
      return {
        opacity: e,
        transform: [{ translateX: 0 }, { translateY: 12 * (1 - e) }],
      };
    }
    if (role === "old")
      return {
        opacity: keys(v, [
          [0, 1],
          [0.35, 0],
          [1, 0],
        ]),
        transform: [
          {
            translateX: keys(v, [
              [0, 0],
              [0.35, -20 * dir],
              [1, -24 * dir],
            ]),
          },
          { translateY: 0 },
        ],
      };
    const e = after(DEC, v, 0.35);
    return {
      opacity: e,
      transform: [{ translateX: 24 * dir * (1 - e) }, { translateY: 0 }],
    };
  }, [role, kind, dir, started]);
  const old = role === "old";
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, style]}
      pointerEvents={old ? "none" : "auto"}
      importantForAccessibility={old ? "no-hide-descendants" : "auto"}
      accessibilityElementsHidden={old}
      renderToHardwareTextureAndroid={moving}
    >
      {children}
    </Animated.View>
  );
}

function WorldLayer({
  move,
  world,
  scheme,
  t,
  curve,
  background,
  onReady,
}: {
  onReady: () => void;
  move: Move;
  world: World;
  scheme: "light" | "dark";
  t: SharedValue<number>;
  curve: Curve;
  background: string;
}) {
  const dir = move.dir;
  const T = world.T;
  const style = useAnimatedStyle(
    () => ({ transform: [{ translateX: -T * dir * bez(curve, t.value) }] }),
    [T, dir, curve],
  );
  const scene = (s: StageInfo, key: string) => (
    <View
      key={key}
      style={{
        position: "absolute",
        left: s.x,
        top: s.y,
        width: s.w,
        height: s.h,
        backgroundColor: background,
      }}
    >
      <SceneView name={s.name} on={s.on} dim={s.dim} xmlFor={s.xmlFor}>
        {s.overlay}
      </SceneView>
    </View>
  );
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, !move.run && styles.unseen]}
      onLayout={onReady}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <FarTown
        scheme={scheme}
        district={move.district}
        dir={dir}
        geom={world.far}
        T={T}
        t={t}
        curve={curve}
      />
      <Animated.View
        style={[StyleSheet.absoluteFill, style]}
        renderToHardwareTextureAndroid
      >
        <Street
          scheme={scheme}
          district={move.district}
          walk={move.kind === "walk"}
          dir={dir}
          geom={world.street}
          t={t}
        />
        {scene(world.oScene, "o")}
        {scene(world.nScene, "n")}
      </Animated.View>
      {world.walker ? (
        <Walker
          scheme={scheme}
          dir={dir}
          {...world.walker}
          t={t}
          curve={curve}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, overflow: "hidden" },
  unseen: { opacity: 0 },
});
