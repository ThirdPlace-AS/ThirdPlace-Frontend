import {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
  type ComponentRef,
} from "react";
import {
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { SceneView } from "../art/SceneView";
import type { SceneName } from "../art/scenes.generated";
import type { StepId } from "../flow";

// A step's drawing as the step change sees it. Each page draws its scene through
// <OnbStage>, which reports where the drawing rests (in window coordinates) and
// what it shows, so StepTransition can lift both drawings into one world and
// walk the street between them. While that world moves, the pages' own
// drawings are hidden (the world carries them) and come back as it ends.

export type StageInfo = {
  name: SceneName;
  on?: Readonly<Record<string, boolean | undefined>>;
  dim?: number;
  xmlFor?: Readonly<Record<string, string>>;
  overlay?: ReactNode;
  /** Rest place in window coordinates. */
  x: number;
  y: number;
  w: number;
  h: number;
};

type Ctx = {
  report: (step: StepId, info: StageInfo | null) => void;
};
const StageCtx = createContext<Ctx | null>(null);
const StepCtx = createContext<StepId | null>(null);
/** The two steps whose drawings the world carries while it moves. */
const HiddenCtx = createContext<readonly StepId[]>([]);
export const HiddenProvider = HiddenCtx.Provider;

export const StageProvider = StageCtx.Provider;
/** Names the step a page belongs to, so its stage reports under that step. */
export const StepScope = StepCtx.Provider;

type Props = {
  name: SceneName;
  on?: Readonly<Record<string, boolean | undefined>>;
  dim?: number;
  xmlFor?: Readonly<Record<string, string>>;
  style?: StyleProp<ViewStyle>;
  /** Live text laid over the drawing (sceneBox), drawn with it in the world too. */
  children?: ReactNode;
};

export const OnbStage = memo(function OnbStage({
  name,
  on,
  dim,
  xmlFor,
  style,
  children,
}: Props) {
  const ctx = useContext(StageCtx);
  const step = useContext(StepCtx);
  const ref = useRef<ComponentRef<typeof View>>(null);
  const props = useRef<Omit<StageInfo, "x" | "y" | "w" | "h">>({ name });
  props.current = { name, on, dim, xmlFor, overlay: children };

  const measure = useCallback(() => {
    if (!ctx || step == null) return;
    ref.current?.measureInWindow((x, y, w, h) => {
      // A drawing under 40 pt (a keyboard page, Større tekst) takes no part in the walk.
      ctx.report(step, h >= 40 ? { ...props.current, x, y, w, h } : null);
    });
  }, [ctx, step]);
  const onLayout = useCallback((_: LayoutChangeEvent) => measure(), [measure]);
  // The answer layers can change while the stage rests: keep the report current.
  useEffect(() => {
    measure();
  }, [measure, on, dim, xmlFor]);
  useEffect(() => () => ctx?.report(step ?? -1, null), [ctx, step]);

  const hide = useContext(HiddenCtx).includes(step ?? -1);
  return (
    <View
      ref={ref}
      collapsable={false}
      onLayout={onLayout}
      style={[style, hide && { opacity: 0 }]}
    >
      <SceneView name={name} on={on} dim={dim} xmlFor={xmlFor}>
        {children}
      </SceneView>
    </View>
  );
});
