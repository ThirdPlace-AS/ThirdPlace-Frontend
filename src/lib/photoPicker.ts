// Picking a profile photo from the phone (onboarding review 2026-11-29,
// 0639): the system photo picker (expo-image-picker; on Android 13+ the
// OS photo picker, which needs no permission). The tap used to attach a
// bundled stock portrait the person never chose. The picked file stays on
// the phone and in this session's memory; nothing is uploaded
// (BLOCKED_CONTRACT_GAP: no media upload contract).
//
// Loaded lazily and guarded like src/lib/reminders.ts: a dev client built
// before this module has no native side, and then this says "unavailable"
// instead of crashing.
import { Platform } from "react-native";

export type PhotoPick =
  | { status: "picked"; uri: string }
  | { status: "cancelled" }
  | { status: "unavailable" };

type PickerModule = typeof import("expo-image-picker");
let mod: PickerModule | null | undefined;

function loadPicker(): PickerModule | null {
  if (mod !== undefined) return mod;
  if (Platform.OS === "web") return (mod = null);
  const native = (
    globalThis as { expo?: { modules?: Record<string, unknown> } }
  ).expo?.modules;
  if (!native?.ExponentImagePicker) return (mod = null);
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const m = require("expo-image-picker") as PickerModule;
    mod = typeof m?.launchImageLibraryAsync === "function" ? m : null;
  } catch {
    mod = null;
  }
  return mod;
}

/** Opens the phone's photo picker for one square photo. Never throws. */
export function pickProfilePhoto(): Promise<PhotoPick> {
  return pick(true);
}

/** One photo as it is, for an experience's gallery (A3, Legg til). */
export function pickGalleryPhoto(): Promise<PhotoPick> {
  return pick(false);
}

async function pick(square: boolean): Promise<PhotoPick> {
  const picker = loadPicker();
  if (!picker) return { status: "unavailable" };
  try {
    const result = await picker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      ...(square
        ? { allowsEditing: true, aspect: [1, 1] as [number, number] }
        : {}),
      quality: 0.8,
    });
    const uri = result.canceled ? undefined : result.assets?.[0]?.uri;
    return uri ? { status: "picked", uri } : { status: "cancelled" };
  } catch {
    return { status: "unavailable" };
  }
}

export type StoryPick =
  | { status: "picked"; kind: "photo" | "video"; uri: string }
  | { status: "cancelled" }
  | { status: "unavailable" };

/** A photo or, where this build can play one (expo-video), a video for a
 *  story (user 2026-12-18). Stays on the phone like the other picks. */
export async function pickStoryMedia(): Promise<StoryPick> {
  const picker = loadPicker();
  if (!picker) return { status: "unavailable" };
  try {
    const result = await picker.launchImageLibraryAsync({
      mediaTypes: canPlayVideo() ? ["images", "videos"] : ["images"],
      quality: 0.8,
    });
    const asset = result.canceled ? undefined : result.assets?.[0];
    if (!asset?.uri) return { status: "cancelled" };
    return {
      status: "picked",
      kind: asset.type === "video" ? "video" : "photo",
      uri: asset.uri,
    };
  } catch {
    return { status: "unavailable" };
  }
}

/** Whether this build has the video player's native side (a dev client
 *  built before expo-video has none). */
export function canPlayVideo(): boolean {
  if (Platform.OS === "web") return false;
  const native = (
    globalThis as { expo?: { modules?: Record<string, unknown> } }
  ).expo?.modules;
  return Boolean(native?.ExpoVideo);
}
