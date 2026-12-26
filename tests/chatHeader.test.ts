// The line under a chat's name (info walk B6): when and where for an
// experience chat, how many for a group, nothing for a direct message, and
// never the access word («Åpen» stays in Chat-info).
import { describe, expect, it } from "@jest/globals";

import { chats, experienceById, placeById } from "@/fixtures";
import { chatHeaderLine } from "@/features/chat/chatHeader";
import { whenLabel } from "@/lib/whenLabel";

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
