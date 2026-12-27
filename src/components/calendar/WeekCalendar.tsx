// The calendar pages' parts (user 2026-12-25, after a reference shot of an
// events app): a week strip Monday first, with the picked day filled in ink
// and a day that has something on showing that thing's photo; the picked
// day as a heading with ‹ › to step a day; then that day's rows on a sheet
// that rises over the grey page, each a square photo, the title, a line of
// small icons (time, place, seats) and, where people chose to be shown, the
// faces going. Mine planer's Kalender and Arbeidsflate's Kalender use them.
import type { ReactNode } from "react";
import { View } from "react-native";

import { FaceStack } from "@/components/FaceStack";
import {
  EmptyState,
  Icon,
  IconButton,
  type IconName,
  LoadingImage,
  Pressable as UIPressable,
  Text,
} from "@/components/ui";
import { addDays, dayLabel, isoDay, startOfDay, weekOf } from "@/lib/dates";
import type { GoingFace } from "@/lib/going";

type Photo = React.ComponentProps<typeof LoadingImage>["source"];

const DISC = 40;
const THUMB = 56;

const WEEKDAY = ["Søn", "Man", "Tir", "Ons", "Tor", "Fre", "Lør"];

/** The week strip (Monday first) around `selected`. A day before `minDay`
 *  is shown greyed and cannot be picked. */
export function WeekStrip({
  selected,
  today,
  minDay,
  photoFor,
  countFor,
  countLabel,
  onSelect,
}: {
  selected: Date;
  today: Date;
  minDay?: Date;
  /** The photo of the first thing on a day, if any. */
  photoFor: (iso: string) => Photo | undefined;
  countFor: (iso: string) => number;
  /** "2 planer", read out with the day. */
  countLabel: (n: number) => string;
  onSelect: (day: Date) => void;
}) {
  const pickedIso = isoDay(selected);
  const todayIso = isoDay(today);
  const min = minDay ? startOfDay(minDay).getTime() : -Infinity;
  return (
    <View className="flex-row px-gutter" accessibilityRole="tablist">
      {weekOf(selected).map((day) => {
        const iso = isoDay(day);
        const picked = iso === pickedIso;
        const isToday = iso === todayIso;
        const before = day.getTime() < min;
        const n = countFor(iso);
        const photo = before ? undefined : photoFor(iso);
        // Each look is its own element (keyed): a class switched on a
        // mounted View drew the ink fill square on Android.
        const look = picked
          ? "picked"
          : photo
            ? "photo"
            : isToday
              ? "today"
              : "day";
        return (
          <UIPressable
            key={iso}
            className="flex-1"
            accessibilityRole="tab"
            accessibilityLabel={`${dayLabel(day, today)}, ${
              n > 0 ? countLabel(n) : "ingenting"
            }`}
            accessibilityState={{ selected: picked, disabled: before }}
            disabled={before}
            dimWhenDisabled={false}
            onPress={() => onSelect(day)}
            press="small"
            contentClassName="items-center gap-2 py-1"
          >
            <Text variant="caption" tone="muted">
              {WEEKDAY[day.getDay()]}
            </Text>
            <View
              key={look}
              className={`items-center justify-center overflow-hidden rounded-full ${
                picked ? "bg-ink" : ""
              }`}
              style={{ width: DISC, height: DISC }}
            >
              {look === "photo" && photo ? (
                <>
                  <LoadingImage
                    source={photo}
                    thumb
                    contentFit="cover"
                    accessible={false}
                    style={{ position: "absolute", inset: 0 }}
                  />
                  {/* Dark enough for the white date on a light photo (walk
                      2026-12-25: «27» was hard to read at /40). /60, a step
                      other screens already use: the first-ever /55 class
                      drew nothing on a Metro started without --clear. */}
                  <View className="absolute inset-0 bg-scrim/60" />
                </>
              ) : null}
              <Text
                variant="title"
                weight={look === "day" ? "regular" : undefined}
                tone={
                  picked
                    ? "onInk"
                    : look === "photo"
                      ? "onMedia"
                      : before
                        ? "muted"
                        : isToday
                          ? "ember"
                          : "ink"
                }
              >
                {String(day.getDate())}
              </Text>
            </View>
          </UIPressable>
        );
      })}
    </View>
  );
}

/** "‹  I dag, 10. november  ›": the picked day, a day back or on. */
export function DayHeader({
  day,
  today,
  minDay,
  onSelect,
}: {
  day: Date;
  today: Date;
  minDay?: Date;
  onSelect: (day: Date) => void;
}) {
  const canBack =
    !minDay || startOfDay(day).getTime() > startOfDay(minDay).getTime();
  return (
    <View className="flex-row items-center justify-between px-3 pb-2 pt-4">
      <IconButton
        icon="chevron-back"
        label="Forrige dag"
        disabled={!canBack}
        onPress={() => onSelect(addDays(day, -1))}
      />
      <Text
        variant="h2"
        accessibilityRole="header"
        accessibilityLiveRegion="polite"
        numberOfLines={1}
        className="flex-1 text-center"
      >
        {dayLabel(day, today)}
      </Text>
      <IconButton
        icon="chevron-forward"
        label="Neste dag"
        onPress={() => onSelect(addDays(day, 1))}
      />
    </View>
  );
}

/** The day's list, on a sheet that rises over the grey page. */
export function CalendarSheet({ children }: { children: ReactNode }) {
  return (
    <View className="mt-4 flex-1 overflow-hidden rounded-t-xl bg-background">
      {children}
    </View>
  );
}

export type CalendarMeta = { icon: IconName; text: string };

/** One thing on the day: photo, title, icon line, who's going. */
export function CalendarRow({
  photo,
  title,
  meta,
  faces,
  going,
  accessibilityLabel,
  onPress,
  trailing,
}: {
  photo?: Photo;
  title: string;
  meta: CalendarMeta[];
  /** People going who chose to be shown. */
  faces?: GoingFace[];
  /** Everyone going; the faces' names are written out beside them. */
  going?: number;
  accessibilityLabel: string;
  onPress: () => void;
  trailing?: ReactNode;
}) {
  const shown = faces ?? [];
  const names = shown.map((f) => f.name).join(", ");
  const others = going !== undefined ? going - shown.length : 0;
  return (
    <View className="flex-row items-center pr-2">
      <UIPressable
        className="flex-1"
        accessibilityRole="link"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint="Åpner opplevelsen"
        onPress={onPress}
        feedback="fill"
        contentClassName="flex-row items-center gap-3 px-gutter py-2"
      >
        <View
          className="overflow-hidden rounded-sm bg-surfaceMuted"
          style={{ width: THUMB, height: THUMB }}
        >
          {photo ? (
            <LoadingImage
              source={photo}
              thumb
              contentFit="cover"
              accessible={false}
              style={{ flex: 1 }}
            />
          ) : null}
        </View>
        <View className="flex-1 gap-1">
          <Text variant="title" numberOfLines={1}>
            {title}
          </Text>
          <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
            {meta.map((m) => (
              <View key={m.icon} className="flex-row items-center gap-1">
                <Icon name={m.icon} size="sm" tone="muted" followText />
                <Text variant="label" weight="regular" tone="muted">
                  {m.text}
                </Text>
              </View>
            ))}
          </View>
          {shown.length > 0 ? (
            <View className="flex-row items-center gap-2">
              <FaceStack faces={shown} />
              <Text
                variant="label"
                weight="regular"
                tone="muted"
                numberOfLines={1}
                className="flex-1"
              >
                {others > 0 ? `${names} og ${others} til` : names}
              </Text>
            </View>
          ) : null}
        </View>
      </UIPressable>
      {trailing}
    </View>
  );
}

/** What an empty day says, in the sheet. */
// The day's empty state is the shared EmptyState (icon in its disc; design
// audit 2026-12-25: a bare icon). It fills a scroll area whose content
// `grow`s, centred both ways.
export function EmptyDay({ text }: { text: string }) {
  return <EmptyState icon="calendar-clear-outline" title={text} />;
}
