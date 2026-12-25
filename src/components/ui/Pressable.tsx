// Pressable primitive (docs/design/DESIGN_SYSTEM.md §4 "Pressed").
// Every tappable surface gets the same tactile response: a quick spring scale
// on press-in, back on release. No vibration on a tap (founder 2026-11-09).
// Under reduced motion it dims instead of scaling. Disabled → 40 % and no
// feedback.
//
// Structure (deliberate — NativeWind only styles core components reliably):
//   core Pressable   ← a11y, hitSlop, press handlers, `className` (LAYOUT only:
//                      w-full, self-start, absolute bottom-5 right-5, ml-auto)
//     Animated.View  ← scale/opacity (core Animated, style only)
//       core View    ← `contentClassName` (VISUALS: bg, border, rounded, padding,
//                      flex-row…) + `contentStyle` (sizes, elevation)
// Keeping the core Pressable outermost keeps hitSlop working (a touchable
// can't receive touches outside its parent's bounds).
import {
  forwardRef,
  useMemo,
  useState,
  type ReactNode,
  type ComponentRef,
} from "react";
import {
  Animated as RNAnimated,
  Pressable as RNPressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type PressableProps as RNPressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { notePressOrigin } from "@/lib/pressOrigin";

import {
  duration,
  press as pressScales,
  spring,
  touchTarget,
  useThemeColors,
  type PressPreset,
} from "@/theme";

/** How a press shows: "scale" (default), "dim" (text links: the label fades
 *  to 60 %), "fill" (full-width rows: a quiet tint over the row; a scale of a
 *  few pixels was hard to see, HIG review DS-18) or "none". */
export type PressFeedback = "scale" | "dim" | "fill" | "none";

// Touch slop for a text link (review 2026-11-18 #23, CMP-04): a caption
// (about 16 px) or label (about 20 px) line grows to 48 dp or more.
export const LINK_SLOP = { top: 16, bottom: 16, left: 12, right: 12 } as const;
/** An inline link's own 48 dp tall box (a style: NativeWind's height steps
 *  use a 14 px rem, and a className under Link asChild can be dropped). */
export const LINK_TARGET = {
  minHeight: touchTarget,
  justifyContent: "center",
} as const;
/** A bare glyph's touch slop (HIG review 0836, 48 dp since the audit of
 *  2026-12-24): a 16 px icon reaches 48. Icon-only controls with a look of
 *  their own use IconButton. */
export const ICON_SLOP = 16;
/** A glyph's own 48 × 48 box, for glyphs side by side (rating stars), where
 *  a slop would overlap the next one. */
export const ICON_TARGET = {
  minWidth: touchTarget,
  minHeight: touchTarget,
  alignItems: "center",
  justifyContent: "center",
} as const;
/** A row's own 48 dp height; safe on a flex-row (LINK_TARGET centres). */
export const ROW_TARGET = { minHeight: touchTarget } as const;

export type PressableProps = Omit<RNPressableProps, "children" | "style"> & {
  children?: ReactNode;
  /** Layout classes for the touch target (position, width, margins). */
  className?: string;
  /** Layout style for the touch target. */
  style?: StyleProp<ViewStyle>;
  /** Visual classes for the pressed-scaled surface (bg, border, rounded…). */
  contentClassName?: string;
  /** Visual style for the surface (fixed sizes, elevation). */
  contentStyle?: StyleProp<ViewStyle>;
  /** Visual press response. Default "scale". */
  feedback?: PressFeedback;
  /** Press scale preset (motion.ts `press`): control (default), small or
   *  card. A full-width row uses `feedback="fill"`. */
  press?: PressPreset;
  /** An exact pressed scale, for primitives only (the design guard sends
   *  screens to `press`). Wins over `press`. */
  pressedScale?: number;
  /** Fade to 40 % when disabled (default). Off when the child draws its own
   * disabled look (Button). */
  dimWhenDisabled?: boolean;
  /** The surface fills the touch target (a tile in a row of equal heights). */
  fill?: boolean;
};

// NativeWind turns `active:`/`focus:` classes into press handlers on the
// element that carries them. On the inner content View that makes it the touch
// responder and the outer Pressable never fires (seen on device: every ghost
// IconButton was dead). Strip them; scale is the press state.
const INTERACTIVE_VARIANT = /(^|\s)(active|focus|hover):\S+/g;
export function stripInteractive(cls?: string): string | undefined {
  if (!cls) return cls;
  const out = cls.replace(INTERACTIVE_VARIANT, " ").replace(/\s+/g, " ").trim();
  // Compare with the spaces collapsed too: an empty `${…}` in a template
  // leaves a double space, and that alone is not a removed variant.
  if (__DEV__ && out !== cls.replace(/\s+/g, " ").trim()) {
    console.warn(
      `Pressable: removed interactive variants from contentClassName ("${cls}") — they block presses.`,
    );
  }
  return out;
}

// Speed (R4, 0367): the press scale runs on React Native's core Animated
// with the native driver. Each Pressable used to create a Reanimated shared
// value and an animated style (a worklet mapper on the UI runtime) when it
// mounted; Filtre alone mounts dozens, and its open committed about 11 %
// sooner without them on the emulator (median of 10 runs against 5). The
// look is the same: a quick spring scale, or a dim under reduced motion.
export const Pressable = forwardRef<ComponentRef<typeof View>, PressableProps>(
  function Pressable(
    {
      children,
      className,
      style,
      contentClassName,
      contentStyle,
      feedback = "scale",
      press: preset = "control",
      pressedScale = pressScales[preset],
      dimWhenDisabled = true,
      fill = false,
      disabled,
      onPressIn,
      onPressOut,
      onPress,
      onFocus,
      onBlur,
      accessibilityState,
      ...rest
    },
    ref,
  ) {
    // Keyboard, D-pad and switch focus draw a 2 dp ink ring (DESIGN_SYSTEM.md
    // §4, audit 2026-12-24 #11). Touch never moves focus on Android, so this
    // renders again only while someone steps through with keys.
    const [focused, setFocused] = useState(false);
    const reduced = useReducedMotion();
    const c = useThemeColors();
    // 0 at rest, 1 while pressed; animated natively once it has started.
    const [pressed] = useState(() => new RNAnimated.Value(0));
    // Fades (dim, fill, and every press under reduced motion) run on a timer.
    const fades = reduced || feedback === "dim" || feedback === "fill";
    const animated = useMemo(() => {
      if (feedback === "none" || feedback === "fill") return null;
      if (feedback === "dim")
        return {
          opacity: pressed.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 0.6],
          }),
        };
      if (reduced)
        return {
          opacity: pressed.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 0.7],
          }),
        };
      return {
        transform: [
          {
            scale: pressed.interpolate({
              inputRange: [0, 1],
              outputRange: [1, pressedScale],
            }),
          },
        ],
      };
    }, [feedback, reduced, pressed, pressedScale]);

    const tint = useMemo(
      () =>
        feedback === "fill"
          ? {
              backgroundColor: c.ink,
              opacity: pressed.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 0.06],
              }),
            }
          : null,
      [feedback, c.ink, pressed],
    );
    const moves = !!animated || !!tint;

    const to = (v: number) =>
      (fades
        ? RNAnimated.timing(pressed, {
            toValue: v,
            duration: duration.fast,
            useNativeDriver: true,
          })
        : RNAnimated.spring(pressed, {
            toValue: v,
            useNativeDriver: true,
            ...spring.snappy,
          })
      ).start();

    const handleIn = (e: GestureResponderEvent) => {
      // A Sheet or Overlay this press opens grows from here (0457).
      notePressOrigin(e.nativeEvent.pageX, e.nativeEvent.pageY);
      if (moves) to(1);
      onPressIn?.(e);
    };
    const handleOut = (e: GestureResponderEvent) => {
      if (moves) to(0);
      onPressOut?.(e);
    };
    // Always hand RN a handler, so a press without onPress (a busy Button)
    // ends here instead of reaching a parent's onPress.
    const handlePress = (e: GestureResponderEvent) => {
      onPress?.(e);
    };
    const handleFocus: PressableProps["onFocus"] = (e) => {
      setFocused(true);
      onFocus?.(e);
    };
    const handleBlur: PressableProps["onBlur"] = (e) => {
      setFocused(false);
      onBlur?.(e);
    };

    return (
      <RNPressable
        ref={ref}
        // Only when on: React Native writes `disabled` into the state whenever
        // the prop is set, false included.
        disabled={disabled ? true : undefined}
        // A caller's own `disabled` (Button's softDisabled: still pressable so it
        // can say why, announced as off) is kept, not overwritten (design
        // audit 2026-12-25).
        accessibilityState={{
          ...accessibilityState,
          disabled: !!disabled || !!accessibilityState?.disabled,
        }}
        onPressIn={handleIn}
        onPressOut={handleOut}
        onPress={handlePress}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className={className}
        style={style}
        {...rest}
      >
        <RNAnimated.View
          style={[
            animated,
            disabled && dimWhenDisabled ? { opacity: 0.4 } : null,
            fill ? { flexGrow: 1 } : null,
          ]}
        >
          <View
            className={stripInteractive(contentClassName)}
            style={[
              fill ? { flexGrow: 1 } : null,
              contentStyle,
              focused
                ? {
                    outlineWidth: 2,
                    outlineStyle: "solid",
                    outlineColor: c.ink,
                    outlineOffset: 2,
                  }
                : null,
            ]}
          >
            {children}
          </View>
          {tint ? (
            <RNAnimated.View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, tint]}
            />
          ) : null}
        </RNAnimated.View>
      </RNPressable>
    );
  },
);

/** A text link: its own 48 dp box, the link slop, and a dim while pressed
 *  (the raw React Native Pressable showed nothing, HIG review DS-18). Works
 *  under expo-router's `<Link asChild>`; layout goes in `style`, since a
 *  className there was dropped (0743). */
export const TextLink = forwardRef<ComponentRef<typeof View>, PressableProps>(
  function TextLink({ style, ...rest }, ref) {
    return (
      <Pressable
        ref={ref}
        accessibilityRole="link"
        hitSlop={LINK_SLOP}
        feedback="dim"
        style={[LINK_TARGET, style]}
        {...rest}
      />
    );
  },
);
