import { Image, type ImageRef } from "expo-image";
import type { ImageSourcePropType } from "react-native";

import { swipeImage } from "@/fixtures/images";

// Welcome's full-bleed photo, decoded before Welcome shows (0648, 0649). The
// root layout starts the decode as the app's code loads, ahead of its font
// gate; the splash (app/index.tsx) hands over once it is done (or after
// WELCOME_PHOTO_WAIT_MS, so a slow or failed decode never holds the app), and
// Welcome draws the decoded image. Without this, Welcome could fade in over
// its dark backdrop and the photo popped in a moment later (seen on a cold
// start on the emulator). The decoded image is a full-screen bitmap, so it is
// let go once Welcome closes, or at once when the app opened elsewhere (a
// deep link) and Welcome never showed.
const SOURCE = swipeImage("e1-1");
export const WELCOME_PHOTO_WAIT_MS = 1000;

let loaded: ImageRef | null = null;
let pending: Promise<void> | null = null;
let shown = false;
let dropped = false;

/** Starts the decode once; resolves when it is done, failed or not. */
export function preloadWelcomePhoto(): Promise<void> {
  if (!pending) {
    pending = (async () => {
      try {
        const ref = await Image.loadAsync(SOURCE as number);
        if (!dropped) loaded = ref;
      } catch {
        // The view loads it itself.
      }
    })();
  }
  return pending;
}

/** The decoded image once it is ready, else the bundled file. */
export function welcomePhoto(): ImageRef | ImageSourcePropType {
  shown = true;
  return loaded ?? SOURCE;
}

/** Welcome is gone (on to the map or the app): let the decoded photo go.
 * A later Welcome (after logging out) loads the bundled file itself. */
export function forgetWelcomePhoto() {
  loaded = null;
}

/** The app opened on another screen (a deep link) before Welcome showed:
 * the decode is not needed. Called by the root layout on each route. */
export function welcomePhotoRoute(pathname: string) {
  if (shown || dropped || pathname === "/" || pathname === "/welcome") return;
  dropped = true;
  loaded = null;
}

/** The bundled file, for the blurred preview lookup. */
export const WELCOME_PHOTO_SOURCE = SOURCE;
