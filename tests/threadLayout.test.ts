// Thread density (design audit 2026-12-25, walk 4 item 20): time lines
// between runs instead of a time on every bubble; a sender's name once at
// the top of a run and their face by its last bubble.
import { chatTimeLabel, threadRows } from "@/features/chat/threadLayout";
import { messagesForChat } from "@/fixtures";

const m = (author: string, time: string, mine = false) => ({
  author,
  time,
  mine,
});

// The fixtures' clock times count as today only once the clock has passed
// them; read the thread late in the evening unless a test says otherwise.
beforeAll(() => jest.useFakeTimers({ now: new Date(2026, 11, 26, 23, 0) }));
afterAll(() => jest.useRealTimers());

describe("threadRows", () => {
  it("puts a clock later than now on yesterday (emulator walk 2026-12-26)", () => {
    const four = new Date(2026, 11, 26, 16, 0);
    const rows = threadRows(
      [m("Sofie", "17.30"), m("Jonas", "17.42"), m("Du", "15.58", true)],
      true,
      [],
      four,
    );
    expect(rows.map((r) => r.timeLine)).toEqual([
      "I går 17.30",
      null,
      "I dag 15.58",
    ]);
    expect(chatTimeLabel("18.42", four)).toBe("I går");
    expect(chatTimeLabel("09.12", four)).toBe("09.12");
    expect(chatTimeLabel("Man", four)).toBe("Man");
  });

  it("opens the thread with a time line and names a run once", () => {
    const rows = threadRows(
      [m("Sofie", "17.30"), m("Sofie", "17.32"), m("Jonas", "17.33")],
      true,
    );
    expect(rows.map((r) => r.timeLine)).toEqual(["I dag 17.30", null, null]);
    expect(rows.map((r) => r.showName)).toEqual([true, false, true]);
    expect(rows.map((r) => r.showFace)).toEqual([false, true, true]);
    expect(rows.map((r) => r.tight)).toEqual([false, true, false]);
  });

  it("adds a time line after a long pause and on a new day", () => {
    const rows = threadRows(
      [m("Sofie", "I går"), m("Sofie", "I går"), m("Sofie", "09.10")],
      true,
    );
    expect(rows.map((r) => r.timeLine)).toEqual(["I går", null, "I dag 09.10"]);
    // A time line splits the run: the name shows again under it.
    expect(rows.map((r) => r.showName)).toEqual([true, false, true]);
    const later = threadRows([m("A", "17.30"), m("A", "17.50")], true);
    expect(later.map((r) => r.timeLine)).toEqual(["I dag 17.30", "17.50"]);
  });

  // Emulator check 2026-12-25: «Nye meldinger» fell inside Jonas's run in
  // Morgenkaffe and left the bubble under it with no name.
  it("a line over a message («Nye meldinger») starts a new run there", () => {
    const msgs = [
      { id: "a", ...m("Jonas", "17.40") },
      { id: "b", ...m("Jonas", "17.42") },
    ];
    expect(threadRows(msgs, true).map((r) => r.tight)).toEqual([false, true]);
    const rows = threadRows(msgs, true, ["b", null]);
    expect(rows.map((r) => r.showName)).toEqual([true, true]);
    expect(rows.map((r) => r.showFace)).toEqual([true, true]);
    expect(rows.map((r) => r.tight)).toEqual([false, false]);
  });

  it("starts a new run after a few minutes without a time line", () => {
    const rows = threadRows([m("A", "17.30"), m("A", "17.40")], true);
    expect(rows[1]?.timeLine).toBeNull();
    expect(rows[1]?.showName).toBe(true);
    expect(rows[0]?.showFace).toBe(true);
  });

  it("shows no names or faces in a direct message or on your own lines", () => {
    const dm = threadRows([m("Sofie", "17.30"), m("Du", "17.31", true)], false);
    expect(dm.every((r) => !r.showName && !r.showFace)).toBe(true);
    const mine = threadRows(
      [m("Du", "17.30", true), m("Du", "17.31", true)],
      true,
    );
    expect(mine.map((r) => r.showName)).toEqual([false, false]);
    expect(mine.map((r) => r.tight)).toEqual([false, true]);
  });

  it("gives every fixture thread one opening time line", () => {
    const rows = threadRows(messagesForChat("c1"), true);
    expect(rows[0]?.timeLine).toBeTruthy();
  });
});
