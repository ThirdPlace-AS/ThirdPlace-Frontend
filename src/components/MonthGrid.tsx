import type { ReactNode } from "react";
import { View } from "react-native";

import {
  Card,
  IconButton,
  Pressable as UIPressable,
  Text,
} from "@/components/ui";
import { dayMonthLabel, isoDay, monthTitle, monthWeeks } from "@/lib/dates";

const planCount = (n: number) => `${n} ${n === 1 ? "plan" : "planer"}`;

const WEEKDAYS = ["Ma", "Ti", "On", "To", "Fr", "Lø", "Sø"];

// One month, Monday first (Phase 18, Mine planer's month view, after Google
// Calendar and Apple Calendar): a dot under each day that has something on
// it, the chosen day filled. Tapping the chosen day again clears it. Today
// is its number in the brand's text colour, as Apple Calendar marks it; a
// ring read as a second selection (sheets review 2026-12-24).
export function MonthGrid({
  month,
  marked,
  selected,
  onSelect,
  onMonthChange,
  today = new Date(),
  countLabel = planCount,
  bare = false,
  disablePast = false,
}: {
  /** Any date in the month to show. */
  month: Date;
  /** Days with something on them, as "yyyy-mm-dd" → how many. */
  marked: Map<string, number>;
  selected: string | null;
  onSelect: (iso: string | null) => void;
  onMonthChange: (delta: -1 | 1) => void;
  today?: Date;
  /** What a marked day holds, read out: "2 planer" (default), "2 tider". */
  countLabel?: (n: number) => string;
  /** No card around it (inside a sheet, which is already a card). */
  bare?: boolean;
  /** Days before today can't be picked and look it: muted, struck through
   *  and faded, as Filtre's Når calendar draws them (design audit
   *  2026-12-25). */
  disablePast?: boolean;
}) {
  const todayIso = isoDay(today);
  const Shell = bare ? BareShell : CardShell;
  return (
    <Shell>
      <View className="flex-row items-center">
        <Text variant="label" className="flex-1" accessibilityRole="header">
          {monthTitle(month)}
        </Text>
        <IconButton
          icon="chevron-back"
          label="Forrige måned"
          size="sm"
          onPress={() => onMonthChange(-1)}
        />
        <IconButton
          icon="chevron-forward"
          label="Neste måned"
          size="sm"
          onPress={() => onMonthChange(1)}
        />
      </View>
      <View className="flex-row">
        {WEEKDAYS.map((w) => (
          <Text
            key={w}
            variant="caption"
            tone="muted"
            className="flex-1 text-center"
            accessible={false}
          >
            {w}
          </Text>
        ))}
      </View>
      {monthWeeks(month).map((week, i) => (
        <View key={i} className="flex-row">
          {week.map((d, j) => {
            if (!d) return <View key={j} className="flex-1" />;
            const iso = isoDay(d);
            const count = marked.get(iso) ?? 0;
            const isSel = selected === iso;
            const past = disablePast && iso < todayIso;
            const label = `${dayMonthLabel(d)}${
              count > 0 ? `, ${countLabel(count)}` : ""
            }`;
            return (
              <UIPressable
                key={j}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected: isSel, disabled: past }}
                disabled={past}
                onPress={() => onSelect(isSel ? null : iso)}
                className="flex-1 items-center"
                // The 44 pt target, no taller: six weeks pushed a sheet's
                // times below its footer.
                contentClassName="min-h-target items-center justify-center gap-1"
              >
                <View
                  className={`h-9 w-9 items-center justify-center rounded-full ${
                    isSel ? "bg-ink" : ""
                  }`}
                >
                  <Text
                    variant="label"
                    weight={
                      count > 0 || iso === todayIso ? "semibold" : "regular"
                    }
                    tone={
                      isSel
                        ? "onInk"
                        : iso === todayIso
                          ? "ember"
                          : past
                            ? "muted"
                            : "ink"
                    }
                    className={past ? "line-through opacity-50" : undefined}
                  >
                    {d.getDate()}
                  </Text>
                </View>
                <View
                  className={`h-1.5 w-1.5 rounded-full ${
                    count > 0 ? "bg-ember" : ""
                  }`}
                />
              </UIPressable>
            );
          })}
        </View>
      ))}
    </Shell>
  );
}

function CardShell({ children }: { children: ReactNode }) {
  return (
    <Card className="gap-2" padding="compact">
      {children}
    </Card>
  );
}

function BareShell({ children }: { children: ReactNode }) {
  return <View className="gap-2">{children}</View>;
}
