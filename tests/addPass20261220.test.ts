// Apple-design pass, Legg til (whole-app review 2026-12-19, Legg til #3,
// #4): a start today that has passed does not advance, and a date past the
// coming week sits in no Når window.
import { describe, expect, it } from "@jest/globals";

import {
  advanceHint,
  canAdvance,
  EMPTY_DRAFT,
  startsInPast,
} from "@/features/add/types";
import { windowFor } from "@/fixtures/created";

const NOW = new Date(2026, 11, 20, 18, 30); // Sunday 20 Dec 2026, 18:30

describe("a start today", () => {
  it("that has passed is caught; later today and other days are not", () => {
    expect(startsInPast({ date: "2026-12-20", startTime: "18:00" }, NOW)).toBe(
      true,
    );
    expect(startsInPast({ date: "2026-12-20", startTime: "18:30" }, NOW)).toBe(
      true,
    );
    expect(startsInPast({ date: "2026-12-20", startTime: "19:00" }, NOW)).toBe(
      false,
    );
    expect(startsInPast({ date: "2026-12-21", startTime: "08:00" }, NOW)).toBe(
      false,
    );
  });

  it("blocks Neste with its own hint", () => {
    const now = new Date();
    const today = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");
    const d = { ...EMPTY_DRAFT, kind: "experience" as const, date: today };
    expect(canAdvance("when", { ...d, startTime: "00:00" })).toBe(false);
    expect(advanceHint("when", { ...d, startTime: "00:00" })).toBe(
      "Tidspunktet har passert. Velg et senere.",
    );
  });
});

describe("windowFor", () => {
  it("names the coming week and nothing past it", () => {
    expect(windowFor(new Date(2026, 11, 20), NOW)).toBe("I dag");
    expect(windowFor(new Date(2026, 11, 21), NOW)).toBe("I morgen");
    expect(windowFor(new Date(2026, 11, 23), NOW)).toBe("Denne uka");
    expect(windowFor(new Date(2026, 11, 26), NOW)).toBe("Helg");
    expect(windowFor(new Date(2026, 11, 29), NOW)).toBeNull();
    expect(windowFor(new Date(2027, 0, 2), NOW)).toBeNull();
  });
});
