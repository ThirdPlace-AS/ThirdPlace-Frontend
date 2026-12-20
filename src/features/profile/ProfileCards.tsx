import { router, type Href } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { planCountdown } from "@/components/CountdownChip";
import { GoingLine } from "@/components/GoingLine";
import {
  Icon,
  type IconName,
  ListRow,
  Pressable as UIPressable,
  Text,
  LINK_SLOP,
} from "@/components/ui";
import { experienceById, placeById, sessionsFor } from "@/fixtures";
import { useMyPlans } from "@/lib/myPlans";
import { type MyProfile } from "@/lib/myProfile";
import { openProfileSteps, PROFILE_STEP_COUNT } from "@/lib/profileSteps";
import { useStarterSteps, type StarterStep } from "@/lib/starterSteps";
import { clock, dayLabel, monthShort, weekdayShort } from "@/lib/dates";
import { whenLabel } from "@/lib/whenLabel";

// One checklist at a time (review PR-06, 0524): «Kom i gang» while any of
// its three first steps is open, then "Fullfør profilen" (Phase 18) for the
// Rediger profil fields still empty. Both are gone once everything is done.
export function ChecklistCard({ me }: { me: MyProfile }) {
  const starter = useStarterSteps();
  const startOpen = starter.filter((s) => !s.done);
  if (startOpen.length > 0) {
    return (
      <StepsCard
        title="Kom i gang"
        done={starter.length - startOpen.length}
        total={starter.length}
        rows={startOpen.map((s: StarterStep) => ({
          key: s.key,
          icon: s.icon,
          label: s.label,
          href: s.href,
        }))}
      />
    );
  }
  const open = openProfileSteps(me);
  if (open.length === 0) return null;
  return (
    <StepsCard
      title="Fullfør profilen"
      done={PROFILE_STEP_COUNT - open.length}
      total={PROFILE_STEP_COUNT}
      rows={open.map((s) => ({
        key: s.key,
        icon: s.icon,
        label: s.label,
        href: "/profile/edit" as Href,
      }))}
    />
  );
}

// One small row until tapped (user 2026-12-18, 0870: «smaller and not show
// everything before it's clicked on»): the title, how many are done and a
// thin bar; a tap opens the open steps under it, a second tap folds them.
function StepsCard({
  title,
  done,
  total,
  rows,
}: {
  title: string;
  done: number;
  total: number;
  rows: { key: string; icon: IconName; label: string; href: Href }[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <View className="rounded-md border border-line bg-surface">
      <UIPressable
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${done} av ${total} er på plass`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((o) => !o)}
        feedback="none"
        contentClassName="min-h-11 flex-row items-center gap-3 px-4 py-3"
      >
        <View className="flex-1 gap-2">
          <View className="flex-row items-center justify-between gap-2">
            <Text variant="label" weight="semibold" accessibilityRole="header">
              {title}
            </Text>
            <Text variant="caption" tone="muted">
              {done} av {total}
            </Text>
          </View>
          <View
            accessibilityRole="progressbar"
            accessibilityLabel={title}
            accessibilityValue={{ min: 0, max: total, now: done }}
            className="h-1 overflow-hidden rounded-full bg-surfaceMuted"
          >
            <View
              className="h-full rounded-full bg-ink"
              style={{ width: `${(done / total) * 100}%` }}
            />
          </View>
        </View>
        <Icon
          name={open ? "chevron-up" : "chevron-down"}
          size="sm"
          tone="muted"
        />
      </UIPressable>
      {open ? (
        <View className="border-t border-line px-2 pb-1">
          {rows.map((r) => (
            <ListRow
              key={r.key}
              icon={r.icon}
              title={r.label}
              onPress={() => router.push(r.href)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

// "Neste plan" (approved addition, 2026-11-06): the first upcoming plan from
// the same fixture Mine planer reads (no second attendance truth, spec §11),
// with its "when" label as written. Phase 16 (founder, after the section
// benchmark) adds the countdown chip from Mine planer; still no reminder copy.
export function NextPlanCard() {
  // Mine planer's list, this session's joins included (J1).
  const next = useMyPlans().find((p) => p.state === "upcoming");
  const exp = next ? experienceById(next.experienceId) : undefined;
  if (!exp) return null;
  const now = new Date();
  const start = sessionsFor(exp, now).find(
    (s) => s.start.getTime() > now.getTime(),
  )?.start;
  const countdown = planCountdown(exp, now);
  const place = placeById(exp.placeId)?.name;
  // The stub carries the day, so the line says the time and the place.
  const time = start ? clock(start) : whenLabel(exp);
  const line = place ? `${time} · ${place}` : time;
  const spoken = [
    start ? `${dayLabel(start, now)} ${clock(start)}` : whenLabel(exp),
    place,
    countdown?.toLowerCase(),
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between">
        <Text variant="label" weight="semibold">
          Neste plan
        </Text>
        <UIPressable
          accessibilityRole="link"
          hitSlop={LINK_SLOP}
          onPress={() => router.push("/plans")}
        >
          <Text variant="label" weight="semibold" tone="ember">
            Alle planer
          </Text>
        </UIPressable>
      </View>
      {/* A ticket (user 2026-12-19: «the other ticket style option»): the
          day on a stub at the left, a perforated edge with a notch top and
          bottom, then the title, time and place, the countdown and the
          faces of who's going (the opted-in ones, src/lib/going.ts). */}
      <UIPressable
        testID="next-plan-card"
        accessibilityRole="button"
        accessibilityLabel={`Neste plan: ${exp.title}, ${spoken}`}
        onPress={() => router.push(`/experience/${exp.id}` as Href)}
        contentClassName="flex-row overflow-hidden rounded-md bg-surfaceMuted"
      >
        {start ? <TicketStub start={start} /> : null}
        <View className="flex-1 justify-center gap-1 p-4">
          <Text variant="title" weight="bold" numberOfLines={2}>
            {exp.title}
          </Text>
          <Text variant="label" tone="muted" numberOfLines={1}>
            {line}
          </Text>
          <View className="min-h-8 flex-row items-center justify-between gap-2 pt-1">
            {countdown ? (
              <Text variant="caption" weight="semibold" tone="ember">
                {countdown}
              </Text>
            ) : (
              <View />
            )}
            <GoingLine id={exp.id} part="faces" />
          </View>
        </View>
      </UIPressable>
    </View>
  );
}

// The ticket's stub: weekday, the day's number big, the month. Its right
// edge is the perforation: a dotted line with a notch cut top and bottom in
// the page's colour. Decorative for screen readers (the card says the day).
const STUB_W = 80;

const NOTCH = 16;

const PERF_DOTS = 9;

export function TicketStub({
  start,
  testID = "next-plan-stub",
}: {
  start: Date;
  testID?: string;
}) {
  return (
    <View
      testID={testID}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      className="items-center justify-center py-4"
      style={{ width: STUB_W }}
    >
      <Text variant="caption" tone="muted">
        {weekdayShort(start)}
      </Text>
      <Text variant="h1" weight="bold">
        {start.getDate()}
      </Text>
      <Text variant="caption" tone="muted">
        {monthShort(start)}
      </Text>
      <View
        pointerEvents="none"
        className="absolute bottom-4 right-0 top-4 justify-between"
      >
        {Array.from({ length: PERF_DOTS }, (_, i) => (
          <View key={i} className="bg-line" style={styles.perfDot} />
        ))}
      </View>
      <View
        pointerEvents="none"
        className="absolute rounded-full bg-background"
        style={[styles.notch, { top: -NOTCH / 2 }]}
      />
      <View
        pointerEvents="none"
        className="absolute rounded-full bg-background"
        style={[styles.notch, { bottom: -NOTCH / 2 }]}
      />
    </View>
  );
}

export const styles = StyleSheet.create({
  notch: { width: NOTCH, height: NOTCH, right: -NOTCH / 2 },
  perfDot: { width: 2, height: 4 },
  reviewPhoto: { height: 120 },
  gridFade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "55%",
  },
});
