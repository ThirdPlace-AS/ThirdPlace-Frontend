// IconButton (docs/design/DESIGN_SYSTEM.md §4) — the one round icon control.
// Replaces the ad-hoc `h-9/h-10 w-9/w-10 rounded-full` buttons across screens.
// Always ≥ 44×44 touchable (hitSlop tops up smaller visuals), always labelled,
// optional badge (dot or count) for unread markers.
import { ActivityIndicator, View } from "react-native";

import {
  touchTarget,
  useElevation,
  useRaisedEdge,
  useThemeColors,
} from "@/theme";

import { Icon, type IconName, type IconTone } from "./Icon";
import { PopIcon } from "./PopIcon";
import {
  iconButtonTone,
  iconButtonClass,
  type IconButtonVariant,
} from "./base/button";
import { Pressable } from "./Pressable";
import { Text } from "./Text";

export type { IconButtonVariant };

export type IconButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_PX: Record<IconButtonSize, number> = {
  // The network logos on a profile cover (user 2026-12-19: «smaller»).
  xs: 28,
  sm: 36,
  md: 40,
  lg: 48,
  xl: 56,
};
const GLYPH: Record<IconButtonSize, "sm" | "md" | "lg"> = {
  xs: "sm",
  sm: "md",
  md: "lg",
  lg: "lg",
  xl: "lg",
};
// Android's 48 dp (review 2026-11-18 CMP-04): a small glyph reaches it
// through hitSlop.
const MIN_TARGET = touchTarget;

/** The one back glyph, on every back button (user 2026-11-09: "change the
 *  back arrow everywhere on the app to the same arrow the map details sheet
 *  uses"): the ← of the page top bar, with no circle around it (user
 *  2026-11-15: "remove the circle around every back arrows"), so a back
 *  button is always the plain ghost variant. tests/designGuard.test.ts checks
 *  every "Tilbake" button uses it and sets no variant. A light ThirdPlace
 *  glyph since 2026-11-30 ("the back arrow should not be bold"). */
export const BACK_ICON: IconName = "tp-back";

export type IconButtonProps = {
  icon: IconName;
  /** Required: what the button does, in Norwegian ("Tilbake", "Varsler"). */
  label: string;
  onPress?: () => void;
  /** A hold (after `delayLongPress` ms) and its release, for buttons that
   *  repeat while held (the time steppers; HIG review CREATE-12, 0850). */
  onLongPress?: () => void;
  onPressOut?: () => void;
  delayLongPress?: number;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  /** Override glyph tone (e.g. ember for an active state). */
  tone?: IconTone;
  /** `true` = dot, number = count (99+ capped). */
  badge?: boolean | number;
  /** What the button sits on, so the badge's ring takes that colour and
   *  reads as a cut-out (dark mode showed a lighter halo on the page
   *  background, phone check 2026-12-25). Default the page background. */
  badgeOn?: "background" | "surface";
  selected?: boolean;
  /** Glyph pops when this turns true (like/save — see HeartToggle). */
  pop?: boolean;
  /** Working (e.g. Posisjon looking for the phone's position): a spinner in
   *  place of the glyph, announced as busy. The button stays pressable. */
  busy?: boolean;
  disabled?: boolean;
  /** Fade to 40 % when disabled (default). Off where the resting look
   *  already says "not yet" and must stay readable (the chat's Send, HIG
   *  review PHONE-21). */
  dimWhenDisabled?: boolean;
  /** Layout-only classes (position/margins), not colours. */
  className?: string;
  testID?: string;
};

// Literal classes so NativeWind generates both.
const BADGE_RING = {
  background: "border-background",
  surface: "border-surface",
} as const;

export function IconButton({
  icon,
  label,
  onPress,
  onLongPress,
  onPressOut,
  delayLongPress,
  variant = "ghost",
  size = "md",
  tone,
  badge,
  badgeOn = "background",
  selected,
  pop,
  busy,
  disabled,
  dimWhenDisabled,
  className,
  testID,
}: IconButtonProps) {
  const elev = useElevation();
  // A floating disc over the map keeps its hairline in dark, where the
  // shadow does not show (design audit 2026-12-25).
  const edge = useRaisedEdge();
  const c = useThemeColors();
  const px = SIZE_PX[size];
  const slop = Math.max(0, Math.ceil((MIN_TARGET - px) / 2));
  const count = typeof badge === "number" && badge > 0 ? badge : null;
  const showBadge = badge === true || count !== null;
  const glyphTone = tone ?? iconButtonTone[variant];
  // A button that can be busy always says whether it is: Android keeps a
  // state it was given until told otherwise, so dropping `busy` once the
  // spinner stopped left "Posisjon, busy" (walk 2026-12-24).
  const state =
    selected != null || busy !== undefined
      ? {
          ...(selected != null ? { selected } : {}),
          ...(busy !== undefined ? { busy } : {}),
        }
      : undefined;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={
        count !== null
          ? `${label}, ${count} ${count === 1 ? "ulest" : "uleste"}`
          : label
      }
      accessibilityState={state}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressOut={onPressOut ? () => onPressOut() : undefined}
      delayLongPress={delayLongPress}
      disabled={disabled}
      dimWhenDisabled={dimWhenDisabled}
      hitSlop={slop}
      pressedScale={0.92}
      className={className}
      contentClassName={`${iconButtonClass({ variant })}${
        variant === "floating" && edge ? ` ${edge}` : ""
      }`}
      contentStyle={[
        // The radius is set here as well as by the class, so the round
        // background cannot come out square if the class is late or dropped
        // (user 2026-11-20: the top icons changed shape at random).
        { width: px, height: px, borderRadius: px / 2 },
        variant === "floating" || variant === "ink" || variant === "ember"
          ? elev.e2
          : null,
      ]}
    >
      {busy ? (
        <ActivityIndicator
          size="small"
          color={glyphTone in c ? c[glyphTone as keyof typeof c] : c.ink}
        />
      ) : pop !== undefined ? (
        <PopIcon pop={pop} name={icon} size={GLYPH[size]} tone={glyphTone} />
      ) : (
        <Icon name={icon} size={GLYPH[size]} tone={glyphTone} />
      )}
      {showBadge ? (
        <View
          pointerEvents="none"
          className={`absolute items-center justify-center rounded-full border-2 ${BADGE_RING[badgeOn]} ${
            count !== null
              ? "-right-1 -top-1 bg-emberStrong px-1"
              : "right-1 top-1 bg-ember"
          }`}
          style={
            count !== null
              ? { minWidth: 20, height: 20 }
              : { width: 10, height: 10 }
          }
        >
          {count !== null ? (
            <Text
              variant="micro"
              tone="onEmber"
              weight="bold"
              className="normal-case"
              // A fixed-size mark, like an app icon badge: at the phone's
              // largest text the count outgrew its 20 dp circle (0976).
              allowFontScaling={false}
            >
              {count > 99 ? "99+" : String(count)}
            </Text>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}
