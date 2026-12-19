// «Minn meg på det» (founder 2026-11-29, D4; founder answer #6 2026-11-19;
// onboarding report R3): after joining, the person can ask for reminders a
// day before and an hour before the time they joined. Real notifications
// scheduled on this phone by the OS (expo-notifications, local only: no
// push server, nothing sent anywhere). The OS permission is asked here, in
// context, never in onboarding.
//
// The OS's own list of scheduled notifications is the only record: each
// reminder carries its join's key and experience id, so a second tap finds
// it (no duplicates, also after a reload), leaving the experience cancels
// it (useExperienceJoin) and Logg ut cancels them all (signOut).
//
// Loaded lazily and guarded (src/lib/addToCalendar.ts): a dev client built
// before this module has no native side, and then this reports
// "unavailable" instead of crashing.
import { Platform } from "react-native";

export type ReminderResult =
  | "set"
  | "already"
  | "denied"
  | "none"
  | "unavailable";

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const CHANNEL = "reminders";

/** The reminder times still ahead of `now`: a day before and an hour before
 *  `start`. Empty when even the hour-before has passed. */
export function reminderTimes(start: Date, now: Date = new Date()) {
  return [
    { at: new Date(start.getTime() - DAY_MS), label: "i morgen" },
    { at: new Date(start.getTime() - HOUR_MS), label: "om en time" },
  ].filter((r) => r.at.getTime() > now.getTime());
}

type NotificationsModule = typeof import("expo-notifications");
let mod: NotificationsModule | null | undefined;

function loadNotifications(): NotificationsModule | null {
  if (mod !== undefined) return mod;
  if (Platform.OS === "web") return (mod = null);
  // Expo registers its native modules on globalThis.expo.modules (what
  // requireOptionalNativeModule reads). Without them, requiring the package
  // throws from a module factory, which the dev client shows as a red
  // screen even inside try (emulator, 0635).
  const native = (
    globalThis as { expo?: { modules?: Record<string, unknown> } }
  ).expo?.modules;
  if (!native?.ExpoNotificationScheduler || !native.ExpoPushTokenManager)
    return (mod = null);
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const m = require("expo-notifications") as NotificationsModule;
    mod = typeof m?.scheduleNotificationAsync === "function" ? m : null;
    // Shown while the app is open too (a reminder is the point).
    mod?.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch {
    mod = null;
  }
  return mod;
}

type ReminderData = { reminderKey?: unknown; experienceId?: unknown };

async function ours(n: NotificationsModule) {
  const all = await n.getAllScheduledNotificationsAsync();
  return all.filter(
    (r) =>
      typeof (r.content.data as ReminderData | undefined)?.reminderKey ===
      "string",
  );
}

async function ensureChannel(n: NotificationsModule) {
  if (Platform.OS === "android") {
    // Android 13+ asks only once a channel exists.
    await n.setNotificationChannelAsync(CHANNEL, {
      name: "Påminnelser",
      importance: n.AndroidImportance.HIGH,
    });
  }
}

async function ensurePermission(n: NotificationsModule): Promise<boolean> {
  await ensureChannel(n);
  const current = await n.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await n.requestPermissionsAsync()).granted;
}

/** Onboarding's «Nesten i mål» (0639): ask for notifications when its
 *  Varsler switch is on. Never throws. */
export async function askNotificationPermission(): Promise<
  "granted" | "denied" | "unavailable"
> {
  const n = loadNotifications();
  if (!n) return "unavailable";
  try {
    return (await ensurePermission(n)) ? "granted" : "denied";
  } catch {
    return "unavailable";
  }
}

/** What the phone allows ThirdPlace's notifications: on, not asked yet (or
 *  askable again), turned off for good (only the phone's settings can turn
 *  them back on), or no notification module. */
export type NotificationPermission =
  | "granted"
  | "ask"
  | "blocked"
  | "unavailable";

/** Reads the phone's notification permission without asking (no prompt, no
 *  channel made), for Innstillinger → Varsler (HIG review ACCOUNT-08,
 *  0848). Never throws. */
export async function readNotificationPermission(): Promise<NotificationPermission> {
  const n = loadNotifications();
  if (!n) return "unavailable";
  try {
    const p = await n.getPermissionsAsync();
    if (p.granted) return "granted";
    return p.canAskAgain ? "ask" : "blocked";
  } catch {
    return "unavailable";
  }
}

/** Asks the OS once (in context), then schedules the reminders still ahead
 *  for one joined time. Resolves with what happened; never throws. */
export async function setReminders({
  key,
  experienceId,
  title,
  start,
  now = new Date(),
}: {
  /** One joined time: `${experienceId}:${sessionId}`. */
  key: string;
  experienceId: string;
  title: string;
  start: Date;
  now?: Date;
}): Promise<ReminderResult> {
  const times = reminderTimes(start, now);
  if (times.length === 0) return "none";
  const n = loadNotifications();
  if (!n) return "unavailable";
  try {
    const existing = await ours(n);
    if (
      existing.some((r) => (r.content.data as ReminderData).reminderKey === key)
    )
      return "already";
    if (!(await ensurePermission(n))) return "denied";
    for (const t of times) {
      await n.scheduleNotificationAsync({
        content: {
          title,
          body: `Det starter ${t.label}.`,
          data: { reminderKey: key, experienceId },
        },
        trigger: {
          type: n.SchedulableTriggerInputTypes.DATE,
          date: t.at,
          channelId: CHANNEL,
        },
      });
    }
    return "set";
  } catch {
    return "unavailable";
  }
}

/** Cancels the reminders for one experience (left it), or all of them
 *  (Logg ut). Never throws; does nothing without the native module. */
export async function cancelReminders(experienceId?: string): Promise<void> {
  const n = loadNotifications();
  if (!n) return;
  try {
    for (const r of await ours(n)) {
      const data = r.content.data as ReminderData;
      if (experienceId === undefined || data.experienceId === experienceId)
        await n.cancelScheduledNotificationAsync(r.identifier);
    }
  } catch {
    // Nothing to undo: the OS keeps what it had.
  }
}
