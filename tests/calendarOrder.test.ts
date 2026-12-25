import { describe, expect, it } from "@jest/globals";

import {
  agendaDays,
  byStart,
  minutesAhead,
  startFromWhen,
} from "@/features/workspace/calendarOrder";

// Friday 6 Nov 2026
const FRI = new Date(2026, 10, 6, 9, 0);

describe("calendar order", () => {
  it("I dag before I morgen before later weekdays", () => {
    const list = [
      { when: "Ons 09:00" },
      { when: "Søn 18:00" },
      { when: "Tor 19:00" },
      { when: "Tir 18:00" },
      { when: "I morgen 19:00" },
      { when: "I dag 11:00" },
    ];
    expect(byStart(list, FRI).map((e) => e.when)).toEqual([
      "I dag 11:00",
      "I morgen 19:00",
      "Søn 18:00",
      "Tir 18:00",
      "Ons 09:00",
      "Tor 19:00",
    ]);
  });

  it("a weekday equal to today or tomorrow means next week", () => {
    expect(minutesAhead("Fre 10:00", FRI)).toBe(7 * 24 * 60 + 600);
    expect(minutesAhead("Lør 10:00", FRI)).toBe(8 * 24 * 60 + 600);
  });

  it("unknown labels sort last", () => {
    expect(minutesAhead("Snart", FRI)).toBe(Infinity);
  });
});

// Business review B-14: Kalender's agenda groups the same list by day.
describe("agenda by day", () => {
  it("reads a label as a date", () => {
    expect(startFromWhen("I morgen 19:00", FRI)).toEqual(
      new Date(2026, 10, 7, 19, 0),
    );
    expect(startFromWhen("Tir 18:00", FRI)).toEqual(
      new Date(2026, 10, 10, 18, 0),
    );
    expect(startFromWhen("Snart", FRI)).toBeNull();
  });

  it("groups by day, earliest first, the unreadable last", () => {
    const list = [
      { id: "a", when: "Søn 18:00" },
      { id: "b", when: "Snart" },
      { id: "c", when: "I morgen 19:00" },
      { id: "d", when: "Søn 10:00" },
      { id: "e", when: "I dag 11:00" },
    ];
    const days = agendaDays(list, FRI);
    expect(days.map((d) => d.day?.getDate() ?? null)).toEqual([6, 7, 8, null]);
    expect(days[2]!.items.map((x) => x.item.id)).toEqual(["d", "a"]);
    expect(days[3]!.items.map((x) => x.item.id)).toEqual(["b"]);
    expect(days.flatMap((d) => d.items.map((x) => x.item.id))).toEqual(
      byStart(list, FRI).map((e) => e.id),
    );
  });
});
