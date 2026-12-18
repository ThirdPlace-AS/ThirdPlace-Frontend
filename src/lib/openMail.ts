// «Åpne e-post» on «Sjekk innboksen» (onboarding spec §2.24 round 26): open
// the phone's mail app at its inbox, never a new message. iOS has the
// `message:` link; Android starts the mail app through an intent
// (ACTION_MAIN + CATEGORY_APP_EMAIL) with expo-intent-launcher (user
// 2026-12-09, F36 (5)). The native module is loaded lazily and guarded, so an
// older dev client without it simply has no button.
import { Linking, Platform } from "react-native";

let Launcher: typeof import("expo-intent-launcher") | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Launcher = require("expo-intent-launcher");
} catch {
  Launcher = null;
}

const IOS_MAIL = "message:";
const ACTION_MAIN = "android.intent.action.MAIN";
const CATEGORY_APP_EMAIL = "android.intent.category.APP_EMAIL";
const FLAG_ACTIVITY_NEW_TASK = 0x10000000;

/** Whether a mail app can be opened here (the button is left out if not). */
export async function canOpenMail(): Promise<boolean> {
  if (Platform.OS === "ios") {
    return Linking.canOpenURL(IOS_MAIL).catch(() => false);
  }
  return Platform.OS === "android" && Launcher !== null;
}

/** Opens the mail app; false when no app answered. */
export async function openMail(): Promise<boolean> {
  try {
    if (Platform.OS === "ios") {
      await Linking.openURL(IOS_MAIL);
      return true;
    }
    if (Platform.OS === "android" && Launcher) {
      await Launcher.startActivityAsync(ACTION_MAIN, {
        category: CATEGORY_APP_EMAIL,
        flags: FLAG_ACTIVITY_NEW_TASK,
      });
      return true;
    }
  } catch {
    // No mail app took the intent.
  }
  return false;
}
