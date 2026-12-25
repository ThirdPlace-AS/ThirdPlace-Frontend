// Confirmations after an action (Norwegian, product voice). Founder decision
// 2026-11-06: the app reads as a finished product, so actions confirm like
// one (no demo markers). One source so the same action is worded the same way
// everywhere. BLOCKED_CONTRACT_GAP: no backend is wired; these confirm the
// local action only. Payments stay structure-only (no card data, no charges).
import type { ToastInput } from "@/components/Toast";

const ok = "checkmark-circle-outline" as const;

export const confirmToast = {
  profileSaved: { title: "Profilen er oppdatert", icon: ok },
  // Stories (user 2026-12-18): shared for 24 hours, kept when pinned.
  storyPosted: { title: "Historien er delt", icon: ok },
  storyDeleted: { title: "Historien er slettet", icon: "trash-outline" },
  storyPinned: { title: "Festet til høydepunktet", icon: "bookmark-outline" },
  preferencesSaved: { title: "Preferansene er lagret", icon: ok },
  privacyChecked: { title: "Personvernsjekken er ferdig", icon: ok },
  accountSaved: { title: "Kontoinformasjonen er oppdatert", icon: ok },
  passwordChanged: { title: "Passordet er endret", icon: ok },
  sessionSignedOut: { title: "Enheten er logget ut", icon: ok },
  otherSessionsSignedOut: { title: "Andre enheter er logget ut", icon: ok },
  chatCreated: { title: "Chatten er opprettet", icon: "chatbubbles-outline" },
  exportRequested: { title: "Eksporten er bestilt", icon: "download-outline" },
  // No reply time or promise (0463): nothing specifies when support answers.
  supportCreated: { title: "Supportsaken er opprettet", icon: ok },
  accountDeleted: { title: "Kontoen er slettet", icon: ok },
  reviewSent: { title: "Takk for anmeldelsen", icon: "star-outline" },
  ratingSent: { title: "Takk for vurderingen", icon: "star-outline" },
  feedbackSent: { title: "Takk for tilbakemeldingen", icon: ok },
  reportSent: { title: "Takk, rapporten er sendt", icon: ok },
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
  spotTaken: { title: "Plassen er din", icon: ok },
  spotPassed: { title: "Plassen er gitt videre", icon: ok },
  requestSent: { title: "Forespørselen er sendt", icon: "paper-plane-outline" },
  creatorApplied: { title: "Søknaden er sendt", icon: "paper-plane-outline" },
  counterSent: { title: "Mottilbudet er sendt", icon: "paper-plane-outline" },
  offerAccepted: { title: "Tilbudet er godtatt", icon: ok },
  offerDeclined: { title: "Tilbudet er avslått", icon: ok },
  contractSigned: { title: "Kontrakten er signert", icon: ok },
  listingPublished: { title: "Listingen er publisert", icon: ok },
  listingSaved: { title: "Endringene er lagret", icon: ok },
  complaintSent: { title: "Klagen er sendt", icon: ok },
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
  followed: { title: "Du følger nå", icon: ok },
  messageSent: { title: "Meldingen er sendt", icon: "paper-plane-outline" },
  saved: { title: "Lagret", icon: ok },
} satisfies Record<string, ToastInput>;

export function blockedToast(name: string, undo?: () => void): ToastInput {
  return {
    title: `${name} er blokkert`,
    icon: ok,
    ...(undo ? { action: { label: "Angre", onPress: undo } } : {}),
  };
}

/** Varsler's «…» Fjern følger (user 2026-11-27). */
export function followerRemovedToast(name: string): ToastInput {
  return { title: `${name} er fjernet som følger`, icon: ok };
}
