// Onboarding's «Nesten i mål» asks the phone for what its switches name
// (onboarding review 2026-11-29, 0639: «Gi tillatelser» asked nothing).
// Posisjon through expo-location (the same ask as the map's Posisjon
// button), Varsler through expo-notifications (src/lib/reminders.ts). Each
// is asked only while its switch is on; a no is kept by the OS and can be
// changed in the phone's settings, and the features ask again in context
// where the OS still allows it (founder answer #6). Never throws.
import { askNotificationPermission } from "@/lib/reminders";

export type AskResult = "granted" | "denied" | "unavailable";

export async function askLocationPermission(): Promise<AskResult> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Location = require("expo-location") as typeof import("expo-location");
    const perm = await Location.requestForegroundPermissionsAsync();
    return perm.status === "granted" ? "granted" : "denied";
  } catch {
    // No native module (web, an old dev client): never guess.
    return "unavailable";
  }
}

/** Asks for each permission whose switch is on, one after the other. */
export async function askOnboardingPermissions(on: {
  location: boolean;
  notifications: boolean;
}): Promise<void> {
  if (on.location) await askLocationPermission();
  if (on.notifications) await askNotificationPermission();
}
