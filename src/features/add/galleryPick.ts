// Several photos at once from the phone's photo picker (controls review
// 2026-12-24, item 64: «Fra telefonen» took one photo per trip to the picker).
// expo-image-picker's multiple selection, kept in the order they were
// tapped; `limit` caps it where a surface has a fixed number of slots (none
// has today, so callers pass nothing and the picker's own limit applies).
// Loaded lazily and guarded like src/lib/photoPicker.ts: a build without
// the native side falls back to that file's one-photo pick, which says
// "unavailable" where there is none. The files stay on the phone
// (BLOCKED_CONTRACT_GAP: no media upload).
import { Platform } from "react-native";

import { pickGalleryPhoto } from "@/lib/photoPicker";

export type GalleryPick =
  | { status: "picked"; uris: string[] }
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

/** Opens the photo picker for several photos (at most `limit` when given).
 *  Never throws. */
export async function pickGalleryPhotos(limit?: number): Promise<GalleryPick> {
  const max = limit === undefined ? 0 : Math.max(1, Math.floor(limit));
  const picker = loadPicker();
  if (!picker || max === 1) {
    const one = await pickGalleryPhoto();
    return one.status === "picked"
      ? { status: "picked", uris: [one.uri] }
      : one;
  }
  try {
    const result = await picker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      // 0 = no cap of our own.
      selectionLimit: max,
      orderedSelection: true,
      quality: 0.8,
    });
    const uris = result.canceled
      ? []
      : (result.assets ?? []).map((a) => a.uri).filter((u): u is string => !!u);
    const kept = max > 0 ? uris.slice(0, max) : uris;
    return kept.length > 0
      ? { status: "picked", uris: kept }
      : { status: "cancelled" };
  } catch {
    return { status: "unavailable" };
  }
}
