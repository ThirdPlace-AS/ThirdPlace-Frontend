// Grouping primitives (DESIGN_SYSTEM.md "Spacing", 0429): a heading sits
// closer to its own block than to the block above, so it reads as that
// block's heading. Use these instead of loose headings in a page's gap.
//
//   <Section title>   a page section: title, then its block 12 below
//   size="large"      on a content page (place, experience, community): the
//                     heading is h2 under the page's display hero (26 : 18;
//                     h1 22 sat too close to the name, phone walk 1126);
//                     "medium" (h2) where the name sits in the bar (the
//                     group page); utility
//                     pages keep title under their h2 bar (DESIGN_SYSTEM.md
//                     "Hierarchy and page layout", 1037)
//   <Field label>     a form field: label, then its control 8 below
import type { ReactNode } from "react";
import { View } from "react-native";

import { cn } from "@/lib/utils";

import { Text } from "./Text";

const SECTION_VARIANT = {
  default: "title",
  medium: "h2",
  large: "h2",
} as const;

export function Section({
  title,
  subtitle,
  trailing,
  rows,
  size = "default",
  accessibilityLabel,
  className,
  children,
}: {
  title: string;
  /** A muted line under the title (a text pair, 4 below it). */
  subtitle?: string;
  /** Right of the title (a "Se alle" link, a count). */
  trailing?: ReactNode;
  /**
   * The block is rows that carry their own `py-3`: no extra gap, so the
   * first row's text still sits 12 below the title.
   */
  rows?: boolean;
  /** "large" = a content page's section (h2 under the display hero, 1126), "medium" = h2 under a
   *  bar title (the group page), "default" = title. */
  size?: "default" | "medium" | "large";
  /** Spoken in place of the title (a rating said in words). */
  accessibilityLabel?: string;
  className?: string;
  children: ReactNode;
}) {
  const heading = (
    <View className="gap-1">
      <Text
        variant={SECTION_VARIANT[size]}
        accessibilityRole="header"
        accessibilityLabel={accessibilityLabel}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text variant="label" weight="regular" tone="muted">
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
  return (
    <View className={cn(rows ? "gap-0" : "gap-3", className)}>
      {trailing ? (
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1">{heading}</View>
          {trailing}
        </View>
      ) : (
        heading
      )}
      {children}
    </View>
  );
}

export function Field({
  label,
  labelHidden = false,
  className,
  children,
}: {
  label: string;
  /** The control below already says the label (a ChipGroup's `label`, a
   *  picker's own name): the visible label is left out for a screen reader
   *  so it is not read twice. */
  labelHidden?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <View className={cn("gap-2", className)}>
      {/* 14/500, the same as Input's label, so a form's labels match
          (layout review 2026-12-24). */}
      <Text
        variant="label"
        weight="medium"
        importantForAccessibility={labelHidden ? "no" : undefined}
        accessibilityElementsHidden={labelHidden || undefined}
      >
        {label}
      </Text>
      {children}
    </View>
  );
}
