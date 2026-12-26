// Confirmations after an action (Norwegian, product voice). Founder decision
// 2026-11-06: the app reads as a finished product, so actions confirm like
// one (no demo markers). One source so the same action is worded the same way
// everywhere. BLOCKED_CONTRACT_GAP: no backend is wired; these confirm the
// local action only. Payments stay structure-only (no card data, no charges).
import type { ToastInput } from "@/components/Toast";

// Done: the green tick disc (Toast `tone`, state audit 2026-12-26).
const ok = "success" as const;

export const confirmToast = {
  profileSaved: { title: "Profilen er oppdatert", tone: ok },
  // Stories (user 2026-12-18): shared for 24 hours, kept when pinned.
  storyPosted: { title: "Historien er delt", tone: ok },
  storyDeleted: { title: "Historien er slettet", icon: "trash-outline" },
  storyPinned: { title: "Festet til høydepunktet", icon: "bookmark-outline" },
  preferencesSaved: { title: "Preferansene er lagret", tone: ok },
  privacyChecked: { title: "Personvernsjekken er ferdig", tone: ok },
  accountSaved: { title: "Kontoinformasjonen er oppdatert", tone: ok },
  passwordChanged: { title: "Passordet er endret", tone: ok },
  sessionSignedOut: { title: "Enheten er logget ut", tone: ok },
  otherSessionsSignedOut: { title: "Andre enheter er logget ut", tone: ok },
  chatCreated: { title: "Chatten er opprettet", icon: "chatbubbles-outline" },
  exportRequested: { title: "Eksporten er bestilt", icon: "download-outline" },
  // No reply time or promise (0463): nothing specifies when support answers.
  supportCreated: { title: "Supportsaken er opprettet", tone: ok },
  accountDeleted: { title: "Kontoen er slettet", tone: ok },
  reviewSent: { title: "Takk for anmeldelsen", icon: "star-outline" },
  ratingSent: { title: "Takk for vurderingen", icon: "star-outline" },
  feedbackSent: { title: "Takk for tilbakemeldingen", tone: ok },
  reportSent: { title: "Takk, rapporten er sendt", tone: ok },
  notificationDeleted: { title: "Varselet er slettet", icon: "trash-outline" },
  notificationHidden: { title: "Varselet er skjult", icon: "eye-off-outline" },
  // Avslå on a Varsler invite. BLOCKED_CONTRACT_GAP: declines the invite on
  // this phone only; nobody is told.
  inviteDeclined: {
    title: "Invitasjonen er avslått",
    icon: "close-circle-outline",
  },
  linkCopied: { title: "Lenken er kopiert", icon: "copy-outline" },
  textCopied: { title: "Teksten er kopiert", icon: "copy-outline" },
  sharedInMessage: { title: "Delt i en melding", icon: "paper-plane-outline" },
  reminderSent: {
    title: "Påminnelsen er sendt",
    icon: "notifications-outline",
  },
  spotTaken: { title: "Plassen er din", tone: ok },
  spotPassed: { title: "Plassen er gitt videre", tone: ok },
  requestSent: { title: "Forespørselen er sendt", icon: "paper-plane-outline" },
  creatorApplied: { title: "Søknaden er sendt", icon: "paper-plane-outline" },
  counterSent: { title: "Mottilbudet er sendt", icon: "paper-plane-outline" },
  offerAccepted: { title: "Tilbudet er godtatt", tone: ok },
  offerDeclined: { title: "Tilbudet er avslått", tone: ok },
  contractSigned: { title: "Kontrakten er signert", tone: ok },
  listingPublished: { title: "Annonsen er publisert", tone: ok },
  listingSaved: { title: "Endringene er lagret", tone: ok },
  complaintSent: { title: "Klagen er sendt", tone: ok },
  inviteShared: { title: "Invitasjonen er delt", icon: "paper-plane-outline" },
  twoFactorOn: {
    title: "Totrinnsbekreftelse er slått på",
    icon: "shield-checkmark-outline",
  },
  twoFactorOff: {
    title: "Totrinnsbekreftelse er slått av",
    icon: "shield-outline",
  },
  photoAdded: { title: "Profilbildet er lagt til", icon: "camera-outline" },
  photoUnavailable: {
    title: "Fikk ikke åpnet bildene",
    icon: "camera-outline",
  },
  locationAdded: { title: "Lokasjonen er lagt til", icon: "location-outline" },
  muted: { title: "Chatten er dempet", icon: "notifications-off-outline" },
  unmuted: {
    title: "Chatten er ikke lenger dempet",
    icon: "notifications-outline",
  },
  joinedChat: { title: "Du er med i samtalen", icon: "chatbubbles-outline" },
  joinedGroup: { title: "Du er med i gruppen", icon: "people-outline" },
  followed: { title: "Du følger nå", tone: ok },
  messageSent: { title: "Meldingen er sendt", icon: "paper-plane-outline" },
  saved: { title: "Lagret", tone: ok },
} satisfies Record<string, ToastInput>;

export function blockedToast(name: string, undo?: () => void): ToastInput {
  return {
    title: `${name} er blokkert`,
    tone: ok,
    ...(undo ? { action: { label: "Angre", onPress: undo } } : {}),
  };
}

/** Varsler's «…» Fjern følger (user 2026-11-27). */
export function followerRemovedToast(name: string): ToastInput {
  return { title: `${name} er fjernet som følger`, tone: ok };
}
