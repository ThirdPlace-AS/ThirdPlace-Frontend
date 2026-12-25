// Chart (docs/design/DESIGN_SYSTEM.md §4 "Charts") — one themed bar chart on
// react-native-gifted-charts. Bars are relative heights (0–100): the stats
// screens show a shape, not values, so there are no axes, rules or value
// labels. Under the bars, `labels` names each bar's period ("Lør", "uke 52",
// "D"; business review B-10): names only, never a number of the data.
// Colours come from the theme: past bars `edge` grey, the current one ink
// (B-12: green read as «done», not as data, and sat heavy in dark mode). The
// grow-in is off under reduced motion, and screen readers hear one summary
// label and the bars' heights as its value (chartSummary; HIG review
// ACCOUNT-15, 0841).
import { memo, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import { BarChart } from "react-native-gifted-charts";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { monthShort, weekdayShort } from "@/lib/dates";
import { useThemeColors } from "@/theme";

import { cardClass } from "./Card";
import { Text } from "./Text";

const PAD = 12; // p-3
const BAR_RADIUS = 4; // radius xs
// The row of period names under the bars (one caption line).
const LABEL_H = 20;
// gifted-charts' adjustToWidth with no initial spacing gives each bar a
// section of width / n and draws the bar over its first 60 %: a label is
// centred on the bar, not on the section.
const BAR_SHARE = 0.6;
// The legend swatch beside "Nåværende periode" (HIG review ACCOUNT-16, 0856:
// the dark last bar differed by colour alone, with nothing naming it).
const SWATCH = 10;

export type ChartProps = {
  /** Bar heights relative to the tallest possible bar, 0–100. */
  values: readonly number[];
  /** What the chart shows, read as one label (e.g. "Visninger: stolpediagram"). */
  accessibilityLabel: string;
  /** Height of the card, padding (and the label row) included. */
  height?: number;
  /** Draw the last bar in ink (the current period). Default true. */
  highlightLast?: boolean;
  /** The period each bar stands for, one per bar ("Lør", "uke 52"); an
   *  empty string leaves that bar unnamed. Names only: never a value. */
  labels?: readonly string[];
};

/** What a screen reader hears for the bars: how many, each one's height
 *  on the chart's 0–100 scale (after its period name, when named), and
 *  which is the current period. */
export function chartSummary(
  values: readonly number[],
  highlightLast = true,
  labels?: readonly string[],
): string {
  if (values.length === 0) return "Ingen stolper";
  const heights = values
    .map((v, i) => {
      const name = labels?.[i];
      return name ? `${name} ${Math.round(v)}` : String(Math.round(v));
    })
    .join(", ");
  const last = highlightLast ? ". Den siste er nåværende periode" : "";
  return `${values.length} stolper, høyde av 100: ${heights}${last}`;
}

export type ChartPeriod = "day" | "week" | "month";

const DAY = 86_400_000;
const capFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** ISO 8601 week number (Monday first; week 1 holds the year's first
 *  Thursday), as Norwegian calendars count weeks. */
export function isoWeek(d: Date): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const weekday = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - weekday);
  const yearStart = Date.UTC(t.getUTCFullYear(), 0, 1);
  return Math.ceil(((t.getTime() - yearStart) / DAY + 1) / 7);
}

/** Names for `count` bars that end at the period holding `now`: weekdays
 *  ("Lør" … "Fre"), weeks ("uke 49" … "uke 52") or months ("Jan" … "Des",
 *  one letter each past eight bars, where three no longer fit). */
export function chartPeriodLabels(
  period: ChartPeriod,
  count: number,
  now: Date = new Date(),
): string[] {
  return Array.from({ length: count }, (_, i) => {
    const back = count - 1 - i;
    if (period === "day") {
      const d = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - back,
      );
      return capFirst(weekdayShort(d).replace(/\.$/, ""));
    }
    if (period === "week") {
      const d = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - back * 7,
      );
      return `uke ${isoWeek(d)}`;
    }
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const name = capFirst(monthShort(d).replace(/\.$/, ""));
    return count > 8 ? name.charAt(0) : name;
  });
}

export const Chart = memo(function Chart({
  values,
  accessibilityLabel,
  height = 160,
  highlightLast = true,
  labels,
}: ChartProps) {
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const named =
    !!labels && labels.length === values.length && labels.length > 0;

  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width) - PAD * 2;
    if (w > 0 && w !== width) setWidth(w);
  };

  const data = values.map((value, i) => ({
    value,
    frontColor:
      highlightLast && i === values.length - 1 ? colors.ink : colors.edge,
  }));
  const section = values.length > 0 ? width / values.length : 0;

  return (
    <View className="gap-2">
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{
          text: chartSummary(values, highlightLast, named ? labels : undefined),
        }}
        onLayout={onLayout}
        className={`overflow-hidden p-3 ${cardClass}`}
        style={{ height }}
      >
        {width > 0 ? (
          <BarChart
            data={data}
            maxValue={100}
            height={height - PAD * 2 - (named ? LABEL_H : 0)}
            parentWidth={width}
            adjustToWidth
            initialSpacing={0}
            endSpacing={0}
            hideAxesAndRules
            hideYAxisText
            yAxisLabelWidth={0}
            xAxisLabelsHeight={0}
            disableScroll
            disablePress
            barBorderTopLeftRadius={BAR_RADIUS}
            barBorderTopRightRadius={BAR_RADIUS}
            isAnimated={!reduced}
          />
        ) : null}
        {named && width > 0 ? (
          <View
            testID="chart-labels"
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
            style={{ height: LABEL_H, width }}
          >
            {labels.map((name, i) =>
              name ? (
                <Text
                  key={i}
                  variant="caption"
                  tone={
                    highlightLast && i === values.length - 1 ? "ink" : "muted"
                  }
                  numberOfLines={1}
                  className="text-center"
                  style={{
                    position: "absolute",
                    bottom: 0,
                    width: section,
                    left: (i + BAR_SHARE / 2) * section - section / 2,
                  }}
                >
                  {name}
                </Text>
              ) : null,
            )}
          </View>
        ) : null}
      </View>
      {highlightLast && values.length > 1 ? (
        <View
          className="flex-row items-center gap-2"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <View
            style={{
              width: SWATCH,
              height: SWATCH,
              borderRadius: SWATCH / 4,
              backgroundColor: colors.ink,
            }}
          />
          <Text variant="caption" tone="muted">
            Nåværende periode
          </Text>
        </View>
      ) : null}
    </View>
  );
});
