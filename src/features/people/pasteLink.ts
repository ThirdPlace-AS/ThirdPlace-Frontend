// «Lim inn» for Importer innhold (controls review 2026-12-24, item 75): the
// clipboard's text, read through expo-clipboard. A native module, so loaded
// lazily and guarded like src/lib/clipboard.ts: a build without it shows no
// «Lim inn» (the keyboard's own paste still works).
import { Platform } from "react-native";

type ClipboardModule = typeof import("expo-clipboard");
let mod: ClipboardModule | null | undefined;

function load(): ClipboardModule | null {
  if (mod !== undefined) return mod;
  if (Platform.OS !== "web") {
    const native = (
      globalThis as { expo?: { modules?: Record<string, unknown> } }
    ).expo?.modules;
    if (!native?.ExpoClipboard) return (mod = null);
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const m = require("expo-clipboard") as ClipboardModule;
    mod = typeof m?.getStringAsync === "function" ? m : null;
  } catch {
    mod = null;
  }
  return mod;
}

/** Whether this build can read the clipboard. */
export function canPaste(): boolean {
  return load() !== null;
}

/** The clipboard's text, or "" when there is none or it cannot be read. */
export async function pasteText(): Promise<string> {
  const c = load();
  if (!c) return "";
  try {
    return (await c.getStringAsync()) ?? "";
  } catch {
    return "";
  }
}

/** The link as it will be used: trimmed, with https:// in front of a bare
 *  address («eventbrite.no/e/123»). Null when it is not a web address. */
export function normalizeLink(raw: string): string | null {
  const t = raw.trim();
  if (!t || /\s/.test(t)) return null;
  const withScheme = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  return /^https?:\/\/[^/\s.]+(\.[^/\s.]+)+(\/\S*)?$/i.test(withScheme)
    ? withScheme
    : null;
}
