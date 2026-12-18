import { useMemo } from "react";

import {
  useJoinStates,
  type JoinState,
} from "@/components/map/hooks/useExperienceJoin";
import type { MockPlan } from "@/fixtures";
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
// in this session first under Kommende. Before this a new account's «Bli med»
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

export function useMyPlans(): MockPlan[] {
  const { plans } = useViewer();
  const joins = useJoinStates();
  const version = useCreatedVersion();
  return useMemo(() => {
    void version;
    const hosted = hostedExperiences()
      .filter((e) => isHostedByMe(e.id))
      .map((e) => e.id);
    return mergePlans(plans, joins, hosted);
  }, [plans, joins, version]);
}
