import { describe, expect, it } from "@jest/globals";

import {
  LIVE_SOON_MIN,
  liveLabel,
  liveMoment,
} from "@/components/map/services/liveNow";
import { experienceById, experiences, sessionsFor } from "@/fixtures";

// Live = on now or soon (M5, phone review 2026-12-15).
const e1 = experienceById("e1")!;
const start = sessionsFor(e1)[0]!.start;
const at = (min: number) => new Date(start.getTime() + min * 60_000);

describe("liveMoment", () => {
  it("counts a session that is running", () => {
    const m = liveMoment(e1, at(10));
    expect(m?.start.getTime()).toBe(start.getTime());
  });

  it("counts one starting within the window, not later", () => {
    expect(liveMoment(e1, at(-30))).not.toBeNull();
    expect(liveMoment(e1, at(-LIVE_SOON_MIN + 1))).not.toBeNull();
    expect(liveMoment(e1, at(-LIVE_SOON_MIN - 1))).toBeNull();
  });

  it("drops a session once it has ended", () => {
    expect(liveMoment(e1, at(e1.durationMin + 1))).toBeNull();
  });

  it("some experiences are live at some hour of a week", () => {
    const monday = new Date(start);
    monday.setHours(0, 0, 0, 0);
    let seen = 0;
    for (let h = 0; h < 24 * 7; h += 1) {
      const now = new Date(monday.getTime() + h * 3_600_000);
      if (experiences.some((e) => liveMoment(e, now))) seen += 1;
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe("liveLabel", () => {
  it("says running, minutes, or the day word", () => {
    const m = liveMoment(e1, at(10))!;
    expect(liveLabel(m, at(10))).toMatch(/^Pågår til \d\d\.\d\d$/);
    expect(liveLabel(m, at(-40))).toBe("Om 40 min");
    expect(liveLabel(m, at(-120))).toMatch(/^(I dag|I morgen) \d\d\.\d\d$/);
  });
});
