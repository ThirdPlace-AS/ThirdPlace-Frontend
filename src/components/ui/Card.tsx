// Card — the one card shell (audit 2026-12-24 #8): `md` radius, `line` border,
// `surface` fill and a padding role. Screens drew it by hand as
// `rounded-md border border-line bg-surface p-4` about ninety times; the
// design guard now sends a plain View with that shell here. Extra layout
// classes (gap, margins, flex-row, overflow-hidden) go in `className` and win
// over the defaults through `cn()`.
//
// A card that opens something is a Pressable with `contentClassName` built
// from `cardClass` (exported for that), so its press scale and tap origin stay
// the Pressable's.
import type { ReactNode } from "react";
import {
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";

import { cn } from "@/lib/utils";

import { cardClass, cardPadding, type CardPadding } from "./base/card";

export type CardProps = Omit<ViewProps, "style"> & {
  children?: ReactNode;
  /** Inner padding: default 16, compact 12, none. */
  padding?: CardPadding;
  /** Muted fill (a quieter card inside a page section). */
  muted?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
};

export function Card({
  children,
  padding = "default",
  muted = false,
  className,
  style,
  ...rest
}: CardProps) {
  return (
    <View
      {...rest}
      style={style}
      className={cn(
        cardClass,
        muted && "bg-surfaceMuted",
        cardPadding[padding],
        className,
      )}
    >
      {children}
    </View>
  );
}

export { cardClass, type CardPadding };
