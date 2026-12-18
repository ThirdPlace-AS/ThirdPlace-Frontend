// Bruk's ways to use ThirdPlace (v69 question 1), in the page's order. Shared
// by the page and by what onboarding writes (finish.ts: the Preferanser row
// «Bruk», whose options are these titles; preferences.ts keeps the same list).

export type Use = { key: string; title: string; hint: string; art: string };

export const USES: Use[] = [
  {
    key: "discover",
    title: "Oppdage nye steder", // [F]
    hint: "Kafeer, parker og andre steder i byen din.", // [F]
    art: "explore",
  },
  {
    key: "do",
    title: "Finne noe å gjøre", // [F]
    hint: "Opplevelser og arrangementer.", // [F]
    art: "events",
  },
  {
    key: "meet",
    title: "Møte nye folk", // [F]
    hint: "Være med der andre møtes.", // [F]
    art: "meet",
  },
  {
    key: "groups",
    title: "Bli med i grupper", // [F]
    hint: "Folk med de samme interessene.", // [F]
    art: "groups",
  },
  {
    key: "plan",
    title: "Planlegge noe", // [F]
    hint: "Sveip med venner og bli enige om hvor dere skal.", // [F]
    art: "plan",
  },
  {
    key: "save",
    title: "Lagre favoritter", // [F]
    hint: "Steder og opplevelser du vil huske.", // [F]
    art: "save",
  },
  {
    key: "share",
    title: "Tipse om steder", // [F]
    hint: "Del en kafé, en park eller et utsiktspunkt.", // [F]
    art: "share",
  },
  {
    key: "review",
    title: "Skrive anmeldelser", // [F]
    hint: "Si hva du synes om steder og opplevelser.", // [F]
    art: "review",
  },
  {
    key: "start",
    title: "Starte en gruppe", // [F]
    hint: "Samle folk rundt noe du liker.", // [F]
    art: "start",
  },
  {
    key: "host",
    title: "Arrangere opplevelser", // [F]
    hint: "Alt fra en liten tur til et stort arrangement.", // [F]
    art: "creator",
  },
  {
    key: "venue",
    title: "Vise fram stedet mitt", // [F]
    hint: "Ett eller flere steder: kafé, butikk eller noe annet.", // [F]
    art: "business",
  },
  {
    key: "list",
    title: "Tilby et lokale", // [F]
    hint: "La andre arrangere noe hos deg.", // [F]
    art: "list",
  },
  {
    key: "market",
    title: "Markedsføre noe", // [F]
    hint: "Et merke eller et produkt, gjennom sponsing.", // [F]
    art: "market",
  },
  {
    key: "collab",
    title: "Samarbeide med andre", // [F]
    hint: "Arrangere sammen med skapere og steder.", // [F]
    art: "collab",
  },
];
