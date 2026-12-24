// The address «Glemt passord?» starts with (controls review 2026-12-24, item 99):
// Logg inn hands over what was typed in its e-mail field, Endre passord the
// account's address. Held in memory for the next Glemt passord page only
// (read once, then cleared), never put in the route or on the device.

let pending = "";

/** Logg inn / Endre passord, right before opening Glemt passord. */
export function setForgotEmail(email: string): void {
  pending = email.trim();
}

/** Glemt passord, once as it opens: the address handed over, or "". */
export function takeForgotEmail(): string {
  const v = pending;
  pending = "";
  return v;
}
