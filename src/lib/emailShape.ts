// One check for the shape of an e-mail address, shared by Lag kontoen din,
// Logg inn, Glemt passord and the business sign-up (whole-app review
// 2026-12-19, onboarding/auth #2 and #6). BLOCKED_CONTRACT_GAP: only the
// shape is checked on the device; whether the address exists is the
// server's answer, which cannot happen yet.

export const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const EMAIL_EMPTY = "Skriv inn e-postadressen din."; // [F]
export const EMAIL_BAD = "Skriv en gyldig e-postadresse, som navn@epost.no."; // [F]

export const isEmailShape = (v: string) => EMAIL_SHAPE.test(v.trim());

/** The error line for an address, or "" when it is fine. `submitted`: an
 *  empty field only counts as an error once the button was pressed. */
export function emailError(v: string, submitted: boolean): string {
  const t = v.trim();
  if (!t) return submitted ? EMAIL_EMPTY : "";
  return EMAIL_SHAPE.test(t) ? "" : EMAIL_BAD;
}
