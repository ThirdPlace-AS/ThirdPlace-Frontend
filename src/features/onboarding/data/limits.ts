// Plain UI length caps for the onboarding's text fields (0752): sized to what
// each field shows, not product rules. The birthday boxes cap themselves
// (2/2/4 digits, a paste spills into the next box) and the code page takes
// its code's length.

/** A search on Område, Interesser, Språk and Nasjonalitet: longer than any
 *  area, interest, language or country name in the lists. */
export const SEARCH_MAX = 40;
/** Om deg / Bio: about three lines, as Om deg shows it (onboarding and
 *  Rediger profil, 0870). */
export const BIO_MAX = 160;
/** Navn: a full name on one line of the field. */
export const NAME_MAX = 60;
/** E-postadresse: the longest address mail allows (RFC 5321). */
export const EMAIL_MAX = 254;
/** Passord: room for a long passphrase from a password manager. */
export const PASSWORD_MAX = 128;
