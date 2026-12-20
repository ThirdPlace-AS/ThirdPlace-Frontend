// Settings search (Phase 18, screen benchmark: iOS Settings' search field).
// Innstillinger's rows are the results; each also lists what its page holds,
// so "større" finds "Større tekst" under Tilgjengelighet and opens that page.
// The labels are the rows and fields on those pages word for word:
// tests/settingsSearch.test.tsx renders each page and checks every one, so a
// renamed row cannot leave a stale result.
export const PAGE_ROWS = {
  Kontoinformasjon: [
    "E-post",
    "Telefon",
    "Passord",
    "Totrinnsbekreftelse",
    "Aldersverifisering",
    "Aktive økter",
    "Logg ut alle andre enheter",
    "Slett konto",
  ],
  Preferanser: [
    "Sosial komfort",
    "Forbruksstil",
    "Energinivå",
    "Gruppestørrelse",
    "Alkohol",
  ],
  Varsler: [
    "Push",
    "Opplevelser",
    "Venteliste",
    "Venner",
    "Chat",
    "Anbefalinger",
    "Stille timer",
    "Ikke forstyrr 23–08",
  ],
  Personvern: [
    "Personvernsjekk",
    "Hvem kan se deg",
    "Synlig på kartet",
    "Offentlig profil",
    "Vis meg som deltaker",
    "Hvem kan finne og kontakte deg",
    "Vis i Utforsk folk",
    "Blokkerte brukere",
    "Datadeling",
    "Del aktivitet med venner",
    "Personalisert innhold",
    "Analytiske data",
    "GDPR: Last ned dine data",
    "Slett konto",
  ],
  "Språk og region": ["Norsk (bokmål)"],
  Tilgjengelighet: [
    "Større tekst",
    "Reduser bevegelse",
    "Vibrasjon",
    "Vis kun rullestolvennlige",
  ],
  "Hjelp og støtte": ["Opprett supportsak", "Send tilbakemelding"],
  "Om ThirdPlace": ["Lisenser"],
} as const satisfies Record<string, readonly string[]>;

// Words people search for that open a row's page but are not a label on it
// (whole-app review 2026-12-19, Profil #19: «Bytt konto» found nothing,
// though Koblede kontoer is where you switch). A hit shows the row itself.
export const PAGE_KEYWORDS = {
  "Koblede kontoer": ["Bytt konto", "Bytt til", "Bedriftskonto"],
  Utseende: ["Mørk modus", "Lys modus", "Tema"],
} as const satisfies Record<string, readonly string[]>;

export type SearchableRow = {
  label: string;
  inside?: readonly string[];
  keywords?: readonly string[];
  /** Opens an account-only page: a guest gets the sign-in prompt, so their
   *  search finds the row but not what its page holds. */
  accountOnly?: boolean;
};

export type SettingsHit<R> = {
  key: string;
  /** The row or field that matched. */
  title: string;
  /** Where it is: the section for a row, the row for a field on its page. */
  where: string;
  /** The Innstillinger row to open. */
  row: R;
};

/** Rows whose label, a label on their page or a keyword contains the query.
 *  `guest`: account-only rows match on their own label only. */
export function searchSettings<R extends SearchableRow>(
  sections: readonly { title: string; rows: readonly R[] }[],
  query: string,
  { guest = false }: { guest?: boolean } = {},
): SettingsHit<R>[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hits: SettingsHit<R>[] = [];
  for (const s of sections) {
    for (const row of s.rows) {
      const labelHit = row.label.toLowerCase().includes(q);
      const locked = guest && row.accountOnly;
      if (
        labelHit ||
        (!locked &&
          (row.keywords ?? []).some((k) => k.toLowerCase().includes(q)))
      ) {
        hits.push({ key: row.label, title: row.label, where: s.title, row });
      }
      if (locked) continue;
      for (const inside of row.inside ?? []) {
        if (inside.toLowerCase().includes(q)) {
          hits.push({
            key: `${row.label}/${inside}`,
            title: inside,
            where: row.label,
            row,
          });
        }
      }
    }
  }
  return hits;
}
