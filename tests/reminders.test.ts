import { beforeEach, describe, expect, it, jest } from "@jest/globals";

// D4 (founder 2026-11-29): reminders a day before and an hour before a
// joined time, scheduled on the phone; the OS permission asked in context.
// The OS list is the only record: no duplicates, cancelled on leave/logout.

type Scheduled = {
  identifier: string;
  content: { data?: Record<string, unknown> };
  trigger: { date: Date };
};
const mockScheduled: Scheduled[] = [];
const mockPermissions = { granted: false, canAskAgain: true };
const mockRequest = jest.fn(async () => ({ granted: true }));
let mockNextId = 0;

jest.mock("expo-notifications", () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => mockPermissions),
  requestPermissionsAsync: () => mockRequest(),
  getAllScheduledNotificationsAsync: jest.fn(async () => [...mockScheduled]),
  scheduleNotificationAsync: jest.fn(
    async (req: {
      content: Scheduled["content"];
      trigger: Scheduled["trigger"];
    }) => {
      const identifier = `n${mockNextId++}`;
      mockScheduled.push({ identifier, ...req });
      return identifier;
    },
  ),
  cancelScheduledNotificationAsync: jest.fn(async (id: string) => {
    const i = mockScheduled.findIndex((s) => s.identifier === id);
    if (i >= 0) mockScheduled.splice(i, 1);
  }),
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { DATE: "date" },
}));

import {
  cancelReminders,
  readNotificationPermission,
  reminderTimes,
  setReminders,
} from "@/lib/reminders";

// The native side the module checks for before it loads expo-notifications
// (added to jest-expo's own registry, not replacing it).
const g = globalThis as { expo?: { modules?: Record<string, unknown> } };
g.expo ??= {};
g.expo.modules ??= {};
g.expo.modules.ExpoNotificationScheduler ??= {};
g.expo.modules.ExpoPushTokenManager ??= {};

const now = new Date("2026-12-01T10:00:00");
const inTwoDays = new Date("2026-12-03T18:00:00");
const inTwoHours = new Date("2026-12-01T12:00:00");
const join = (key = "e1:s1", experienceId = "e1", start = inTwoDays) =>
  setReminders({ key, experienceId, title: "Klatring", start, now });

describe("reminders (D4)", () => {
  beforeEach(() => {
    mockScheduled.length = 0;
    mockRequest.mockClear();
    mockPermissions.granted = false;
    mockPermissions.canAskAgain = true;
  });

  it("reads the permission without asking (Varsler, 0848)", async () => {
    expect(await readNotificationPermission()).toBe("ask");
    mockPermissions.canAskAgain = false;
    expect(await readNotificationPermission()).toBe("blocked");
    mockPermissions.granted = true;
    expect(await readNotificationPermission()).toBe("granted");
    expect(mockRequest).not.toHaveBeenCalled();
  });

  it("keeps only the reminder times still ahead", () => {
    expect(reminderTimes(inTwoDays, now)).toHaveLength(2);
    expect(reminderTimes(inTwoHours, now).map((r) => r.label)).toEqual([
      "om en time",
    ]);
    expect(reminderTimes(new Date("2026-12-01T10:30:00"), now)).toEqual([]);
  });

  it("asks once, then schedules a day before and an hour before", async () => {
    expect(await join()).toBe("set");
    expect(mockRequest).toHaveBeenCalledTimes(1);
    expect(mockScheduled.map((s) => s.trigger.date.getTime())).toEqual([
      inTwoDays.getTime() - 24 * 3600e3,
      inTwoDays.getTime() - 3600e3,
    ]);
  });

  it("does not schedule the same join twice (the OS list is checked)", async () => {
    await join();
    expect(await join()).toBe("already");
    expect(mockScheduled).toHaveLength(2);
  });

  it("schedules nothing when the person says no, or the OS may not ask", async () => {
    mockRequest.mockImplementationOnce(async () => ({ granted: false }));
    expect(await join()).toBe("denied");
    mockPermissions.canAskAgain = false;
    expect(await join()).toBe("denied");
    expect(mockRequest).toHaveBeenCalledTimes(1);
    expect(mockScheduled).toHaveLength(0);
  });

  it("does nothing when every reminder time has passed", async () => {
    expect(await join("e1:s1", "e1", new Date("2026-12-01T10:30:00"))).toBe(
      "none",
    );
    expect(mockRequest).not.toHaveBeenCalled();
  });

  it("cancels one experience's reminders on leave, all on logout", async () => {
    mockPermissions.granted = true;
    await join("e1:s1", "e1");
    await join("e2:s1", "e2");
    await cancelReminders("e1");
    expect(
      mockScheduled.map((s) => s.content.data?.experienceId as string),
    ).toEqual(["e2", "e2"]);
    await cancelReminders();
    expect(mockScheduled).toHaveLength(0);
  });
});
