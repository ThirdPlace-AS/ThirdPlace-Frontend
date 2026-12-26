import { createStore, useStore } from "zustand";

// «Send klage» on the suspended-account page (controls review 2026-12-24
// item 29): the complaint is written on the support form, and once it is sent
// the page's button reads «Klage sendt» and is off, so it cannot be sent
// again by a second tap. In memory like the other demo stores.
// BLOCKED_CONTRACT_GAP: no support backend; nothing is sent, and no review
// or reply time is promised.

const store = createStore(() => ({ sent: false }));
const selectSent = (s: { sent: boolean }) => s.sent;

/** The support form sent the complaint. */
export function markComplaintSent(): void {
  store.setState({ sent: true });
}

export function useComplaintSent(): boolean {
  return useStore(store, selectSent);
}

/** Sign-out and tests. */
export function resetComplaint(): void {
  store.setState({ sent: false });
}
