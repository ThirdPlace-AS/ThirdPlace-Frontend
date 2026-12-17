// Legg til's saved draft (Add critique 2026-12-16, slice 8): leaving an
// unfinished listing threw everything away. The spec has a draft state for
// experiences (DRAFT → SUBMITTED → UNDER_REVIEW → PUBLISHED) and keeps an
// add-place draft when review fails, so the wizard can keep one.
// In memory only: nothing about the account or its content is stored on the
// device (CLAUDE.md), so it lasts until the app closes. One draft at a time;
// saving another replaces it. BLOCKED_CONTRACT_GAP: no drafts endpoint.
import { useSyncExternalStore } from "react";

import type { AddDraft } from "./types";

let saved: AddDraft | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function saveAddDraft(draft: AddDraft) {
  saved = draft;
  emit();
}

/** Takes the draft out to open it in the wizard. */
export function takeAddDraft(): AddDraft | null {
  const d = saved;
  saved = null;
  emit();
  return d;
}

export function clearAddDraft() {
  if (!saved) return;
  saved = null;
  emit();
}

export function useAddDraft(): AddDraft | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => saved,
    () => saved,
  );
}
