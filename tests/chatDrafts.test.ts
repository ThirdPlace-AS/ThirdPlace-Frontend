// HIG review CREATE-04 (0846): a half-written message stays with its chat
// while the app runs, and goes with the account at sign-out.
import { afterEach, describe, expect, it } from "@jest/globals";

import { chatDraft, resetChatDrafts, setChatDraft } from "@/lib/chatDrafts";

afterEach(() => resetChatDrafts());

describe("chat drafts", () => {
  it("keeps one draft per chat", () => {
    setChatDraft("c1", "Hei, kommer du");
    setChatDraft("c2", "Takk!");
    expect(chatDraft("c1")).toBe("Hei, kommer du");
    expect(chatDraft("c2")).toBe("Takk!");
    expect(chatDraft("c3")).toBe("");
  });

  it("drops a draft that turns blank", () => {
    setChatDraft("c1", "Hei");
    setChatDraft("c1", "   ");
    expect(chatDraft("c1")).toBe("");
  });

  it("forgets every draft on reset", () => {
    setChatDraft("c1", "Hei");
    resetChatDrafts();
    expect(chatDraft("c1")).toBe("");
  });
});
