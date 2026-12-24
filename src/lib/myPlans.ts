import { useMemo } from "react";

import {
  useJoinStates,
  type JoinState,
} from "@/components/map/hooks/useExperienceJoin";
import { experienceById, sessionsFor, type MockPlan } from "@/fixtures";
import {
  hostedExperiences,
  isHostedByMe,
  useCreatedVersion,
} from "@/fixtures/created";
import { useViewer } from "@/lib/newAccount";

// The viewer's plans as Mine planer, Neste plan and the profile show them
// (J1 + A4, phone review 2026-12-15): the account's own plans (the demo
// person's fixture list, nothing for a new account), with this session's
// joins, waitlists and leaves laid over them, and the experiences published
// in this session among them. What is ahead goes soonest first, so Neste plan
// is the next one and Kommende reads like a calendar (phone walk
// 2026-12-24: a plan six days out showed above tomorrow's). Before this a new account's «Bli med»
// and «Publiser» never showed up here. One attendance truth for every screen
// (spec §11); BLOCKED_CONTRACT_GAP: in memory, nothing is sent.

export const JOINED_NOTE = "Du er påmeldt";
export const WAITLIST_NOTE = "På ventelisten";
export const HOSTING_NOTE = "Du arrangerer";

const JOIN_PLAN: Partial<Record<JoinState, Omit<MockPlan, "experienceId">>> = {
  joined: { state: "upcoming", note: JOINED_NOTE },
  waitlisted: { state: "waitlisted", note: WAITLIST_NOTE },
};

/** Pure merge, tested: base plans, session joins, hosted ids. */
export function mergePlans(
  base: readonly MockPlan[],
  joins: Readonly<Record<string, JoinState>>,
  hostedIds: readonly string[],
): MockPlan[] {
  const out: MockPlan[] = [];
  const seen = new Set<string>();
  for (const id of hostedIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ experienceId: id, state: "upcoming", note: HOSTING_NOTE });
  }
  for (const plan of base) {
    if (seen.has(plan.experienceId)) continue;
    const join = joins[plan.experienceId];
    // Past and cancelled plans are history; a session join changes only
    // what is still ahead.
    const open = plan.state === "upcoming" || plan.state === "waitlisted";
    if (open && join !== undefined) {
      seen.add(plan.experienceId);
      const next = JOIN_PLAN[join];
      if (next) out.push({ experienceId: plan.experienceId, ...next });
      continue;
    }
    seen.add(plan.experienceId);
    out.push(plan);
  }
  for (const [id, join] of Object.entries(joins)) {
    if (seen.has(id)) continue;
    const next = JOIN_PLAN[join];
    if (next) out.push({ experienceId: id, ...next });
  }
  return out;
}

/** The next start of a plan's experience, or undefined when it has none. */
export function planNextStart(plan: MockPlan, now: Date): Date | undefined {
  const exp = experienceById(plan.experienceId);
  if (!exp) return undefined;
  return sessionsFor(exp, now).find((s) => s.start.getTime() > now.getTime())
    ?.start;
}

/** Pure, tested: upcoming and waitlisted plans soonest first (a plan with no
 *  time after the dated ones); past and cancelled keep their order. */
export function sortPlansByNextStart(
  plans: readonly MockPlan[],
  now: Date,
): MockPlan[] {
  const ahead = (p: MockPlan) =>
    p.state === "upcoming" || p.state === "waitlisted";
  const key = new Map<MockPlan, number>();
  for (const p of plans) {
    if (ahead(p))
      key.set(p, planNextStart(p, now)?.getTime() ?? Number.POSITIVE_INFINITY);
  }
  const sorted = plans.filter(ahead).sort((a, b) => key.get(a)! - key.get(b)!);
  let i = 0;
  return plans.map((p) => (ahead(p) ? sorted[i++]! : p));
}

export function useMyPlans(): MockPlan[] {
  const { plans } = useViewer();
  const joins = useJoinStates();
  const version = useCreatedVersion();
  return useMemo(() => {
    void version;
    const hosted = hostedExperiences()
      .filter((e) => isHostedByMe(e.id))
      .map((e) => e.id);
    return sortPlansByNextStart(mergePlans(plans, joins, hosted), new Date());
  }, [plans, joins, version]);
}
