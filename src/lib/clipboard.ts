import { Platform, Share } from "react-native";

import { showToast, showToastAfterSheet } from "@/components/Toast";
import { confirmToast } from "@/copy";
import { presentation } from "@/theme";

// «Kopier lenke» (HIG review PAGES-02 / CREATE-08, 0835): the toast used to
// say the link was copied while nothing was. expo-clipboard is a native
// module, so a dev client built before it has none: then the system share
// sheet opens with the link (it has its own Copy), and no toast claims a
// copy that did not happen.

type ClipboardModule = typeof import("expo-clipboard");
let mod: ClipboardModule | null | undefined;

function loadClipboard(): ClipboardModule | null {
  if (mod !== undefined) return mod;
  if (Platform.OS !== "web") {
    // Requiring an Expo package whose native module is missing throws from
    // a module factory, which the dev client shows as a red screen even
    // inside try (see reminders.ts), so check the registry first.
    const native = (
      globalThis as { expo?: { modules?: Record<string, unknown> } }
    ).expo?.modules;
    if (!native?.ExpoClipboard) return (mod = null);
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const m = require("expo-clipboard") as ClipboardModule;
    mod = typeof m?.setStringAsync === "function" ? m : null;
  } catch {
    mod = null;
  }
  return mod;
}

/** Whether this build can copy (a dev client built before expo-clipboard
 *  cannot), so a «Kopier» shows only where it works. */
export function canCopy(): boolean {
  return loadClipboard() !== null;
}

/** Puts `text` on the clipboard; false when it could not. */
export async function copyText(text: string): Promise<boolean> {
  const c = loadClipboard();
  if (!c) return false;
  try {
    return await c.setStringAsync(text);
  } catch {
    return false;
  }
}

/** Copies a link and says so; without a clipboard, offers the system share
 *  sheet instead. `afterSheet`: called as a sheet closes, so the toast waits
 *  for it (Toast renders under Modals). */
export async function copyLink(link: string, afterSheet = false) {
  if (await copyText(link)) {
    if (afterSheet) showToastAfterSheet(confirmToast.linkCopied);
    else showToast(confirmToast.linkCopied);
    return;
  }
  // The share sheet waits for a closing sheet too (one Modal at a time).
  if (afterSheet)
    setTimeout(() => void Share.share({ message: link }), SHARE_AFTER_SHEET_MS);
  else void Share.share({ message: link });
}

/** Longer than a Sheet's 200 ms exit. */
const SHARE_AFTER_SHEET_MS = presentation.afterExit;
