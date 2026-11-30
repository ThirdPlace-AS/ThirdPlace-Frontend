import { Image, type ImageRef } from "expo-image";
import type { ImageSourcePropType } from "react-native";

import { swipeImage } from "@/fixtures/images";

// Welcome's full-bleed photo, decoded before Welcome shows (0646). The splash
// (app/index.tsx) starts the load and hands over once it is done (or after
// WELCOME_PHOTO_WAIT_MS, so a slow or failed decode never holds the app), and
// Welcome draws the decoded image. Without this, Welcome could fade in over
// its dark backdrop and the photo popped in a moment later (seen on a cold
// start on the emulator).
const SOURCE = swipeImage("e1-1");
export const WELCOME_PHOTO_WAIT_MS = 1000;

let loaded: ImageRef | null = null;
let pending: Promise<void> | null = null;

/** Starts the decode once; resolves when it is done, failed or not. */
export function preloadWelcomePhoto(): Promise<void> {
  if (!pending) {
    pending = (async () => {
      try {
        loaded = await Image.loadAsync(SOURCE as number);
      } catch {
        // The view loads it itself.
      }
    })();
  }
  return pending;
}

/** The decoded image once it is ready, else the bundled file. */
export function welcomePhoto(): ImageRef | ImageSourcePropType {
  return loaded ?? SOURCE;
}

/** The bundled file, for the blurred preview lookup. */
export const WELCOME_PHOTO_SOURCE = SOURCE;
