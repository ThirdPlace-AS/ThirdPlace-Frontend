// The line under a chat's name (info walk B6): when and where for an
// experience chat, how many for a group, nothing for a direct message, and
// never the access word («Åpen» stays in Chat-info).
import { describe, expect, it } from "@jest/globals";

import { chats, experienceById, placeById, sessionsFor } from "@/fixtures";
import { chatHeaderLine } from "@/features/chat/chatHeader";
import { pastSessionLabel, pastSessionStart, whenLabel } from "@/lib/whenLabel";

describe("chatHeaderLine", () => {
  const now = new Date(2026, 11, 26, 12, 0);

  it("an experience chat says when and where it meets", () => {
    const c1 = chats.find((c) => c.id === "c1")!;
    const exp = experienceById(c1.pinnedExperienceId!)!;
    expect(chatHeaderLine(c1, now)).toBe(
      `${whenLabel(exp, now)} · ${placeById(exp.placeId)!.name} · ${c1.members} i chatten`,
    );
  });

  it("a direct message has none, and no chat names its access", () => {
    for (const c of chats) {
      const line = chatHeaderLine(c, now);
      if (c.type === "dm") expect(line).toBeNull();
      expect(line ?? "").not.toMatch(/Åpen|Lukket|Kun invitasjon|-chat ·/);
    }
  });
});

describe("pastSessionStart", () => {
  // Sat 26 Dec 2026, 14.00. e3 (Naturvin-smaking) is «Tor 19.00».
  const now = new Date(2026, 11, 26, 14, 0);
  const e3 = experienceById("e3")!;

  it("lands on the experience's own weekday, on or before the day", () => {
    const d = pastSessionStart(e3, 13, now);
    expect(d.getDay()).toBe(4);
    expect(d.getTime()).toBeLessThanOrEqual(
      new Date(2026, 11, 13, 14, 0).getTime(),
    );
    expect(d.getHours()).toBe(19);
  });

  it("steps back by the experience's own rhythm", () => {
    const monthly = {
      ...e3,
      repeat: "Månedlig" as const,
      firstDate: undefined,
    };
    const next = sessionsFor(monthly, now, 1)[0]!.start;
    const d = pastSessionStart(monthly, 20, now);
    const gap = Math.round((next.getTime() - d.getTime()) / 86_400_000);
    expect(gap % 28).toBe(0);
    expect(d.getTime()).toBeLessThanOrEqual(
      new Date(2026, 11, 6, 14, 0).getTime(),
    );
    // A one-off never gets a weekly date: only its own time, or the day.
    const once = { ...e3, repeat: "Gjentas ikke" as const };
    const day = new Date(2026, 11, 13, 14, 0);
    expect(pastSessionStart(once, 13, now).getTime()).toBe(day.getTime());
  });

  it("reads as a dated label, never «I dag» or «I morgen»", () => {
    const label = pastSessionLabel(e3, 13, now);
    expect(label).toMatch(/^tor\. \d+\. des\. 19\.00$/);
  });
});
