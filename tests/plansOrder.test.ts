import { experiences, type MockPlan } from "@/fixtures";
import { planNextStart, sortPlansByNextStart } from "@/lib/myPlans";

// Phone walk 2026-12-24: Kommende and Neste plan followed the fixture order,
// so a plan six days out showed above tomorrow's.
describe("plans go soonest first", () => {
  const now = new Date(2026, 11, 24, 12, 0);
  const dated = experiences
    .filter((e) =>
      planNextStart({ experienceId: e.id, state: "upcoming", note: "" }, now),
    )
    .slice(0, 4);

  it("orders what is ahead by its next start", () => {
    const plans: MockPlan[] = [...dated]
      .reverse()
      .map((e) => ({ experienceId: e.id, state: "upcoming", note: "" }));
    const sorted = sortPlansByNextStart(plans, now);
    const times = sorted.map((p) => planNextStart(p, now)!.getTime());
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });

  it("keeps past and cancelled plans where they were", () => {
    const past: MockPlan = {
      experienceId: dated[0]!.id,
      state: "past",
      note: "",
    };
    const plans: MockPlan[] = [
      past,
      { experienceId: dated[2]!.id, state: "upcoming", note: "" },
      { experienceId: dated[1]!.id, state: "upcoming", note: "" },
    ];
    const sorted = sortPlansByNextStart(plans, now);
    expect(sorted[0]).toBe(past);
    expect(sorted).toHaveLength(3);
  });

  it("puts a plan with no time after the dated ones", () => {
    const none: MockPlan = {
      experienceId: "missing",
      state: "upcoming",
      note: "",
    };
    const one: MockPlan = {
      experienceId: dated[0]!.id,
      state: "upcoming",
      note: "",
    };
    expect(sortPlansByNextStart([none, one], now)).toEqual([one, none]);
  });
});
