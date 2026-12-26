// STATIC MOCK FIXTURES — Phase 1 visual shell only.
//
// BLOCKED_CONTRACT_GAP: none of this is real data, a canonical entity, or an API
// shape. It exists solely to render the visual shell. No field here implies an
// approved schema/DTO. Real data arrives only with the authoritative V2.2 contract.
// `coord` values are MOCK demo points near Oslo for map markers — NOT authoritative
// places or real geodata.

import { buildCatalog } from "./catalog/build";
import type { InterestId } from "./catalog/interests";
import { CATALOG_PEOPLE } from "./catalog/people";
import { RESTAURANTS } from "./catalog/restaurants";
import { SEEDS } from "./catalog/seeds";
import { libImage, swipeImage, type LibraryKey, type PhotoRef } from "./images";

import type { PhotoSource } from "@/fixtures/photoSource";
export const PLACE_CATEGORIES = [
  "Alle",
  "Kafé",
  "Bokcafé",
  "Vinbar",
  "Verksted",
] as const;
export type PlaceCategory = (typeof PLACE_CATEGORIES)[number];

// Filter option constants (MOCK — not a pricing/geo contract).
export const RADIUS_OPTIONS = [500, 1000, 2000] as const; // meters
export const PRICE_LEVELS = [1, 2, 3] as const; // "kr" tiers
export type PriceLevel = (typeof PRICE_LEVELS)[number];

// Vibe tags (MOCK — not a canonical taxonomy). The same word forms as
// EXPERIENCE_VIBES (info walk 2026-12-26 D3: places said «Sosial» and
// «Kreativ», experiences «Sosialt» and «Kreativt», so Filtre's «Sosialt»
// matched no place).
export const VIBES = [
  "Rolig",
  "Koselig",
  "Energisk",
  "Intim",
  "Sosialt",
  "Romantisk",
  "Livlig",
  "Kreativt",
  "Luksuriøst",
] as const;
export type Vibe = (typeof VIBES)[number];

// Time windows for the "Når" filter (MOCK — maps to experience `day`).
export const TIME_WINDOWS = ["I dag", "I morgen", "Denne uka", "Helg"] as const;
export type TimeWindow = (typeof TIME_WINDOWS)[number];

// Price bands in NOK (MOCK — not a pricing contract). Derived from priceNok.
export const PRICE_BANDS = ["Gratis", "Under 100", "100–300", "300+"] as const;
export type PriceBand = (typeof PRICE_BANDS)[number];
export function priceBandFor(nok: number): PriceBand {
  if (nok <= 0) return "Gratis";
  if (nok < 100) return "Under 100";
  if (nok <= 300) return "100–300";
  return "300+";
}

// Amenity/tag options for the filter sheet (MOCK — a curated subset of the tags
// that appear on the demo places, not a canonical amenity taxonomy).
export const PLACE_TAGS = [
  "Wifi",
  "Studievennlig",
  "Drop-in",
  "Stille",
  "Bøker",
  "Naturvin",
  "Uteservering",
  "Hundevennlig",
  "Vegansk",
  "Live musikk",
  "Barnevennlig",
  "Parkering",
] as const;
export type PlaceTag = (typeof PLACE_TAGS)[number];

// Accessibility filter options (MOCK a11y labels, not a canonical taxonomy).
// Grouped under "Tilgjengelighetsfunksjoner" in the filter sheet.
export const ACCESSIBILITY_OPTIONS = [
  "Trinnfri inngang",
  "Rullestol-WC",
  "Heis",
  "Syns- og hørselshjelpemidler",
  "Alternativer for tegnspråk",
  "Ledsager for synshemmede",
  "Sensoriske stimuli",
  "Ingen ekstreme sensoriske stimuli",
] as const;
export type AccessibilityOption = (typeof ACCESSIBILITY_OPTIONS)[number];

// Minimum-rating filter options (MOCK — rating is a display-only mock number).
export const MIN_RATING_OPTIONS = [4, 4.5] as const;

// ── Filter taxonomies for the "Filtre" sheet ─────────────────────────────────
// BLOCKED_CONTRACT_GAP: all of the below are MOCK demo taxonomies for the visual
// filter shell. None is a canonical category/age/language/duration enum. Icons
// are Ionicons glyph names chosen for the demo, not brand-approved iconography.

// "Opplevelsestype" — experience-type chips (icon + Norwegian label). MOCK.
export type MockExperienceType = {
  label: string;
  icon: string; // Ionicons glyph name
};
export const EXPERIENCE_TYPES: MockExperienceType[] = [
  { label: "Arkitektur", icon: "business-outline" },
  { label: "Dyreliv", icon: "paw-outline" },
  { label: "Flyging", icon: "airplane-outline" },
  { label: "Forestillinger", icon: "musical-notes-outline" },
  { label: "Friluftsliv", icon: "leaf-outline" },
  { label: "Gallerier", icon: "image-outline" },
  { label: "Kulturelle aktiviteter", icon: "color-palette-outline" },
  { label: "Kunstverksteder", icon: "brush-outline" },
  { label: "Landemerker", icon: "flag-outline" },
  { label: "Matlaging", icon: "restaurant-outline" },
  { label: "Matturer", icon: "fast-food-outline" },
  { label: "Museer", icon: "library-outline" },
  { label: "Måltider", icon: "wine-outline" },
  { label: "Prøvesmakinger", icon: "cafe-outline" },
  { label: "Shopping og møte", icon: "bag-outline" },
  { label: "Skjønnhet", icon: "cut-outline" },
  { label: "Trening", icon: "barbell-outline" },
  { label: "Vannsport", icon: "water-outline" },
  { label: "Velvære", icon: "flower-outline" },
  { label: "Natteliv", icon: "moon-outline" },
  { label: "Konserter", icon: "mic-outline" },
  { label: "Festivaler", icon: "musical-notes-outline" },
  { label: "Historie", icon: "time-outline" },
  { label: "Fotografering", icon: "camera-outline" },
  { label: "Sykkelturer", icon: "bicycle-outline" },
];
export const EXPERIENCE_TYPE_LABELS = EXPERIENCE_TYPES.map((t) => t.label);

// "Passer for" — audience chips (MOCK age/eligibility demo, not a policy enum).
export type MockAudience = { label: string; icon: string };
export const AUDIENCES: MockAudience[] = [
  { label: "Barn", icon: "happy-outline" },
  { label: "Store grupper", icon: "people-outline" },
  { label: "Alenereisende", icon: "person-outline" },
  { label: "Par", icon: "heart-outline" },
  { label: "Førstegangsbesøkende", icon: "hand-left-outline" },
  { label: "Lokalkjente", icon: "location-outline" },
];
export const AUDIENCE_LABELS = AUDIENCES.map((a) => a.label);

// "Varighet" — duration steps in minutes (MOCK). 999 = "Alle" / no upper cap.
export type MockDurationStep = { min: number; label: string };
export const DURATION_STEPS: MockDurationStep[] = [
  { min: 30, label: "30 min" },
  { min: 60, label: "1 t" },
  { min: 90, label: "1,5 t" },
  { min: 120, label: "2 t" },
  { min: 180, label: "3 t" },
  { min: 240, label: "4 t" },
  { min: 999, label: "Alle" },
];

// "Tid på dagen" — part-of-day checkboxes (MOCK). Distinct from the `time`
// (TimeWindow) axis that drives experience discovery.
export type MockTimeOfDay = { key: string; label: string; hint: string };
export const TIME_OF_DAY: MockTimeOfDay[] = [
  { key: "morgen", label: "Morgen", hint: "Før kl. 12.00" },
  {
    key: "ettermiddag",
    label: "Ettermiddag",
    hint: "Mellom kl. 12.00 og 17.00",
  },
  { key: "kveld", label: "Kveld", hint: "Etter kl. 17.00" },
];
export const TIME_OF_DAY_KEYS = TIME_OF_DAY.map((t) => t.key);

// "Språk som tilbys" — language checkboxes (MOCK demo list, not a locale enum).
// The first `LANGUAGES_VISIBLE` show by default; the rest sit behind "Vis mer".
export const LANGUAGES = [
  "engelsk",
  "fransk",
  "tysk",
  "japansk",
  "italiensk",
  "russisk",
  "spansk",
  "kinesisk (forenklet)",
  "arabisk",
  "hindi",
  "portugisisk",
  "tyrkisk",
  "indonesisk",
  "nederlandsk",
  "koreansk",
  "bengali",
  "thai",
  "panjabi",
  "gresk",
  "tegnspråk",
  "polsk",
  "norsk",
] as const;
export type Language = (typeof LANGUAGES)[number];
export const LANGUAGES_VISIBLE = 3; // rows shown before the "Vis mer" expander

// Icon maps for the filter chips/rows (MOCK — Ionicons glyph names chosen for the
// demo, not brand-approved iconography). Kept as lookup maps so VIBES / PLACE_TAGS
// / ACCESSIBILITY_OPTIONS stay plain string arrays for their other consumers.
export const VIBE_ICONS: Record<Vibe, string> = {
  Rolig: "leaf-outline",
  Koselig: "flame-outline",
  Energisk: "flash-outline",
  Intim: "heart-outline",
  Sosialt: "people-outline",
  Romantisk: "rose-outline",
  Livlig: "pulse-outline",
  Kreativt: "color-palette-outline",
  Luksuriøst: "diamond-outline",
};
export const TAG_ICONS: Record<string, string> = {
  Wifi: "wifi",
  Studievennlig: "book-outline",
  "Drop-in": "walk-outline",
  Stille: "volume-mute-outline",
  Bøker: "library-outline",
  Naturvin: "wine-outline",
  Uteservering: "sunny-outline",
  Hundevennlig: "paw-outline",
  Vegansk: "nutrition-outline",
  "Live musikk": "musical-notes-outline",
  Barnevennlig: "happy-outline",
  Parkering: "car-outline",
};
export const ACCESSIBILITY_ICONS: Record<string, string> = {
  "Trinnfri inngang": "enter-outline",
  "Rullestol-WC": "accessibility-outline",
  Heis: "swap-vertical-outline",
  "Syns- og hørselshjelpemidler": "eye-outline",
  "Alternativer for tegnspråk": "hand-left-outline",
  "Ledsager for synshemmede": "walk-outline",
  "Sensoriske stimuli": "ear-outline",
  "Ingen ekstreme sensoriske stimuli": "volume-mute-outline",
};
// Fallback glyph for any label missing from a map above.
export const DEFAULT_CHIP_ICON = "ellipse-outline";

// Rating thresholds for the "Vurdering" star row (MOCK — rating is display-only).
export const RATING_THRESHOLDS = [3, 3.5, 4, 4.5, 5] as const;

// Phase 19 (founder 2026-11-08): what a place on the map is. A Bedrift is run
// by a business (`businesses`), an Organisasjon by a club or association
// (`organizations`), a Byrom is a public city space (`space`). MOCK display
// kinds, not a canonical place taxonomy (BLOCKED_CONTRACT_GAP).
export type PlaceKind = "bedrift" | "organisasjon" | "byrom";
export const PLACE_KIND_LABEL: Record<PlaceKind, string> = {
  bedrift: "Bedrift",
  organisasjon: "Organisasjon",
  byrom: "Byrom",
};

/** What a byrom offers (MOCK display labels, not a facility register). */
export const FACILITY_OPTIONS = [
  "Benker",
  "Toalett",
  "Grillplass",
  "Bålplass",
  "Badeplass",
  "Lekeplass",
  "Utescene",
  "Ballbane",
  "Turvei",
  "Gapahuk",
  "Belysning",
  "Drikkevann",
  "Sykkelparkering",
  "Parkering",
] as const;
export type CitySpace = {
  facilities: (typeof FACILITY_OPTIONS)[number][];
  access: string; // e.g. "Åpent for alle"
  season?: "Hele året" | "Sommer" | "Vinter";
};

export type MockPlace = {
  id: string;
  name: string;
  // A short descriptor of the place ("Kafé", "Klatresenter", "Park").
  // Legacy places used to carry one of the old four pin categories
  // (PLACE_CATEGORIES) even when it did not describe them; since 0371 each
  // says what it is (a sail trip is "Seilturer", not "Vinbar").
  category: string;
  kind: PlaceKind;
  // The interest this place is for (src/fixtures/catalog/interests.ts); its
  // pin takes the interest's colour family and glyph.
  interestId: InterestId;
  space?: CitySpace; // byrom only
  photos?: LibraryKey[]; // catalogue places; legacy ones use PLACE_PHOTOS
  distance: string;
  distanceM: number;
  coord: [number, number]; // [lng, lat] — MOCK demo point
  priceLevel: PriceLevel; // MOCK price tier (1–3), not a real price
  priceNok: number; // MOCK typical spend in NOK (drives price bands), not real
  vibes: Vibe[]; // MOCK vibe tags, not a canonical taxonomy
  blurb: string;
  // No stored rating or review count: both come from the place's reviews
  // (placeRating), so every surface shows the same numbers.
  // Only the fallback for hours `isPlaceOpen` can't read (src/lib/openingHours.ts):
  // "Åpent nå" comes from `hours` at the moment it is shown.
  openNow: boolean;
  tags: string[];
  about: string;
  // MOCK place-detail fields (visual shell only — NOT a canonical schema/DTO).
  address: string; // MOCK street line, not a geocoded/authoritative address
  hours: string; // MOCK opening hours string, not structured hours data
  specialHours?: string; // MOCK exception line (e.g. a holiday), optional
  accessibility: string[]; // MOCK a11y labels, not a canonical taxonomy
  source: string; // MOCK provenance line (where the listing "came from")
  placeStatus: "active" | "stale" | "unavailable"; // MOCK freshness/availability
  // MOCK filter axes for the "Filtre" sheet (visual shell only — NOT a schema).
  types: string[]; // "Opplevelsestype" labels (subset of EXPERIENCE_TYPE_LABELS)
  audiences: string[]; // "Passer for" labels (subset of AUDIENCE_LABELS)
  durationMin: number; // MOCK typical duration in minutes (drives "Varighet")
  timeOfDay: string[]; // "Tid på dagen" keys (subset of TIME_OF_DAY_KEYS)
  languages: string[]; // "Språk som tilbys" (subset of LANGUAGES)
};

export const places: MockPlace[] = [
  {
    id: "p1",
    name: "Oslo Kaffebar",
    category: "Kafé",
    kind: "bedrift",
    interestId: "kaffe",
    distance: "120 m",
    distanceM: 120,
    coord: [10.7579, 59.9227],
    priceLevel: 1,
    priceNok: 60,
    vibes: ["Rolig", "Koselig"],
    blurb: "Lun nabolagskafé med spesialkaffe.",
    openNow: true,
    tags: [
      "Spesialkaffe",
      "Wifi",
      "Studievennlig",
      "Uteservering",
      "Hundevennlig",
    ],
    about:
      "En rolig kafé på hjørnet med husbrent kaffe, hjemmebakst og god plass til å slå seg ned.",
    address: "Thorvald Meyers gate 12, 0555 Oslo",
    hours: "Man–fre 07–18 · Lør–søn 09–17",
    accessibility: ["Trinnfri inngang", "Rullestol-WC"],
    source: "Kilde: OpenStreetMap + redaksjonelt",
    placeStatus: "active",
    types: ["Prøvesmakinger", "Matlaging"],
    audiences: ["Alenereisende", "Førstegangsbesøkende"],
    durationMin: 60,
    timeOfDay: ["morgen", "ettermiddag"],
    languages: ["norsk", "engelsk"],
  },
  {
    id: "p2",
    name: "Grünerløkka Bokcafé",
    category: "Bokcafé",
    kind: "bedrift",
    interestId: "litteratur",
    distance: "450 m",
    distanceM: 450,
    coord: [10.7605, 59.925],
    priceLevel: 1,
    priceNok: 80,
    vibes: ["Rolig", "Intim"],
    blurb: "Bøker, te og stille kroker.",
    openNow: true,
    tags: ["Bøker", "Te", "Stille", "Vegansk"],
    about: "Vegger av bøker, dyp sofa og en tekanne som aldri går tom.",
    address: "Markveien 35, 0554 Oslo",
    hours: "Hver dag 10–22",
    specialHours: "Stengt 17. mai",
    accessibility: ["Trinnfri inngang"],
    source: "Kilde: eier-innsendt, ikke verifisert",
    placeStatus: "active",
    types: ["Kulturelle aktiviteter", "Forestillinger"],
    audiences: ["Alenereisende", "Lokalkjente"],
    durationMin: 90,
    timeOfDay: ["ettermiddag", "kveld"],
    languages: ["norsk", "engelsk", "fransk"],
  },
  {
    id: "p3",
    name: "Kork & Kanne Vinbar",
    category: "Vinbar",
    kind: "bedrift",
    interestId: "vin",
    distance: "800 m",
    distanceM: 800,
    coord: [10.751, 59.9269],
    priceLevel: 3,
    priceNok: 250,
    vibes: ["Sosialt", "Energisk", "Romantisk", "Livlig", "Luksuriøst"],
    blurb: "Naturvin og småretter.",
    openNow: false,
    tags: ["Naturvin", "Småretter", "Sosialt", "Uteservering", "Live musikk"],
    about: "Liten vinbar på Vulkan med skiftende glass og delbare retter.",
    address: "Vulkan 12, 0178 Oslo",
    hours: "Ons–søn 15–23",
    accessibility: ["Trinnfri inngang", "Heis"],
    source: "Kilde: OpenStreetMap",
    placeStatus: "stale",
    types: ["Måltider", "Prøvesmakinger", "Natteliv"],
    audiences: ["Par", "Store grupper"],
    durationMin: 120,
    timeOfDay: ["kveld"],
    languages: ["norsk", "engelsk", "italiensk"],
  },
  {
    id: "p4",
    name: "Sofienberg Sykkelverksted",
    category: "Verksted",
    kind: "bedrift",
    interestId: "sykkel",
    distance: "1,1 km",
    distanceM: 1100,
    coord: [10.767, 59.919],
    priceLevel: 2,
    priceNok: 150,
    vibes: ["Rolig", "Kreativt"],
    blurb: "Fiks sykkelen mens du venter.",
    openNow: true,
    tags: ["Sykkel", "Reparasjon", "Drop-in", "Parkering"],
    about:
      "Lite verksted drevet av entusiaster. Kaffe mens du venter på dekkskiftet.",
    address: "Sofienberggata 7, 0558 Oslo",
    hours: "Man–fre 10–18",
    accessibility: ["Trinnfri inngang"],
    source: "Kilde: eier-innsendt",
    placeStatus: "unavailable",
    types: ["Kunstverksteder", "Sykkelturer"],
    audiences: ["Alenereisende", "Lokalkjente"],
    durationMin: 45,
    timeOfDay: ["morgen", "ettermiddag"],
    languages: ["norsk", "engelsk"],
  },
  {
    id: "p5",
    name: "Akerselva Vandring",
    category: "Vandrelag",
    kind: "organisasjon",
    interestId: "friluftsliv",
    distance: "300 m",
    distanceM: 300,
    coord: [10.7558, 59.9268],
    priceLevel: 1,
    priceNok: 0,
    vibes: ["Rolig", "Koselig"],
    blurb: "Gratis guidet elvevandring.",
    openNow: true,
    tags: ["Natur", "Gratis", "Drop-in", "Hundevennlig", "Barnevennlig"],
    about:
      "Uformell vandring langs Akerselva med lokale fortellinger. Ingen påmelding.",
    address: "Nedre Foss, 0555 Oslo",
    hours: "Lør–søn 11–15",
    accessibility: ["Trinnfri inngang", "Ledsager for synshemmede"],
    source: "Kilde: redaksjonelt",
    placeStatus: "active",
    types: ["Friluftsliv", "Landemerker"],
    audiences: ["Barn", "Store grupper", "Førstegangsbesøkende"],
    durationMin: 90,
    timeOfDay: ["morgen"],
    languages: ["norsk", "engelsk", "tysk"],
  },
  {
    id: "p6",
    name: "Vulkan Keramikkstudio",
    category: "Verksted",
    kind: "bedrift",
    interestId: "keramikk",
    distance: "650 m",
    distanceM: 650,
    coord: [10.7515, 59.9261],
    priceLevel: 2,
    priceNok: 420,
    vibes: ["Koselig", "Intim", "Kreativt"],
    blurb: "Dreieskive for nybegynnere.",
    openNow: true,
    tags: ["Kurs", "Håndverk", "Wifi"],
    about:
      "To timer ved dreieskiva med alt utstyr inkludert. Små grupper, mye veiledning.",
    address: "Maridalsveien 17, 0178 Oslo",
    hours: "Tir–søn 12–20",
    accessibility: ["Trinnfri inngang", "Heis", "Sensoriske stimuli"],
    source: "Kilde: eier-innsendt",
    placeStatus: "active",
    types: ["Kunstverksteder", "Kulturelle aktiviteter"],
    audiences: ["Par", "Alenereisende", "Store grupper"],
    durationMin: 120,
    timeOfDay: ["ettermiddag", "kveld"],
    languages: ["norsk", "engelsk"],
  },
  {
    id: "p7",
    name: "Grünerløkka Mattur",
    category: "Matturer",
    kind: "bedrift",
    interestId: "mat",
    distance: "500 m",
    distanceM: 500,
    coord: [10.7662, 59.9238],
    priceLevel: 3,
    priceNok: 680,
    vibes: ["Sosialt", "Energisk", "Livlig"],
    blurb: "Smak deg gjennom nabolaget.",
    openNow: true,
    tags: [
      "Mat",
      "Guidet",
      "Sosialt",
      "Uteservering",
      "Vegansk",
      "Live musikk",
    ],
    about:
      "Tre timers matvandring innom fem lokale serveringssteder med en vertskapsguide.",
    address: "Olaf Ryes plass 2, 0552 Oslo",
    hours: "Tor–lør 17–20",
    accessibility: ["Trinnfri inngang"],
    source: "Kilde: partner-innsendt",
    placeStatus: "active",
    types: ["Matturer", "Måltider", "Prøvesmakinger", "Natteliv", "Festivaler"],
    audiences: ["Par", "Store grupper", "Førstegangsbesøkende"],
    durationMin: 180,
    timeOfDay: ["kveld"],
    languages: ["norsk", "engelsk", "spansk", "tysk"],
  },
  {
    id: "p8",
    name: "Botanisk Hage Omvisning",
    category: "Hageomvisninger",
    kind: "bedrift",
    interestId: "hage-og-dyrking",
    distance: "1,4 km",
    distanceM: 1400,
    coord: [10.7698, 59.9191],
    priceLevel: 1,
    priceNok: 95,
    vibes: ["Rolig", "Koselig"],
    blurb: "Guidet tur blant sjeldne planter.",
    openNow: false,
    tags: ["Natur", "Guidet", "Barnevennlig"],
    about:
      "Rolig omvisning gjennom veksthusene med fokus på nordiske og tropiske arter.",
    address: "Sars' gate 1, 0562 Oslo",
    hours: "Hver dag 10–17",
    accessibility: [
      "Trinnfri inngang",
      "Rullestol-WC",
      "Ingen ekstreme sensoriske stimuli",
    ],
    source: "Kilde: OpenStreetMap + redaksjonelt",
    placeStatus: "active",
    types: ["Dyreliv", "Friluftsliv", "Museer"],
    audiences: ["Barn", "Førstegangsbesøkende", "Alenereisende"],
    durationMin: 60,
    timeOfDay: ["morgen", "ettermiddag"],
    languages: ["norsk", "engelsk", "fransk", "tysk"],
  },
  {
    id: "p9",
    name: "Takåsen Yogastudio",
    category: "Yogastudio",
    kind: "bedrift",
    interestId: "yoga",
    distance: "950 m",
    distanceM: 950,
    coord: [10.7631, 59.9283],
    priceLevel: 2,
    priceNok: 210,
    vibes: ["Rolig", "Intim"],
    blurb: "Morgenyoga med utsikt.",
    openNow: true,
    tags: ["Trening", "Velvære", "Drop-in", "Parkering"],
    about:
      "Myk morgenøkt på taket med matter inkludert. Passer for alle nivåer.",
    address: "Thorvald Meyers gate 59, 0552 Oslo",
    hours: "Man–fre 07–09 · Lør 09–11",
    accessibility: ["Heis", "Sensoriske stimuli"],
    source: "Kilde: eier-innsendt",
    placeStatus: "active",
    types: ["Trening", "Velvære"],
    audiences: ["Alenereisende", "Par"],
    durationMin: 60,
    timeOfDay: ["morgen"],
    languages: ["norsk", "engelsk"],
  },
  {
    id: "p10",
    name: "Oslofjord Seiltur",
    category: "Seilturer",
    kind: "bedrift",
    interestId: "seiling",
    distance: "2,3 km",
    distanceM: 2300,
    coord: [10.7389, 59.9044],
    priceLevel: 3,
    priceNok: 1650,
    vibes: ["Energisk", "Sosialt"],
    blurb: "Halvdags seiltur på fjorden.",
    openNow: true,
    tags: ["Natur", "Guidet", "Eksklusivt", "Parkering"],
    about:
      "Fire timer på fjorden med skipper, enkel servering og svømmestopp om været tillater.",
    address: "Aker brygge, 0250 Oslo",
    hours: "Lør–søn 12–16",
    accessibility: ["Ledsager for synshemmede"],
    source: "Kilde: partner-innsendt",
    placeStatus: "active",
    types: ["Vannsport", "Friluftsliv", "Flyging"],
    audiences: ["Par", "Store grupper", "Førstegangsbesøkende"],
    durationMin: 240,
    timeOfDay: ["ettermiddag"],
    languages: ["norsk", "engelsk", "nederlandsk"],
  },
  {
    id: "p11",
    name: "Galleri Kveldslys",
    category: "Galleri",
    kind: "bedrift",
    interestId: "kunst",
    distance: "1,8 km",
    distanceM: 1800,
    coord: [10.7566, 59.9058],
    priceLevel: 2,
    priceNok: 320,
    vibes: ["Intim", "Koselig"],
    blurb: "Kveldsomvisning uten kø.",
    openNow: false,
    tags: ["Kunst", "Guidet", "Tilgjengelig"],
    about:
      "Et lite galleri som holder åpent på torsdagskvelder, med en kort omvisning ved en kunsthistoriker.",
    address: "Operagata 18, 0194 Oslo",
    hours: "Tor 18–21",
    accessibility: [
      "Trinnfri inngang",
      "Heis",
      "Rullestol-WC",
      "Alternativer for tegnspråk",
    ],
    source: "Kilde: partner-innsendt",
    placeStatus: "active",
    types: [
      "Gallerier",
      "Kulturelle aktiviteter",
      "Arkitektur",
      "Historie",
      "Fotografering",
    ],
    audiences: ["Alenereisende", "Par", "Lokalkjente"],
    durationMin: 90,
    timeOfDay: ["kveld"],
    languages: ["norsk", "engelsk", "tegnspråk"],
  },
  {
    id: "p12",
    name: "Barcode Arkitekturtur",
    category: "Arkitekturturer",
    kind: "bedrift",
    interestId: "arkitektur",
    distance: "2,0 km",
    distanceM: 2000,
    coord: [10.7553, 59.9076],
    priceLevel: 1,
    priceNok: 120,
    vibes: ["Energisk", "Sosialt"],
    blurb: "Gå i de nye høyhusene.",
    openNow: true,
    tags: ["Arkitektur", "Guidet", "Gå"],
    about:
      "Vandring gjennom Barcode-rekka med en arkitekt som forteller om byutviklingen.",
    address: "Dronning Eufemias gate 30, 0191 Oslo",
    hours: "Lør 13–15",
    accessibility: ["Trinnfri inngang"],
    source: "Kilde: redaksjonelt",
    placeStatus: "active",
    types: ["Arkitektur", "Landemerker", "Fotografering"],
    audiences: ["Førstegangsbesøkende", "Store grupper"],
    durationMin: 120,
    timeOfDay: ["ettermiddag"],
    languages: ["norsk", "engelsk", "tysk", "fransk"],
  },
  {
    id: "p13",
    name: "Grønland Krydderverksted",
    category: "Verksted",
    kind: "bedrift",
    interestId: "matlaging",
    distance: "1,6 km",
    distanceM: 1600,
    coord: [10.7623, 59.9124],
    priceLevel: 2,
    priceNok: 260,
    vibes: ["Sosialt", "Koselig"],
    blurb: "Lag din egen krydderblanding.",
    openNow: true,
    tags: ["Mat", "Kurs", "Håndverk"],
    about:
      "Praktisk verksted der du blander og tar med egne krydder, med smaksprøver underveis.",
    address: "Tøyengata 12, 0190 Oslo",
    hours: "Ons–lør 14–19",
    accessibility: ["Trinnfri inngang", "Ingen ekstreme sensoriske stimuli"],
    source: "Kilde: eier-innsendt",
    placeStatus: "active",
    types: ["Matlaging", "Prøvesmakinger", "Shopping og møte"],
    audiences: ["Par", "Store grupper", "Barn"],
    durationMin: 90,
    timeOfDay: ["ettermiddag", "kveld"],
    languages: ["norsk", "engelsk", "arabisk", "tyrkisk"],
  },
  {
    id: "p14",
    name: "Frogner Skjønnhetssalong",
    category: "Skjønnhetssalong",
    kind: "bedrift",
    interestId: "velvaere",
    distance: "2,6 km",
    distanceM: 2600,
    coord: [10.7045, 59.9205],
    priceLevel: 3,
    priceNok: 540,
    vibes: ["Rolig", "Intim"],
    blurb: "Ansiktsbehandling og ro.",
    openNow: false,
    tags: ["Velvære", "Booking", "Rolig"],
    about:
      "Klassisk ansiktsbehandling i rolige omgivelser. Forhåndsbooking anbefales.",
    address: "Frognerveien 22, 0263 Oslo",
    hours: "Tir–lør 10–18",
    accessibility: ["Trinnfri inngang", "Sensoriske stimuli"],
    source: "Kilde: partner-innsendt",
    placeStatus: "active",
    types: ["Skjønnhet", "Velvære"],
    audiences: ["Alenereisende", "Par"],
    durationMin: 60,
    timeOfDay: ["morgen", "ettermiddag"],
    languages: ["norsk", "engelsk", "russisk"],
  },
];

// Map default camera center (mock — central Oslo).
export const MAP_CENTER: [number, number] = [10.758, 59.9227];

// Named areas across Oslo and Akershus (Phase 19): labels, the Hvor picker
// and the manual-area fallback (src/fixtures/catalog/areas.ts).
export {
  AREAS,
  COVERAGE_BBOX,
  REGIONS,
  areaFor,
  areaLabel,
  areaNameLabel,
  areasByRegion,
  inCoverage,
  type MockArea,
  type Region,
} from "./catalog/areas";

// The demo city shown in the map peek header (MOCK — no reverse-geocode; the
// real source would be a market/city entity, not yet contract-certified).
export const MAP_CITY = "Oslo";

// Weather for the map peek header (MOCK — DEMO ONLY). BLOCKED_CONTRACT_GAP:
// weather has no certified V2.2 DTO/endpoint; the real source is the
// WeatherProvider/OpenWeather adapter. Static so it never implies a live feed.
export type WeatherCondition = "clear" | "cloudy" | "rain" | "snow";
export type MockWeather = {
  tempC: number;
  condition: WeatherCondition;
  label: string; // Norwegian condition label
  icon: string; // Ionicons glyph name
};
export const MOCK_WEATHER: MockWeather = {
  tempC: 7,
  condition: "cloudy",
  label: "Delvis skyet",
  icon: "partly-sunny-outline",
};

// ── Businesses (MOCK — not a canonical entity/DTO) ───────────────────────────
export type MockBusiness = {
  id: string;
  name: string;
  category: string;
  verified: boolean;
  about: string;
  address: string;
  hours: string;
  placeId: string; // the place this business runs
};

export const businesses: MockBusiness[] = [
  {
    id: "b1",
    name: "Oslo Kaffebar AS",
    category: "Kafé",
    verified: true,
    about: "Familiedrevet mikrobakeri og kafé siden 2014.",
    address: "Thorvald Meyers gate 12, 0555 Oslo",
    hours: "Man–fre 07–18 · Lør–søn 09–17",
    placeId: "p1",
  },
  {
    id: "b2",
    name: "Grünerløkka Bokcafé",
    category: "Bokcafé",
    verified: false,
    about: "Uavhengig bokkafé med bruktbøker og lesesirkler.",
    address: "Markveien 35, 0554 Oslo",
    hours: "Hver dag 10–22",
    placeId: "p2",
  },
  {
    id: "b3",
    name: "Kork & Kanne Vinbar",
    category: "Vinbar",
    verified: true,
    about: "Naturvinbar på Vulkan.",
    address: "Vulkan 12, 0178 Oslo",
    hours: "Ons–søn 15–23",
    placeId: "p3",
  },
  {
    id: "b4",
    name: "Sofienberg Sykkelverksted",
    category: "Verksted",
    verified: false,
    about: "Drop-in sykkelverksted drevet av entusiaster.",
    address: "Sofienberggata 7, 0558 Oslo",
    hours: "Man–fre 10–18",
    placeId: "p4",
  },
  // Phase 19: every Bedrift place has the business that runs it.
  {
    id: "b5",
    name: "Vulkan Keramikkstudio",
    category: "Verksted",
    verified: true,
    about:
      "Keramikkverksted med drejeskiver, brennovn og kurs for nybegynnere.",
    address: "Maridalsveien 17, 0178 Oslo",
    hours: "Tir–søn 12–20",
    placeId: "p6",
  },
  {
    id: "b6",
    name: "Løkka Matvandringer AS",
    category: "Matturer",
    verified: true,
    about:
      "Små matturer mellom nabolagets spisesteder, ledet av folk fra strøket.",
    address: "Olaf Ryes plass 2, 0552 Oslo",
    hours: "Tor–lør 17–20",
    placeId: "p7",
  },
  {
    id: "b7",
    name: "Grønne Stier Omvisninger",
    category: "Hageomvisninger",
    verified: false,
    about: "Guidede turer i veksthusene, med vekt på planter fra nord og sør.",
    address: "Sars' gate 1, 0562 Oslo",
    hours: "Hver dag 10–17",
    placeId: "p8",
  },
  {
    id: "b8",
    name: "Takåsen Yoga",
    category: "Yogastudio",
    verified: true,
    about: "Lite yogastudio med morgentimer før jobb og rolige helgetimer.",
    address: "Thorvald Meyers gate 59, 0552 Oslo",
    hours: "Man–fre 07–09 · Lør 09–11",
    placeId: "p9",
  },
  {
    id: "b9",
    name: "Fjordseil AS",
    category: "Seilturer",
    verified: true,
    about: "Halvdagsturer med seilbåt og skipper fra Aker brygge.",
    address: "Aker brygge, 0250 Oslo",
    hours: "Lør–søn 12–16",
    placeId: "p10",
  },
  {
    id: "b10",
    name: "Galleri Kveldslys",
    category: "Galleri",
    verified: false,
    about: "Lite galleri med skiftende utstillinger og omvisning på torsdager.",
    address: "Operagata 18, 0194 Oslo",
    hours: "Tor 18–21",
    placeId: "p11",
  },
  {
    id: "b11",
    name: "Byform Vandringer",
    category: "Arkitekturturer",
    verified: true,
    about: "Arkitekter som viser fram nye og gamle bygg i Bjørvika.",
    address: "Dronning Eufemias gate 30, 0191 Oslo",
    hours: "Lør 13–15",
    placeId: "p12",
  },
  {
    id: "b12",
    name: "Grønland Krydderverksted",
    category: "Verksted",
    verified: true,
    about: "Krydderbutikk med kjøkken bakerst, der det holdes kurs i uka.",
    address: "Tøyengata 12, 0190 Oslo",
    hours: "Ons–lør 14–19",
    placeId: "p13",
  },
  {
    id: "b13",
    name: "Frogner Skjønnhetssalong",
    category: "Skjønnhetssalong",
    verified: false,
    about: "Rolig salong for ansiktsbehandlinger, drevet av to hudterapeuter.",
    address: "Frognerveien 22, 0263 Oslo",
    hours: "Tir–lør 10–18",
    placeId: "p14",
  },
];

// ── Organisations (Phase 19, founder 2026-11-08). MOCK: in the spec an
// organisation is an owner record, not a map entity; the founder wants the
// clubs and associations on the map, so each one has a place (its pin) and
// this record. Membership is not modelled (contract-blocked): people join
// the organisation's groups.
export type MockOrganization = {
  id: string;
  placeId: string; // the place that is its pin
  name: string;
  form: "Forening" | "Klubb" | "Lag" | "Frivillig gruppe";
  about: string;
  activities: string[]; // what it does, in its own words
  contactPersonId: string; // a person in `people`
};

export const organizations: MockOrganization[] = [
  {
    id: "o1",
    placeId: "p5",
    name: "Akerselva Vandring",
    form: "Frivillig gruppe",
    about:
      "Frivillige som viser fram elva og historiene langs den. Vandringene er gratis, og ingen trenger å melde seg på.",
    activities: ["Vandringer langs elva", "Fortellinger fra fabrikktiden"],
    contactPersonId: "u6",
  },
];

// ── Experiences (MOCK — lifecycle is a demo state, not a real state machine) ──
export const EXPERIENCE_STATUSES = [
  "open",
  "waitlist",
  "full",
  "joined",
  "cancelled",
] as const;
export type ExperienceStatus = (typeof EXPERIENCE_STATUSES)[number];

// ── What a creator enters for an experience (Legg til, PDF p11–p12) ─────────
// MOCK option lists, shared by the Add wizard and the experience fixtures so
// every page section has a source. Not a contract taxonomy.
export const EXPERIENCE_CATEGORIES = [
  "Kurs & smaking",
  "Musikk",
  "Tur & friluft",
  "Kunst & kultur",
  "Sport & trening",
  "Sosialt",
] as const;
export type ExperienceCategory = (typeof EXPERIENCE_CATEGORIES)[number];
export const DURATION_OPTIONS = [
  "1 time",
  "2 timer",
  "3 timer",
  "Hele dagen",
] as const;
export type DurationOption = (typeof DURATION_OPTIONS)[number];
export const REPEAT_OPTIONS = ["Gjentas ikke", "Ukentlig", "Månedlig"] as const;
export type RepeatOption = (typeof REPEAT_OPTIONS)[number];
export const EXPERIENCE_ACCESS = [
  "Alle",
  "Godkjennes av deg",
  "Kun invitasjon",
] as const;
export type ExperienceAccess = (typeof EXPERIENCE_ACCESS)[number];
export const CANCELLATION_OPTIONS = [
  "Gratis frem til 24 t før",
  "Gratis frem til 48 t før",
  "Ingen refusjon",
] as const;
export type CancellationOption = (typeof CANCELLATION_OPTIONS)[number];
export const EXPERIENCE_VIBES = [
  "Rolig",
  "Lærerikt",
  "Sosialt",
  "Hands-on",
  "Koselig",
  "Kreativt",
] as const;
export type ExperienceVibe = (typeof EXPERIENCE_VIBES)[number];
export const ENERGY_LEVELS = ["Lavt", "Middels", "Høyt"] as const;
export type EnergyLevel = (typeof ENERGY_LEVELS)[number];
export const EXPERIENCE_LANGUAGES = ["Norsk", "Engelsk"] as const;

/** Where the group meets (MOCK). The map pin of an experience sits here. */
export type MockMeetingPoint = {
  name: string;
  address: string;
  coord: [number, number]; // [lng, lat]
};

/** One step of "Hva dere skal gjøre" (MOCK creator content). */
export type MockItineraryStep = {
  title: string;
  text: string;
  photo: PhotoSource;
};

export type MockExperience = {
  id: string;
  title: string;
  host: string;
  when: string;
  // Venue the experience is held at; absent for outdoor meetups (the
  // meeting point says where).
  placeId?: string;
  groupId: string;
  status: ExperienceStatus;
  capacity: number;
  going: number;
  // MOCK ticket price in NOK; absent = free. Display only — no payment
  // contract exists (BLOCKED_CONTRACT_GAP).
  priceNok?: number;
  /** MOCK time window for the "Når" filter; null past the coming week. */
  day: TimeWindow | null;
  tags: string[];
  about: string;
  // Bundled sample photos for the swipe-card carousel (MOCK demo art — not real
  // venue media, no canonical asset contract). First is the card's cover.
  photos: PhotoSource[];
  // Per-photo scrim tint (parallel to `photos`): a darkened sample of each
  // photo's lower region, so the swipe card's bottom gradient blends with the
  // image it covers. MOCK/presentational — not a contract field, no canonical
  // colour source (BLOCKED_CONTRACT_GAP).
  scrims: string[];
  // What the creator entered in Legg til (MOCK; PDF p11–p12).
  category: ExperienceCategory;
  duration: DurationOption;
  durationMin: number;
  languages: string[]; // EXPERIENCE_LANGUAGES labels
  included: string[];
  vibes: ExperienceVibe[];
  energy: EnergyLevel;
  // Legg til left Energinivå open: `energy` is the filter's default, and
  // the page does not state it as the host's choice (critique 2026-12-16).
  energyUnset?: boolean;
  // Made in Legg til without a place: nothing is known about access.
  accessUnknown?: boolean;
  // Made in Legg til at an area (no place): what its host ticked under
  // Tilgjengelighet (ACCESSIBILITY_OPTIONS), shown in «Ting å vite».
  accessibility?: string[];
  access: ExperienceAccess;
  cancellation: CancellationOption;
  repeat: RepeatOption;
  types: string[]; // "Opplevelsestype" filter labels (EXPERIENCE_TYPE_LABELS)
  audiences: string[]; // "Passer for" filter labels (AUDIENCE_LABELS)
  meetingPoint: MockMeetingPoint;
  itinerary: MockItineraryStep[];
  // Published in Legg til (src/fixtures/created.ts): the first date the
  // creator picked, so its sessions start there and not on the next weekday.
  firstDate?: string; // ISO yyyy-mm-dd
  // Phase 19: the interest it is for (pin colour and glyph) and the person
  // who hosts it (`people`). Experiences made in Legg til have neither.
  interestId?: InterestId;
  hostId?: string;
  // An Arrangement (an event or a festival, founder 2026-11-08): it runs once,
  // on `days` days in a row from `when`, organised by a place (an
  // organisasjon or a bedrift). Absent = a recurring opplevelse.
  format?: "event";
  days?: number;
  organizerPlaceId?: string;
};

export const experiences: MockExperience[] = [
  {
    id: "e1",
    title: "Morgenkaffe & prat",
    host: "Maria M.",
    hostId: "u1",
    interestId: "kaffe",
    when: "Ons 09.00",
    placeId: "p1",
    groupId: "g1",
    status: "open",
    capacity: 8,
    going: 5,
    day: "Denne uka",
    tags: ["Sosialt", "Kaffe"],
    about: "Uformell morgenkaffe for alle. Bare å møte opp.",
    // Each card carries only its OWN two on-theme photos (MOCK demo art, no
    // canonical media contract); `scrims` is parallel to `photos`.
    photos: [swipeImage("e1-1"), swipeImage("e1-2")],
    scrims: ["#28241E", "#221F19"],
    category: "Sosialt",
    duration: "1 time",
    durationMin: 60,
    languages: ["Norsk", "Engelsk"],
    included: ["En kopp kaffe eller te", "Litt hjemmebakst"],
    vibes: ["Rolig", "Sosialt", "Koselig"],
    energy: "Lavt",
    access: "Alle",
    cancellation: "Gratis frem til 24 t før",
    repeat: "Ukentlig",
    types: ["Måltider"],
    audiences: ["Alenereisende", "Førstegangsbesøkende", "Lokalkjente"],
    meetingPoint: {
      name: "Oslo Kaffebar, langbordet innerst",
      address: "Thorvald Meyers gate 12, 0555 Oslo",
      coord: [10.7584, 59.9231],
    },
    itinerary: [
      {
        title: "Hils på de andre",
        text: "Vi samles ved langbordet innerst og tar en kort presentasjonsrunde.",
        photo: libImage("venue-cafe"),
      },
      {
        title: "Kaffe og bakst",
        text: "Bestill det du vil ha. En kopp og litt hjemmebakst er med.",
        photo: swipeImage("e1-1"),
      },
      {
        title: "Prat rundt bordet",
        text: "Vi deler oss i små grupper, så alle kommer til orde.",
        photo: swipeImage("e1-2"),
      },
      {
        title: "En tur rundt plassen",
        text: "De som vil, går en kort runde rundt Olaf Ryes plass etterpå.",
        photo: libImage("group-coffee"),
      },
    ],
  },
  {
    id: "e2",
    title: "Lesesirkel: nordisk krim",
    host: "Åse K.",
    hostId: "u3",
    interestId: "litteratur",
    when: "Søn 18.00",
    placeId: "p2",
    groupId: "g2",
    status: "waitlist",
    capacity: 10,
    going: 10,
    day: "Helg",
    tags: ["Bøker", "Diskusjon"],
    about: "Månedlig lesesirkel. Denne gang nordisk krim.",
    photos: [swipeImage("e2-1"), swipeImage("e2-2")],
    scrims: ["#422F17", "#3B2F29"],
    category: "Kunst & kultur",
    duration: "2 timer",
    durationMin: 120,
    languages: ["Norsk"],
    included: ["Te og kaffe", "Leselisten for høsten"],
    vibes: ["Rolig", "Lærerikt", "Koselig"],
    energy: "Lavt",
    access: "Godkjennes av deg",
    cancellation: "Gratis frem til 48 t før",
    repeat: "Månedlig",
    types: ["Kulturelle aktiviteter"],
    audiences: ["Lokalkjente", "Alenereisende"],
    meetingPoint: {
      name: "Grünerløkka Bokcafé, lesesalen",
      address: "Markveien 35, 0554 Oslo",
      coord: [10.7609, 59.9254],
    },
    itinerary: [
      {
        title: "Te og velkommen",
        text: "Vi finner plass i lesesalen og hører hvordan alle likte boka.",
        photo: libImage("venue-books"),
      },
      {
        title: "Samtale om månedens bok",
        text: "Åse leder samtalen med noen spørsmål vi tar en runde på.",
        photo: swipeImage("e2-1"),
      },
      {
        title: "Neste bok velges",
        text: "Alle kan foreslå en bok. Vi stemmer før vi går.",
        photo: swipeImage("e2-2"),
      },
      {
        title: "Fri prat",
        text: "De som vil, blir sittende og prater litt til.",
        photo: libImage("venue-books-2"),
      },
    ],
  },
  {
    id: "e3",
    title: "Naturvin-smaking",
    host: "Tom T.",
    hostId: "u7",
    interestId: "vin",
    when: "Tor 19.00",
    placeId: "p3",
    groupId: "g3",
    status: "full",
    capacity: 12,
    going: 12,
    day: "Denne uka",
    tags: ["Vin", "Smaking"],
    about: "Guidet smaking av fem naturviner med småretter.",
    photos: [swipeImage("e3-1"), swipeImage("e3-2")],
    scrims: ["#38312F", "#222327"],
    category: "Kurs & smaking",
    duration: "2 timer",
    durationMin: 120,
    languages: ["Norsk", "Engelsk"],
    included: ["Fem naturviner", "Småretter", "Vann"],
    vibes: ["Lærerikt", "Sosialt"],
    energy: "Lavt",
    access: "Alle",
    cancellation: "Gratis frem til 24 t før",
    repeat: "Månedlig",
    types: ["Prøvesmakinger"],
    audiences: ["Par", "Store grupper"],
    meetingPoint: {
      name: "Kork & Kanne Vinbar, baren",
      address: "Vulkan 12, 0178 Oslo",
      coord: [10.7515, 59.9273],
    },
    itinerary: [
      {
        title: "Velkommen ved baren",
        text: "Tom forteller kort om naturvin og hvordan kvelden er lagt opp.",
        photo: libImage("venue-bar"),
      },
      {
        title: "Fem viner, fem historier",
        text: "Vi smaker én vin om gangen og hører hvor den kommer fra.",
        photo: swipeImage("e3-1"),
      },
      {
        title: "Småretter som passer",
        text: "Til hver vin kommer en liten rett som får fram smaken.",
        photo: swipeImage("e3-2"),
      },
      {
        title: "Kveldens favoritt",
        text: "Vi stemmer over favoritten og deler tips om hvor den kan kjøpes.",
        photo: libImage("group-wine"),
      },
    ],
  },
  {
    id: "e4",
    title: "Kveldsjogg i Frognerparken",
    host: "Jonas B.",
    hostId: "u2",
    interestId: "loping",
    when: "Tir 18.00",
    groupId: "g1",
    status: "open",
    capacity: 15,
    going: 7,
    day: "Denne uka",
    tags: ["Trening", "Løping"],
    about: "Rolig fellesjogg på 5 km. Alle tempo velkommen.",
    photos: [swipeImage("e4-1"), swipeImage("e4-2")],
    scrims: ["#100A0A", "#302718"],
    category: "Sport & trening",
    duration: "1 time",
    durationMin: 60,
    languages: ["Norsk", "Engelsk"],
    included: ["Oppvarming og uttøyning", "Refleksvest å låne"],
    vibes: ["Sosialt"],
    energy: "Middels",
    access: "Alle",
    cancellation: "Gratis frem til 24 t før",
    repeat: "Ukentlig",
    types: ["Trening", "Friluftsliv"],
    audiences: ["Alenereisende", "Store grupper"],
    meetingPoint: {
      name: "Monolitten, Frognerparken",
      address: "Kirkeveien 21, 0268 Oslo",
      coord: [10.7006, 59.927],
    },
    itinerary: [
      {
        title: "Oppvarming ved Monolitten",
        text: "Ti minutter rolig oppvarming før vi løper.",
        photo: libImage("group-run"),
      },
      {
        title: "5 km i rolig tempo",
        text: "Vi løper samlet, og den raskeste venter på resten ved svingene.",
        photo: swipeImage("e4-1"),
      },
      {
        title: "Rundt dammene",
        text: "Andre halvdel går langs dammene og tilbake til Monolitten.",
        photo: swipeImage("e4-2"),
      },
      {
        title: "Uttøyning og prat",
        text: "Vi tøyer ut sammen og avtaler neste tur.",
        photo: libImage("river-2"),
      },
    ],
  },
  {
    id: "e5",
    title: "Brettspillkveld",
    host: "Nina D.",
    hostId: "u6",
    interestId: "brettspill",
    when: "I morgen 19.00",
    placeId: "p2",
    groupId: "g2",
    status: "open",
    priceNok: 150,
    capacity: 12,
    going: 6,
    day: "I morgen",
    tags: ["Spill", "Sosialt"],
    about: "Strategispill og kortspill. Nybegynnere lærer bort.",
    photos: [swipeImage("e5-1"), swipeImage("e5-2")],
    scrims: ["#2B1B1D", "#1B1A17"],
    category: "Sosialt",
    duration: "3 timer",
    durationMin: 180,
    languages: ["Norsk", "Engelsk"],
    included: ["Spill og regler", "Snacks"],
    vibes: ["Sosialt", "Hands-on"],
    energy: "Lavt",
    access: "Alle",
    cancellation: "Gratis frem til 24 t før",
    repeat: "Ukentlig",
    types: ["Kulturelle aktiviteter"],
    audiences: ["Store grupper", "Førstegangsbesøkende"],
    meetingPoint: {
      name: "Grünerløkka Bokcafé, spillbordene",
      address: "Markveien 35, 0554 Oslo",
      coord: [10.76, 59.9246],
    },
    itinerary: [
      {
        title: "Velg et spill",
        text: "Hylla har både korte kortspill og lengre strategispill.",
        photo: swipeImage("e5-1"),
      },
      {
        title: "Vi lærer bort reglene",
        text: "Nina eller en av de faste forklarer reglene før vi starter.",
        photo: swipeImage("e5-2"),
      },
      {
        title: "Turnering for de som vil",
        text: "Siste time spiller de som vil en liten turnering.",
        photo: libImage("venue-books"),
      },
    ],
  },
  {
    id: "e6",
    title: "Fotovandring på Grünerløkka",
    host: "Per O.",
    hostId: "u8",
    interestId: "fotografi",
    when: "I dag 11.00",
    groupId: "g3",
    status: "waitlist",
    capacity: 10,
    going: 10,
    day: "I dag",
    tags: ["Foto", "Kultur"],
    about: "Vi går en runde og fanger gatelivet. Ta med kamera.",
    photos: [swipeImage("e6-1"), swipeImage("e6-2")],
    scrims: ["#1D201E", "#0A0A0A"],
    category: "Kunst & kultur",
    duration: "2 timer",
    durationMin: 120,
    languages: ["Norsk", "Engelsk"],
    included: ["Tips om komposisjon", "Bildegjennomgang til slutt"],
    vibes: ["Kreativt", "Lærerikt"],
    energy: "Middels",
    access: "Alle",
    cancellation: "Gratis frem til 24 t før",
    repeat: "Ukentlig",
    types: ["Fotografering", "Arkitektur"],
    audiences: ["Alenereisende", "Par"],
    meetingPoint: {
      name: "Fontenen på Olaf Ryes plass",
      address: "Olaf Ryes plass, 0552 Oslo",
      coord: [10.7589, 59.9237],
    },
    itinerary: [
      {
        title: "Oppmøte ved fontenen",
        text: "Per viser noen enkle grep for bedre bilder med det du har.",
        photo: swipeImage("e6-1"),
      },
      {
        title: "Gatelivet på Løkka",
        text: "Vi går gjennom bakgårder og gater og stopper der lyset er fint.",
        photo: swipeImage("e6-2"),
      },
      {
        title: "Langs Akerselva",
        text: "Elva gir speilinger og bruer å jobbe med.",
        photo: libImage("river-1"),
      },
      {
        title: "Vi ser på bildene",
        text: "Til slutt viser alle et par bilder og får tips.",
        photo: libImage("arch-1"),
      },
    ],
  },
];

/** Ids the interest catalogue builds ("p-jazz-b", "e-jazz-arr", "g-jazz"). */
export function isCatalogueId(id: string): boolean {
  return /^[a-z]-/.test(id);
}

/** The demo business account's own locations (Arbeidsflate › Lokasjoner):
 *  every other business on the map belongs to someone else. */
export const OWNED_BUSINESS_IDS: readonly string[] = ["b1", "b2", "b3", "b4"];

/** MOCK (2026-12-19, «Let organisations post stories too»): the
 *  organisation the returning demo person runs, so it can post stories as
 *  its place, as the businesses above do. BLOCKED_CONTRACT_GAP: no
 *  organisation role or membership contract; a new account runs none. */
export const OWNED_ORGANIZATION_IDS: readonly string[] = ["o1"];

/** An enterprise (TP-D-004's fourth role): a company over several of the
 *  places on the map. MOCK (2026-12-19, «Let enterprises post stories too»,
 *  the user's pick «Make an enterprise page first»): one, the company behind
 *  the returning demo person's four businesses. BLOCKED_CONTRACT_GAP: no
 *  enterprise entity or role contract; founder question 10 (an Enterprise
 *  account in Bytt konto) is still open. */
export type MockEnterprise = {
  id: string;
  name: string;
  about: string;
  /** Its locations, in the order its page lists them. */
  placeIds: readonly string[];
};

export const enterprises: MockEnterprise[] = [
  {
    id: "en1",
    name: "Løkka-gruppen AS",
    about: "Selskapet bak fire steder på Grünerløkka.",
    placeIds: ["p1", "p2", "p3", "p4"],
  },
];

/** MOCK: the enterprise the returning demo person runs (none for a new
 *  account), so it can post stories as its page. */
export const OWNED_ENTERPRISE_IDS: readonly string[] = ["en1"];

export function enterpriseById(id: string): MockEnterprise | undefined {
  return enterprises.find((e) => e.id === id);
}

/** The enterprise a place belongs to, if any. */
export function enterpriseForPlace(
  placeId: string,
): MockEnterprise | undefined {
  return enterprises.find((e) => e.placeIds.includes(placeId));
}

/** A community (Fellesskap): an account of its own over groups and the
 *  places they meet, as a neighbourhood or a network for newcomers. MOCK
 *  (2026-12-19, «Businesses, organization and community's should also have
 *  their profiles», the user's pick «A new kind of account»): two, each with
 *  its own page and stories. BLOCKED_CONTRACT_GAP: no community entity,
 *  role or membership contract; TP-D-004's four roles are unchanged (a
 *  community is an account a person runs, not a fifth role). */
export type MockCommunity = {
  id: string;
  name: string;
  about: string;
  /** Its groups, in the order its page lists them. */
  groupIds: readonly string[];
  /** Where its groups meet, in the order its page lists them. */
  placeIds: readonly string[];
  memberCount: number;
  cover: LibraryKey;
};

export const communities: MockCommunity[] = [
  {
    id: "cm1",
    name: "Grünerløkka Nabolag",
    about:
      "For alle som bor eller henger på Grünerløkka. Kaffe, bøker og vin med folk fra nabolaget.",
    groupIds: ["g1", "g2", "g3"],
    placeIds: ["p1", "p2", "p3"],
    memberCount: 212,
    cover: "venue-cafe",
  },
  {
    id: "cm2",
    name: "Nye i Oslo",
    about:
      "For deg som har flyttet til byen og vil bli kjent med folk. Vi møtes over en kaffe.",
    groupIds: ["g1"],
    placeIds: ["p1"],
    memberCount: 486,
    cover: "group-coffee",
  },
];

/** MOCK: the community the returning demo person runs (none for a new
 *  account), so it can post stories as its page. */
export const OWNED_COMMUNITY_IDS: readonly string[] = ["cm1"];

export function communityById(id: string): MockCommunity | undefined {
  return communities.find((c) => c.id === id);
}

/** The communities a group is part of, in `communities` order. */
export function communitiesForGroup(groupId: string): MockCommunity[] {
  return communities.filter((c) => c.groupIds.includes(groupId));
}

// ── Lookups (Phase 19). With hundreds of items, a `find` or `filter` over a
// whole array for every pin, card and rating adds up, so lookups go through
// lazy indexes. An index is rebuilt when its array changes length or after
// invalidateFixtureIndexes(), which src/fixtures/created.ts calls whenever it
// adds or removes something. The first match wins, as `find` did.
let fixtureRev = 0;
export function invalidateFixtureIndexes(): void {
  fixtureRev += 1;
}

function lazyIndex<T>(size: () => number, build: () => T): () => T {
  let cache: T | undefined;
  let rev = -1;
  let len = -1;
  return () => {
    const n = size();
    if (cache === undefined || rev !== fixtureRev || len !== n) {
      cache = build();
      rev = fixtureRev;
      len = n;
    }
    return cache;
  };
}

function indexBy<T>(
  list: readonly T[],
  key: (x: T) => string | undefined,
): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const x of list) {
    const k = key(x);
    if (k === undefined) continue;
    const at = m.get(k);
    if (at) at.push(x);
    else m.set(k, [x]);
  }
  return m;
}

function firstBy<T>(
  list: readonly T[],
  key: (x: T) => string | undefined,
): Map<string, T> {
  const m = new Map<string, T>();
  for (const x of list) {
    const k = key(x);
    if (k !== undefined && !m.has(k)) m.set(k, x);
  }
  return m;
}

const placeIndex = lazyIndex(
  () => places.length,
  () => firstBy(places, (p) => p.id),
);
const businessIndex = lazyIndex(
  () => businesses.length,
  () => ({
    byId: firstBy(businesses, (b) => b.id),
    byPlace: firstBy(businesses, (b) => b.placeId),
  }),
);
const organizationIndex = lazyIndex(
  () => organizations.length,
  () => ({
    byId: firstBy(organizations, (o) => o.id),
    byPlace: firstBy(organizations, (o) => o.placeId),
  }),
);
const experienceIndex = lazyIndex(
  () => experiences.length,
  () => ({
    byId: firstBy(experiences, (e) => e.id),
    byPlace: indexBy(experiences, (e) => e.placeId),
    byHost: indexBy(experiences, (e) => e.hostId),
    byGroup: indexBy(experiences, (e) => e.groupId || undefined),
  }),
);

export function placeById(id: string | undefined): MockPlace | undefined {
  return id ? placeIndex().get(id) : undefined;
}
export function businessForPlace(placeId: string): MockBusiness | undefined {
  return businessIndex().byPlace.get(placeId);
}
export function businessById(id: string): MockBusiness | undefined {
  return businessIndex().byId.get(id);
}
export function organizationForPlace(
  placeId: string,
): MockOrganization | undefined {
  return organizationIndex().byPlace.get(placeId);
}
export function organizationById(id: string): MockOrganization | undefined {
  return organizationIndex().byId.get(id);
}
export function experiencesForPlace(placeId: string): MockExperience[] {
  return [...(experienceIndex().byPlace.get(placeId) ?? [])];
}
export function experienceById(id: string): MockExperience | undefined {
  return experienceIndex().byId.get(id);
}
/** The experiences a person hosts (`hostId`), in fixture order. */
export function experiencesHostedBy(personId: string): MockExperience[] {
  return [...(experienceIndex().byHost.get(personId) ?? [])];
}
/** The experiences and events a group holds (`groupId`). */
export function experiencesForGroup(groupId: string): MockExperience[] {
  return [...(experienceIndex().byGroup.get(groupId) ?? [])];
}

// ── Attendees / reviews / groups (MOCK — not canonical entities) ─────────────
export type MockAttendee = {
  id: string;
  name: string;
  initials: string;
  isHost: boolean;
  /** Chose "Vis meg som deltaker": the face shows on cards (Phase 16). */
  shown: boolean;
};

// Who chose "Vis meg som deltaker" (MOCK). Founder 2026-11-07, after the
// section benchmark: like Airbnb, only people who opt in get a face on
// "who's going"; everyone going is counted either way.
const SHOWN_ATTENDEES = new Set([
  "Maria Movik",
  "Tom Tangen",
  "Jonas Berg",
  "Per Olsen",
  "Sofie Lind",
  "Kari Nilsen",
  "Ingrid Solberg",
  "Ali Khan",
]);

// Keyed by experience id.
export const attendeesByExperience: Record<
  string,
  Omit<MockAttendee, "shown">[]
> = {
  e1: [
    { id: "a1", name: "Maria Movik", initials: "MM", isHost: true },
    { id: "a2", name: "Tom Tangen", initials: "TT", isHost: false },
    { id: "a3", name: "Åse Kvam", initials: "ÅK", isHost: false },
    { id: "a4", name: "Jonas Berg", initials: "JB", isHost: false },
    { id: "a5", name: "Nina Dahl", initials: "ND", isHost: false },
  ],
  e2: [
    { id: "a6", name: "Åse Kvam", initials: "ÅK", isHost: true },
    { id: "a7", name: "Per Olsen", initials: "PO", isHost: false },
  ],
  e3: [{ id: "a8", name: "Tom Tangen", initials: "TT", isHost: true }],
  e4: [{ id: "a9", name: "Jonas Berg", initials: "JB", isHost: true }],
  e5: [{ id: "a10", name: "Nina Dahl", initials: "ND", isHost: true }],
  e6: [{ id: "a11", name: "Per Olsen", initials: "PO", isHost: true }],
};

// Neighbours that fill each attendee list up to the experience's `going`,
// so "Se deltakere" shows exactly as many people as the page says are going.
const ATTENDEE_POOL: [name: string, initials: string][] = [
  ["Sofie Lind", "SL"],
  ["Erik Haug", "EH"],
  ["Kari Nilsen", "KN"],
  ["Ola Hansen", "OH"],
  ["Ingrid Solberg", "IS"],
  ["Lars Eide", "LE"],
  ["Hanne Moe", "HM"],
  ["Ali Khan", "AK"],
  ["Emma Lie", "EL"],
  ["Jonas Berg", "JB"],
  ["Nina Dahl", "ND"],
  ["Tom Tangen", "TT"],
  ["Åse Kvam", "ÅK"],
  ["Maria Movik", "MM"],
  ["Per Olsen", "PO"],
  ["Mona Berg", "MB"],
];

// Made-up names for everyone beyond the hand-written rows and the pool
// (Phase 19: catalogue items have up to 40 going, groups more members).
// MOCK, in a fixed order per seed; never the name of someone in `people`,
// whose portrait would then show up for a stranger.
const GEN_FIRST = [
  "Ingrid",
  "Lars",
  "Sara",
  "Ahmed",
  "Maja",
  "Emil",
  "Nora",
  "Sander",
  "Ida",
  "Henrik",
  "Amalie",
  "Magnus",
  "Thea",
  "Kristian",
  "Selma",
  "Mathias",
  "Hedda",
  "Omar",
  "Leah",
  "Tobias",
  "Julie",
  "Even",
  "Frida",
  "Yusuf",
  "Vilde",
  "Sindre",
  "Aisha",
  "Martin",
  "Live",
  "Jakob",
  "Mina",
  "Oskar",
  "Tiril",
  "Hassan",
  "Linnea",
  "Eirik",
  "Sigrid",
  "Anders",
  "Marte",
  "Daniel",
  "Helene",
  "Fredrik",
  "Aurora",
  "Bilal",
  "Ragnhild",
  "Vegard",
  "Malin",
  "Kasper",
];
const GEN_LAST = [
  "Hansen",
  "Johansen",
  "Larsen",
  "Andersen",
  "Pedersen",
  "Kristiansen",
  "Jensen",
  "Karlsen",
  "Johnsen",
  "Pettersen",
  "Eriksen",
  "Haugen",
  "Hagen",
  "Johannessen",
  "Andreassen",
  "Jacobsen",
  "Jørgensen",
  "Halvorsen",
  "Henriksen",
  "Lund",
  "Sørensen",
  "Moen",
  "Gundersen",
  "Iversen",
  "Strand",
  "Svendsen",
  "Knutsen",
  "Martinsen",
  "Paulsen",
  "Bakken",
  "Mathisen",
  "Amundsen",
  "Nguyen",
  "Hussain",
  "Rasmussen",
  "Aasen",
  "Myhre",
  "Vik",
  "Tveit",
  "Sandvik",
  "Rønning",
  "Ødegård",
  "Brekke",
  "Holm",
  "Ahmadi",
];

function hashOf(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** `count` made-up names for `seed`, none of them in `exclude`. */
export function generatedNames(
  seed: string,
  count: number,
  exclude: ReadonlySet<string> = new Set(),
): string[] {
  const total = GEN_FIRST.length * GEN_LAST.length;
  // Walk the first × last grid by a golden-ratio step on both axes, so names
  // next to each other differ in both. (A third of the grid per step, as
  // before Phase 19 S3c, gave three surnames on repeat.) Coprime with the
  // grid size, so the walk visits every name once.
  const near = (n: number) => {
    let k = Math.round(n * 0.618);
    while (gcd(k, n) !== 1) k += 1;
    return k;
  };
  let step = GEN_FIRST.length * near(GEN_LAST.length) + near(GEN_FIRST.length);
  while (gcd(step, total) !== 1) step += 1;
  const taken = new Set([...exclude, ...people.map((p) => p.name)]);
  const out: string[] = [];
  let i = hashOf(seed) % total;
  for (let tries = 0; out.length < count && tries < total; tries += 1) {
    const name = `${GEN_FIRST[i % GEN_FIRST.length]} ${
      GEN_LAST[Math.floor(i / GEN_FIRST.length)]
    }`;
    if (!taken.has(name)) {
      taken.add(name);
      out.push(name);
    }
    i = (i + step) % total;
  }
  return out;
}

const initialsOfName = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

// Same experience and same `going`, same list: memoised so every card and
// "Se deltakere" build it once.
const attendeeMemo = new Map<string, MockAttendee[]>();

export function attendeesForExperience(expId: string): MockAttendee[] {
  const rows = attendeesByExperience[expId] ?? [];
  const going = experienceById(expId)?.going ?? rows.length;
  const key = `${expId}:${going}`;
  let list = attendeeMemo.get(key);
  if (!list) {
    const built: Omit<MockAttendee, "shown">[] = [...rows];
    const names = new Set(built.map((a) => a.name));
    for (const [name, initials] of ATTENDEE_POOL) {
      if (built.length >= going) break;
      if (names.has(name)) continue;
      names.add(name);
      built.push({ id: `${expId}-${initials}`, name, initials, isHost: false });
    }
    const more = generatedNames(expId, going - built.length, names);
    more.forEach((name, i) =>
      built.push({
        id: `${expId}-g${i + 1}`,
        name,
        initials: initialsOfName(name),
        isHost: false,
      }),
    );
    list = built.map((a) => ({ ...a, shown: SHOWN_ATTENDEES.has(a.name) }));
    attendeeMemo.set(key, list);
  }
  return list.map((a) => ({ ...a }));
}

export type MockReview = {
  id: string;
  placeId: string;
  author: string;
  /** Where the reviewer lives (info walk D2), as on an experience review;
   *  your own review leaves it out. */
  area?: string;
  rating: number;
  when: string;
  text: string;
};

export const reviews: MockReview[] = [
  {
    id: "r1",
    placeId: "p1",
    author: "Kari N.",
    area: "Tøyen",
    rating: 5,
    when: "2 uker siden",
    text: "Beste kaffen på Løkka. Rolig om morgenen.",
  },
  {
    id: "r2",
    placeId: "p1",
    author: "Ola H.",
    area: "Torshov",
    rating: 4,
    when: "1 måned siden",
    text: "God stemning, men kan bli fullt i helgene.",
  },
  {
    id: "r3",
    placeId: "p2",
    author: "Ingrid S.",
    area: "Grünerløkka",
    rating: 5,
    when: "3 dager siden",
    text: "Koselig bokkafé med et godt utvalg.",
  },
  {
    id: "r4",
    placeId: "p2",
    author: "Erik H.",
    area: "Torshov",
    rating: 5,
    when: "1 uke siden",
    text: "Rolig sted å lese. Kaffen er god og ingen maser.",
  },
  {
    id: "r5",
    placeId: "p3",
    author: "Sofie L.",
    area: "Torshov",
    rating: 4,
    when: "2 uker siden",
    text: "Godt utvalg av naturvin. Kan bli trangt fredag kveld.",
  },
  {
    id: "r6",
    placeId: "p3",
    author: "Jonas B.",
    area: "Sagene",
    rating: 5,
    when: "1 måned siden",
    text: "Kunnskapsrike folk bak baren.",
  },
  {
    id: "r7",
    placeId: "p4",
    author: "Erik H.",
    area: "Bjørvika",
    rating: 5,
    when: "1 uke siden",
    text: "Fikk fikset girene på en halvtime og lærte litt selv.",
  },
  {
    id: "r8",
    placeId: "p4",
    author: "Kari N.",
    area: "Tøyen",
    rating: 5,
    when: "3 uker siden",
    text: "Vennlige folk. Ta med sykkelen og spør om hjelp.",
  },
  {
    id: "r9",
    placeId: "p5",
    author: "Ingrid S.",
    area: "Torshov",
    rating: 5,
    when: "2 uker siden",
    text: "Fin tur langs elva med mye å se.",
  },
  {
    id: "r10",
    placeId: "p5",
    author: "Per O.",
    area: "Torshov",
    rating: 4,
    when: "1 måned siden",
    text: "Fint, men glatt på steinene etter regn.",
  },
  {
    id: "r11",
    placeId: "p6",
    author: "Nina D.",
    area: "Torshov",
    rating: 5,
    when: "5 dager siden",
    text: "Rolig verksted og god hjelp ved dreieskiva.",
  },
  {
    id: "r12",
    placeId: "p6",
    author: "Maria M.",
    area: "Sagene",
    rating: 4,
    when: "1 måned siden",
    text: "Morsomt, men glaseringen tar tid før koppen er ferdig.",
  },
  {
    id: "r13",
    placeId: "p7",
    author: "Ola H.",
    area: "St. Hanshaugen",
    rating: 5,
    when: "1 uke siden",
    text: "Tre stopp og mye god mat. Kom sulten.",
  },
  {
    id: "r14",
    placeId: "p7",
    author: "Ingrid S.",
    area: "Grünerløkka",
    rating: 4,
    when: "2 måneder siden",
    text: "Litt venting mellom stoppene.",
  },
  {
    id: "r15",
    placeId: "p8",
    author: "Kari N.",
    area: "Grünerløkka",
    rating: 5,
    when: "3 dager siden",
    text: "Guiden kunne mye om plantene i Palmehuset.",
  },
  {
    id: "r16",
    placeId: "p8",
    author: "Erik H.",
    area: "Grønland",
    rating: 4,
    when: "1 måned siden",
    text: "Fint, men ta med varme klær ute.",
  },
  {
    id: "r17",
    placeId: "p9",
    author: "Sofie L.",
    area: "St. Hanshaugen",
    rating: 5,
    when: "1 uke siden",
    text: "Rolige timer og god plass på matta.",
  },
  {
    id: "r18",
    placeId: "p9",
    author: "Nina D.",
    area: "Tøyen",
    rating: 5,
    when: "3 uker siden",
    text: "Fin start på dagen.",
  },
  {
    id: "r19",
    placeId: "p10",
    author: "Jonas B.",
    area: "Sentrum",
    rating: 5,
    when: "2 uker siden",
    text: "Fin tur på fjorden. Mannskapet forklarte alt.",
  },
  {
    id: "r20",
    placeId: "p10",
    author: "Maria M.",
    area: "Grønland",
    rating: 4,
    when: "1 måned siden",
    text: "Kaldt på vannet, så ta med lue.",
  },
  {
    id: "r21",
    placeId: "p11",
    author: "Per O.",
    area: "Sentrum",
    rating: 5,
    when: "4 dager siden",
    text: "Guiden fikk bildene til å leve. Verdt kvelden.",
  },
  {
    id: "r22",
    placeId: "p11",
    author: "Ola H.",
    area: "Ekeberg",
    rating: 4,
    when: "3 uker siden",
    text: "Mye folk, men god omvisning.",
  },
  {
    id: "r23",
    placeId: "p12",
    author: "Erik H.",
    area: "Bjørvika",
    rating: 4,
    when: "2 uker siden",
    text: "Lærerikt om hvordan Bjørvika ble bygget.",
  },
  {
    id: "r24",
    placeId: "p12",
    author: "Sofie L.",
    area: "Grønland",
    rating: 4,
    when: "2 måneder siden",
    text: "Interessant, men litt kort.",
  },
  {
    id: "r25",
    placeId: "p13",
    author: "Nina D.",
    area: "Tøyen",
    rating: 5,
    when: "1 uke siden",
    text: "Lærte å blande garam masala fra bunnen.",
  },
  {
    id: "r26",
    placeId: "p13",
    author: "Kari N.",
    area: "Sentrum",
    rating: 5,
    when: "1 måned siden",
    text: "Fikk med krydder hjem. Koselig gjeng.",
  },
  {
    id: "r27",
    placeId: "p14",
    author: "Ingrid S.",
    area: "Sentrum",
    rating: 5,
    when: "2 uker siden",
    text: "Rolig salong og hyggelige folk.",
  },
  {
    id: "r28",
    placeId: "p14",
    author: "Maria M.",
    area: "Frogner",
    rating: 4,
    when: "1 måned siden",
    text: "Fornøyd, men det var vanskelig å få time.",
  },
];

const placeReviewIndex = lazyIndex(
  () => reviews.length,
  () => {
    const byPlace = indexBy(reviews, (r) => r.placeId);
    const rating = new Map<string, { score: number; count: number }>();
    return { byPlace, rating };
  },
);

export function reviewsForPlace(placeId: string): MockReview[] {
  return [...(placeReviewIndex().byPlace.get(placeId) ?? [])];
}

/** A place's rating and review count, from its reviews (one source). */
export function placeRating(placeId: string): { score: number; count: number } {
  const idx = placeReviewIndex();
  let r = idx.rating.get(placeId);
  if (!r) {
    r = ratingOf(idx.byPlace.get(placeId) ?? []);
    idx.rating.set(placeId, r);
  }
  return { ...r };
}

// ── Experience reviews (MOCK; founder request 2026-11-06). The rating line's
// count and score are derived from this list (reviewsForExperience), never
// stored separately. Not a review contract (BLOCKED_CONTRACT_GAP).
export type MockExperienceReview = {
  id: string;
  experienceId: string;
  author: string;
  area: string;
  rating: number;
  when: string;
  text: string;
};

export const experienceReviews: MockExperienceReview[] = [
  {
    id: "er1",
    experienceId: "e1",
    author: "Kari N.",
    area: "Sagene",
    rating: 5,
    when: "1 uke siden",
    text: "Fin start på dagen. Maria får alle med i praten uten at det blir kleint.",
  },
  {
    id: "er2",
    experienceId: "e1",
    author: "Ola H.",
    area: "Grünerløkka",
    rating: 5,
    when: "2 uker siden",
    text: "Kom alene og gikk derfra med to nye bekjente. Kaffen var god også.",
  },
  {
    id: "er3",
    experienceId: "e1",
    author: "Ingrid S.",
    area: "Tøyen",
    rating: 4,
    when: "1 måned siden",
    text: "Hyggelig, men litt trangt rundt bordet da vi var mange.",
  },
  {
    id: "er4",
    experienceId: "e2",
    author: "Per O.",
    area: "Torshov",
    rating: 5,
    when: "3 dager siden",
    text: "Gode samtaler og folk som faktisk har lest boka.",
  },
  {
    id: "er5",
    experienceId: "e2",
    author: "Sofie L.",
    area: "St. Hanshaugen",
    rating: 5,
    when: "3 uker siden",
    text: "Åse leder samtalen rolig og lar alle slippe til.",
  },
  {
    id: "er6",
    experienceId: "e2",
    author: "Erik H.",
    area: "Grønland",
    rating: 4,
    when: "2 måneder siden",
    text: "Fin gjeng. Litt for kort tid til å komme gjennom alt.",
  },
  {
    id: "er7",
    experienceId: "e3",
    author: "Nina D.",
    area: "Torshov",
    rating: 5,
    when: "2 uker siden",
    text: "Tom forklarer uten å bli høytidelig. Lærte mye om hvordan vinene lages.",
  },
  {
    id: "er8",
    experienceId: "e3",
    author: "Jonas B.",
    area: "Tøyen",
    rating: 4,
    when: "1 måned siden",
    text: "Spennende viner. Smårettene var små, så spis litt før du kommer.",
  },
  {
    id: "er9",
    experienceId: "e3",
    author: "Maria M.",
    area: "Grünerløkka",
    rating: 5,
    when: "2 måneder siden",
    text: "En av de beste kveldene i høst.",
  },
  {
    id: "er10",
    experienceId: "e4",
    author: "Sofie L.",
    area: "Majorstuen",
    rating: 5,
    when: "4 dager siden",
    text: "Rolig tempo som lovet. Ingen blir hengende alene bak.",
  },
  {
    id: "er11",
    experienceId: "e4",
    author: "Erik H.",
    area: "Frogner",
    rating: 4,
    when: "2 uker siden",
    text: "Fin runde i parken. Mørkt om kvelden, så ta med refleks.",
  },
  {
    id: "er12",
    experienceId: "e4",
    author: "Kari N.",
    area: "Sagene",
    rating: 5,
    when: "1 måned siden",
    text: "Endelig en løpegruppe der det er lov å prate underveis.",
  },
  {
    id: "er13",
    experienceId: "e5",
    author: "Ola H.",
    area: "Grünerløkka",
    rating: 5,
    when: "1 uke siden",
    text: "Nina lærte oss tre nye spill på én kveld. Veldig hyggelig.",
  },
  {
    id: "er14",
    experienceId: "e5",
    author: "Ingrid S.",
    area: "Tøyen",
    rating: 4,
    when: "3 uker siden",
    text: "Bra utvalg av spill. Kan bli litt høylytt mot slutten.",
  },
  {
    id: "er15",
    experienceId: "e5",
    author: "Per O.",
    area: "Torshov",
    rating: 5,
    when: "1 måned siden",
    text: "Perfekt for oss som er nye i byen.",
  },
  {
    id: "er16",
    experienceId: "e6",
    author: "Jonas B.",
    area: "Tøyen",
    rating: 5,
    when: "5 dager siden",
    text: "Per ser motiver overalt. Jeg tok bedre bilder med mobilen enn på lenge.",
  },
  {
    id: "er17",
    experienceId: "e6",
    author: "Sofie L.",
    area: "St. Hanshaugen",
    rating: 5,
    when: "2 uker siden",
    text: "Fint tempo og gode tips underveis.",
  },
  {
    id: "er18",
    experienceId: "e6",
    author: "Kari N.",
    area: "Sagene",
    rating: 4,
    when: "1 måned siden",
    text: "Lærerikt. Skulle gjerne hatt litt mer tid på slutten.",
  },
];

const experienceReviewIndex = lazyIndex(
  () => experienceReviews.length,
  () => indexBy(experienceReviews, (r) => r.experienceId),
);

export function reviewsForExperience(id: string): MockExperienceReview[] {
  return [...(experienceReviewIndex().get(id) ?? [])];
}

/** Average stars and count of a review list (what the rating line shows). */
export function ratingOf(list: readonly { rating: number }[]): {
  score: number;
  count: number;
} {
  const count = list.length;
  const score = count ? list.reduce((s, r) => s + r.rating, 0) / count : 0;
  return { score, count };
}

// ── Sessions (MOCK): the upcoming times of an experience, from its `when`
// (the first session) and `repeat`, relative to `now`, so availability, the
// join card and the "Når" filter agree and never show stale dates. Places
// left: the first session uses `going`; later ones are demo values. Not a
// booking contract (BLOCKED_CONTRACT_GAP).
export type MockSession = {
  id: string;
  start: Date;
  end: Date;
  spotsLeft: number;
};

const WEEKDAY_SHORT = ["Søn", "Man", "Tir", "Ons", "Tor", "Fre", "Lør"];
const WHEN_RE =
  /^(I dag|I morgen|Man|Tir|Ons|Tor|Fre|Lør|Søn)\s+(\d{1,2})[:.](\d{2})$/;

/** Start of the first session described by a `when` label ("Ons 09.00"). */
export function firstSessionStart(when: string, now: Date): Date | null {
  const m = WHEN_RE.exec(when);
  if (!m) return null;
  const d = new Date(now);
  d.setHours(Number(m[2]), Number(m[3]), 0, 0);
  if (m[1] === "I dag") return d;
  if (m[1] === "I morgen") {
    d.setDate(d.getDate() + 1);
    return d;
  }
  let diff = (WEEKDAY_SHORT.indexOf(m[1] ?? "") - now.getDay() + 7) % 7;
  if (diff === 0 && d.getTime() <= now.getTime()) diff = 7;
  d.setDate(d.getDate() + diff);
  return d;
}

/** A picked date plus the time from a `when` label ("Lør 18.00"). */
function startOnDate(iso: string, when: string): Date | null {
  const t = /(\d{1,2})[:.](\d{2})$/.exec(when);
  const [y, m, d] = iso.split("-").map(Number);
  if (!t || !y || !m || !d) return null;
  return new Date(y, m - 1, d, Number(t[1]), Number(t[2]));
}

const LATER_FILL = [0.5, 0.25, 0.75];

export function sessionsFor(
  exp: MockExperience,
  now: Date = new Date(),
  count = 4,
): MockSession[] {
  const first = exp.firstDate
    ? startOnDate(exp.firstDate, exp.when)
    : firstSessionStart(exp.when, now);
  if (!first) return [];
  // An Arrangement runs once: one session per day, `days` days in a row.
  const isEvent = exp.format === "event";
  const stepDays = isEvent ? 1 : exp.repeat === "Månedlig" ? 28 : 7;
  const total = isEvent
    ? Math.max(1, exp.days ?? 1)
    : exp.repeat === "Gjentas ikke"
      ? 1
      : count;
  return Array.from({ length: total }, (_, i) => {
    const start = new Date(first);
    start.setDate(first.getDate() + i * stepDays);
    const end = new Date(start.getTime() + exp.durationMin * 60_000);
    const taken =
      i === 0
        ? exp.going
        : Math.min(
            exp.capacity - 1,
            Math.round(exp.capacity * (LATER_FILL[(i - 1) % 3] ?? 0.5)),
          );
    return {
      id: `${exp.id}-s${i + 1}`,
      start,
      end,
      spotsLeft: Math.max(0, exp.capacity - taken),
    };
  });
}

export type MockGroup = {
  id: string;
  name: string;
  about: string;
  memberCount: number;
  members: string[]; // initials
  cover: PhotoRef; // MOCK cover photo (bundled LIBRARY key, or a phone photo)
  photos: PhotoRef[]; // MOCK gallery, cover first
  // Created by the viewer in Legg til (src/fixtures/created.ts): they are in it.
  mine?: boolean;
  // Phase 18: "Regler", in the group's own words (written by its creator in
  // the Gruppe wizard). MOCK text for the fixture groups; not app rules.
  rules?: string;
  // Phase 19: what the group is about (catalogue ids, the first is its
  // interest), where it meets (a place) and its group chat. No map pin
  // (founder 2026-11-08).
  interestId?: InterestId;
  interests: InterestId[];
  homePlaceId?: string;
  chatId?: string;
};

export const groups: MockGroup[] = [
  {
    id: "g1",
    interestId: "kaffe",
    interests: ["kaffe"],
    homePlaceId: "p1",
    chatId: "c-g1",
    name: "Morgenkaffe-gjengen",
    about: "Folk som møtes til morgenkaffe på Løkka.",
    rules:
      "Alle er velkomne, også om du kommer alene. Si fra i chatten om du ikke rekker det.",
    memberCount: 34,
    members: ["MM", "TT", "ÅK", "JB", "ND"],
    cover: "group-coffee",
    photos: ["group-coffee", "venue-cafe"],
  },
  {
    id: "g2",
    interestId: "litteratur",
    interests: ["litteratur"],
    homePlaceId: "p2",
    chatId: "c-g2",
    name: "Løkka Lesesirkel",
    about: "Månedlig lesesirkel på Grünerløkka.",
    rules: "Les så mye du rekker, ingen spoilere i chatten før møtet.",
    memberCount: 18,
    members: ["ÅK", "PO", "IS"],
    cover: "group-books",
    photos: ["group-books", "venue-books"],
  },
  {
    id: "g3",
    interestId: "vin",
    interests: ["vin"],
    homePlaceId: "p3",
    chatId: "c-g3",
    name: "Naturvin-klubben",
    about: "Vi smaker naturvin sammen én gang i måneden.",
    rules: "Ta med noe å spise til å dele. Vi bytter på hvem som velger vin.",
    memberCount: 52,
    members: ["TT", "MM", "KN"],
    cover: "group-wine",
    photos: ["group-wine", "group-wine-2"],
  },
];

const groupIndex = lazyIndex(
  () => groups.length,
  () => firstBy(groups, (g) => g.id),
);

export function groupById(id: string): MockGroup | undefined {
  return groupIndex().get(id);
}

/** Everyone in a group by name (MOCK): `memberCount` names, so "N medlemmer"
 *  and the member list agree. Made up in a fixed order per group. */
export function groupMemberNames(group: MockGroup): string[] {
  return generatedNames(group.id, group.memberCount);
}

// MOCK chat list. BLOCKED_CONTRACT_GAP: not a real realtime/messaging backend.
// `type` uses the documented chat types (reconciled docs §4: byrom, business,
// experience, group-swipe, user-created, DM, marketplace) and `access` the
// documented access modes (Åpen / Lukket / Kun invitasjon, PDF p10). They are
// display labels only — no membership, join lifecycle, admin rule, delivery or
// read receipt is implemented. Archived chats are read-only (PDF p10).
export type MockChatType =
  | "experience"
  | "place"
  | "business"
  | "group_swipe"
  | "user_created"
  | "dm"
  | "marketplace";
export type MockChatAccess = "open" | "closed" | "invite_only";

export const CHAT_TYPE_LABEL: Record<MockChatType, string> = {
  experience: "Opplevelse-chat",
  place: "Steds-chat",
  business: "Bedrifts-chat",
  group_swipe: "Gruppe-sveip",
  user_created: "Gruppechat",
  dm: "Direktemelding",
  marketplace: "Markedsplass-chat",
};
export const CHAT_ACCESS_LABEL: Record<MockChatAccess, string> = {
  open: "Åpen",
  closed: "Lukket",
  invite_only: "Kun invitasjon",
};

export type MockChat = {
  id: string;
  name: string;
  last: string;
  time: string;
  unread: number;
  type: MockChatType;
  access: MockChatAccess;
  status: "active" | "archived";
  // An experience chat is pinned to its experience.
  pinnedExperienceId?: string;
  // A place / business chat belongs to its place.
  placeId?: string;
  // A direct message: the person it is with (`people`).
  personId?: string;
  // false = the viewer is not in it yet: hidden from the chat list until they
  // join from the experience or place page (or Sveip). Absent = a member.
  member?: boolean;
  members?: number; // MOCK count, not real social proof
  initials: string;
  archivedNote?: string; // e.g. "avsluttet 12. juli"
};

export const chats: MockChat[] = [
  {
    id: "c1",
    name: "Morgenkaffe & prat",
    last: "Sofie: Vi sees på onsdag kl. 09.00 ☕",
    time: "18.42",
    unread: 2,
    type: "experience",
    access: "open",
    status: "active",
    pinnedExperienceId: "e1", // e1 = "Morgenkaffe & prat"
    members: 7,
    initials: "MK",
  },
  {
    id: "c2",
    name: "Maria Movik",
    last: "Takk for sist 😊",
    time: "I går",
    unread: 0,
    type: "dm",
    access: "invite_only",
    status: "active",
    personId: "u1", // Maria Movik
    initials: "MM",
  },
  {
    id: "c3",
    name: "Morgenløp-gjengen",
    last: "Noen som løper i regnet?",
    time: "Man",
    unread: 0,
    type: "user_created",
    access: "closed",
    status: "active",
    members: 12,
    initials: "MG",
  },
  {
    id: "c4",
    name: "Grünerløkka Bokcafé",
    last: "Ny lesesirkel starter søndag",
    time: "I går",
    unread: 1,
    type: "place",
    access: "open",
    status: "active",
    placeId: "p2",
    members: 34,
    initials: "GB",
  },
  {
    id: "c5",
    name: "Oslo Kaffebar",
    last: "Nye bønner fra Colombia i dag",
    time: "Søn",
    unread: 0,
    type: "business",
    access: "open",
    status: "active",
    placeId: "p1",
    members: 58,
    initials: "OK",
  },
  {
    id: "c6",
    name: "Naturvin-smaking",
    last: "Takk for en fantastisk kveld!",
    time: "12. juli",
    unread: 0,
    type: "experience",
    access: "open",
    status: "archived",
    pinnedExperienceId: "e3",
    members: 14,
    initials: "NS",
    archivedNote: "avsluttet 12. juli",
  },
  // Chats the viewer can join (H2): one per experience and one per place.
  // c23 = this autumn's naturvin evenings (c6 above is July's, archived).
  {
    id: "c23",
    name: "Naturvin-smaking",
    last: "Tom: Torsdag smaker vi fem viner fra Loire.",
    time: "Ons",
    unread: 0,
    type: "experience",
    access: "open",
    status: "active",
    pinnedExperienceId: "e3",
    member: false,
    members: 12,
    initials: "NS",
  },
  {
    id: "c7",
    name: "Lesesirkel: nordisk krim",
    last: "Per: Har noen en ekstra kopi å låne bort?",
    time: "Fre",
    unread: 0,
    type: "experience",
    access: "closed",
    status: "active",
    pinnedExperienceId: "e2",
    member: false,
    members: 10,
    initials: "LK",
  },
  {
    id: "c8",
    name: "Kveldsjogg i Frognerparken",
    last: "Sofie: Jeg er med på tirsdag.",
    time: "Man",
    unread: 0,
    type: "experience",
    access: "open",
    status: "active",
    pinnedExperienceId: "e4",
    member: false,
    members: 7,
    initials: "KF",
  },
  {
    id: "c9",
    name: "Brettspillkveld",
    last: "Nina: Klart, bare meld henne på også.",
    time: "I går",
    unread: 0,
    type: "experience",
    access: "open",
    status: "active",
    pinnedExperienceId: "e5",
    member: false,
    members: 6,
    initials: "BK",
  },
  {
    id: "c10",
    name: "Fotovandring på Grünerløkka",
    last: "Kari: Gleder meg!",
    time: "09.12",
    unread: 0,
    type: "experience",
    access: "open",
    status: "active",
    pinnedExperienceId: "e6",
    member: false,
    members: 10,
    initials: "FG",
  },
  {
    id: "c11",
    name: "Kork & Kanne Vinbar",
    last: "Noen som vil dele en flaske fredag?",
    time: "Fre",
    unread: 0,
    type: "place",
    access: "open",
    status: "active",
    placeId: "p3",
    member: false,
    members: 41,
    initials: "KK",
  },
  {
    id: "c12",
    name: "Sofienberg Sykkelverksted",
    last: "Takk for hjelpen med girene.",
    time: "I går",
    unread: 0,
    type: "place",
    access: "open",
    status: "active",
    placeId: "p4",
    member: false,
    members: 23,
    initials: "SS",
  },
  {
    id: "c13",
    name: "Akerselva Vandring",
    last: "Flott høstvær i dag.",
    time: "Fre",
    unread: 0,
    type: "place",
    access: "open",
    status: "active",
    placeId: "p5",
    member: false,
    members: 18,
    initials: "AV",
  },
  {
    id: "c14",
    name: "Vulkan Keramikkstudio",
    last: "Ovnen er full til fredag.",
    time: "I går",
    unread: 0,
    type: "place",
    access: "open",
    status: "active",
    placeId: "p6",
    member: false,
    members: 27,
    initials: "VK",
  },
  {
    id: "c15",
    name: "Grünerløkka Mattur",
    last: "Bakeriet var et høydepunkt.",
    time: "Fre",
    unread: 0,
    type: "place",
    access: "open",
    status: "active",
    placeId: "p7",
    member: false,
    members: 35,
    initials: "GM",
  },
  {
    id: "c16",
    name: "Botanisk Hage Omvisning",
    last: "Kaktusene blomstrer nå.",
    time: "I går",
    unread: 0,
    type: "place",
    access: "open",
    status: "active",
    placeId: "p8",
    member: false,
    members: 29,
    initials: "BH",
  },
  {
    id: "c17",
    name: "Takåsen Yogastudio",
    last: "Husk egen matte hvis du har.",
    time: "Fre",
    unread: 0,
    type: "place",
    access: "open",
    status: "active",
    placeId: "p9",
    member: false,
    members: 22,
    initials: "TY",
  },
  {
    id: "c18",
    name: "Oslofjord Seiltur",
    last: "Varme klær anbefales.",
    time: "I går",
    unread: 0,
    type: "place",
    access: "open",
    status: "active",
    placeId: "p10",
    member: false,
    members: 16,
    initials: "OS",
  },
  {
    id: "c19",
    name: "Galleri Kveldslys",
    last: "Utstillingen var verdt turen.",
    time: "Fre",
    unread: 0,
    type: "place",
    access: "open",
    status: "active",
    placeId: "p11",
    member: false,
    members: 48,
    initials: "MG",
  },
  {
    id: "c20",
    name: "Barcode Arkitekturtur",
    last: "Lærerikt om byutviklingen.",
    time: "I går",
    unread: 0,
    type: "place",
    access: "open",
    status: "active",
    placeId: "p12",
    member: false,
    members: 14,
    initials: "BA",
  },
  {
    id: "c21",
    name: "Grønland Krydderverksted",
    last: "Takk for oppskriften på garam masala.",
    time: "Fre",
    unread: 0,
    type: "place",
    access: "open",
    status: "active",
    placeId: "p13",
    member: false,
    members: 31,
    initials: "GK",
  },
  {
    id: "c22",
    name: "Frogner Skjønnhetssalong",
    last: "Hyggelig betjening som alltid.",
    time: "I går",
    unread: 0,
    type: "place",
    access: "open",
    status: "active",
    placeId: "p14",
    member: false,
    members: 19,
    initials: "FS",
  },
  // The fixture groups' own chats (Phase 19): not joined, so the Chat tab
  // lists one only after the viewer joins it from the group page.
  {
    id: "c-g1",
    name: "Morgenkaffe-gjengen",
    last: "Tar med en kollega som nettopp har flyttet til Løkka, håper det går fint.",
    time: "I går",
    unread: 0,
    type: "user_created",
    access: "open",
    status: "active",
    member: false,
    members: 34,
    initials: "MG",
  },
  {
    id: "c-g2",
    name: "Løkka Lesesirkel",
    last: "Jeg har lest den ferdig og sier ingenting.",
    time: "I går",
    unread: 0,
    type: "user_created",
    access: "open",
    status: "active",
    member: false,
    members: 18,
    initials: "LL",
  },
  {
    id: "c-g3",
    name: "Naturvin-klubben",
    last: "Jeg tar med ost og brød.",
    time: "I går",
    unread: 0,
    type: "user_created",
    access: "closed",
    status: "active",
    member: false,
    members: 52,
    initials: "NK",
  },
];

// Chats by experience and by place, every status, in list order; the status
// is checked on each call, so archiving a chat needs no rebuild.
const chatIndex = lazyIndex(
  () => chats.length,
  () => ({
    byId: firstBy(chats, (c) => c.id),
    byExperience: indexBy(chats, (c) => c.pinnedExperienceId),
    byPlace: indexBy(chats, (c) => c.placeId),
  }),
);

/** The chat of an experience (pinned to it), if it has one. */
export function chatForExperience(expId: string): MockChat | undefined {
  return chatIndex()
    .byExperience.get(expId)
    ?.find((c) => c.status === "active");
}

/** The chat that belongs to a place, if it has one. */
export function chatForPlace(placeId: string): MockChat | undefined {
  return chatIndex()
    .byPlace.get(placeId)
    ?.find((c) => c.status === "active");
}

// MOCK message logs per chat (DEMO ONLY — no realtime, no delivery/read state).
// BLOCKED_CONTRACT_GAP: no certified message DTO. `mine` flags the demo viewer's
// own lines; `author` is a display name only.
export type MockMessage = {
  id: string;
  author: string;
  initials: string;
  text: string;
  time: string;
  mine: boolean;
};

export const messagesByChat: Record<string, MockMessage[]> = {
  c1: [
    {
      id: "m1",
      author: "Sofie",
      initials: "SO",
      text: "Hei! Gleder meg til morgenkaffen på onsdag ☕",
      time: "17.30",
      mine: false,
    },
    {
      id: "m2",
      author: "Ola",
      initials: "OL",
      text: "Samme her! Noen som vil ta en tur etterpå?",
      time: "17.34",
      mine: true,
    },
    {
      id: "m3",
      author: "Jonas",
      initials: "JO",
      text: "Jeg stikker innom brenneriet på hjørnet på veien.",
      time: "17.40",
      mine: false,
    },
    // Two from Jonas within five minutes: the one run of incoming messages
    // in the fixtures, so the thread's grouping (threadRows: name once, face
    // on the last bubble) shows somewhere (emulator check 2026-12-25).
    {
      id: "m3b",
      author: "Jonas",
      initials: "JO",
      text: "Sier ifra om de har kanelboller i dag.",
      time: "17.42",
      mine: false,
    },
    {
      id: "m4",
      author: "Sofie",
      initials: "SO",
      text: "Vi sees på onsdag kl. 09.00!",
      time: "18.42",
      mine: false,
    },
  ],
  c2: [
    {
      id: "m1",
      author: "Maria",
      initials: "MM",
      text: "Det var en fin kveld 🙌",
      time: "I går",
      mine: false,
    },
    {
      id: "m2",
      author: "Ola",
      initials: "OL",
      text: "Enig! Vi tar en tur igjen snart.",
      time: "I går",
      mine: true,
    },
    {
      id: "m3",
      author: "Maria",
      initials: "MM",
      text: "Takk for sist 😊",
      time: "I går",
      mine: false,
    },
  ],
  c3: [
    {
      id: "m1",
      author: "Ketil",
      initials: "KE",
      text: "Noen som løper i regnet?",
      time: "Man",
      mine: false,
    },
    {
      id: "m2",
      author: "Ola",
      initials: "OL",
      text: "Jeg er med hvis det letter litt 🌧️",
      time: "Man",
      mine: true,
    },
  ],
  c4: [
    {
      id: "m40",
      author: "Grünerløkka Bokcafé",
      initials: "GB",
      text: "Ny lesesirkel starter søndag kl. 18.00 — nordisk krim denne gangen.",
      time: "I går",
      mine: false,
    },
  ],
  c5: [
    {
      id: "m50",
      author: "Oslo Kaffebar",
      initials: "OK",
      text: "Nye bønner fra Colombia i dag. Kom innom og smak!",
      time: "Søn",
      mine: false,
    },
  ],
  c6: [
    {
      id: "m60",
      author: "Nina",
      initials: "NI",
      text: "Takk for en fantastisk kveld!",
      time: "12. juli",
      mine: false,
    },
  ],
  c23: [
    {
      id: "m300",
      author: "Tom",
      initials: "TT",
      text: "Torsdag smaker vi fem viner fra Loire.",
      time: "Ons",
      mine: false,
    },
    {
      id: "m301",
      author: "Ingrid",
      initials: "IS",
      text: "Blir det småretter i år også?",
      time: "Ons",
      mine: false,
    },
    {
      id: "m302",
      author: "Tom",
      initials: "TT",
      text: "Ja, én til hver vin.",
      time: "Ons",
      mine: false,
    },
  ],
  c7: [
    {
      id: "m200",
      author: "Åse",
      initials: "ÅK",
      text: "Neste bok er «Snømannen». Vi tar første halvdel søndag.",
      time: "Fre",
      mine: false,
    },
    {
      id: "m201",
      author: "Per",
      initials: "PO",
      text: "Har noen en ekstra kopi å låne bort?",
      time: "Fre",
      mine: false,
    },
  ],
  c8: [
    {
      id: "m202",
      author: "Jonas",
      initials: "JB",
      text: "Vi møtes ved Monolitten 17.55. Ta med refleks.",
      time: "Man",
      mine: false,
    },
    {
      id: "m203",
      author: "Sofie",
      initials: "SL",
      text: "Jeg er med på tirsdag.",
      time: "Man",
      mine: false,
    },
  ],
  c9: [
    {
      id: "m204",
      author: "Nina",
      initials: "ND",
      text: "Denne uka spiller vi Wingspan og Codenames.",
      time: "I går",
      mine: false,
    },
    {
      id: "m205",
      author: "Ola",
      initials: "OH",
      text: "Kan jeg ta med en venn?",
      time: "I går",
      mine: false,
    },
    {
      id: "m206",
      author: "Nina",
      initials: "ND",
      text: "Klart, bare meld henne på også.",
      time: "I går",
      mine: false,
    },
  ],
  c10: [
    {
      id: "m207",
      author: "Per",
      initials: "PO",
      text: "Mobilkamera holder fint. Vi starter ved fontenen.",
      time: "09.10",
      mine: false,
    },
    {
      id: "m208",
      author: "Kari",
      initials: "KN",
      text: "Gleder meg!",
      time: "09.12",
      mine: false,
    },
  ],
  c11: [
    {
      id: "m209",
      author: "Kork & Kanne Vinbar",
      initials: "KK",
      text: "Ny naturvin fra Loire på glass denne uka.",
      time: "Fre",
      mine: false,
    },
    {
      id: "m210",
      author: "Kari",
      initials: "KN",
      text: "Noen som vil dele en flaske fredag?",
      time: "Fre",
      mine: false,
    },
  ],
  c12: [
    {
      id: "m211",
      author: "Sofienberg Sykkelverksted",
      initials: "SS",
      text: "Åpent verksted torsdag kl. 17.",
      time: "I går",
      mine: false,
    },
    {
      id: "m212",
      author: "Ola",
      initials: "OH",
      text: "Takk for hjelpen med girene.",
      time: "I går",
      mine: false,
    },
  ],
  c13: [
    {
      id: "m213",
      author: "Akerselva Vandring",
      initials: "AV",
      text: "Søndagsrunde fra Vaterland kl. 12.",
      time: "Fre",
      mine: false,
    },
    {
      id: "m214",
      author: "Sofie",
      initials: "SL",
      text: "Flott høstvær i dag.",
      time: "Fre",
      mine: false,
    },
  ],
  c14: [
    {
      id: "m215",
      author: "Vulkan Keramikkstudio",
      initials: "VK",
      text: "Glaseringskveld onsdag. Ta med egne ting.",
      time: "I går",
      mine: false,
    },
    {
      id: "m216",
      author: "Erik",
      initials: "EH",
      text: "Ovnen er full til fredag.",
      time: "I går",
      mine: false,
    },
  ],
  c15: [
    {
      id: "m217",
      author: "Grünerløkka Mattur",
      initials: "GM",
      text: "Ny rute med tre stopp på Løkka.",
      time: "Fre",
      mine: false,
    },
    {
      id: "m218",
      author: "Ingrid",
      initials: "IS",
      text: "Bakeriet var et høydepunkt.",
      time: "Fre",
      mine: false,
    },
  ],
  c16: [
    {
      id: "m219",
      author: "Botanisk Hage Omvisning",
      initials: "BH",
      text: "Omvisning i Palmehuset lørdag.",
      time: "I går",
      mine: false,
    },
    {
      id: "m220",
      author: "Nina",
      initials: "ND",
      text: "Kaktusene blomstrer nå.",
      time: "I går",
      mine: false,
    },
  ],
  c17: [
    {
      id: "m221",
      author: "Takåsen Yogastudio",
      initials: "TY",
      text: "Rolig yin-time søndag kveld.",
      time: "Fre",
      mine: false,
    },
    {
      id: "m222",
      author: "Kari",
      initials: "KN",
      text: "Husk egen matte hvis du har.",
      time: "Fre",
      mine: false,
    },
  ],
  c18: [
    {
      id: "m223",
      author: "Oslofjord Seiltur",
      initials: "OS",
      text: "Siste tur før vinteropplag 15. november.",
      time: "I går",
      mine: false,
    },
    {
      id: "m224",
      author: "Ola",
      initials: "OH",
      text: "Varme klær anbefales.",
      time: "I går",
      mine: false,
    },
  ],
  c19: [
    {
      id: "m225",
      author: "Galleri Kveldslys",
      initials: "MG",
      text: "Kveldsomvisning torsdag kl. 19.",
      time: "Fre",
      mine: false,
    },
    {
      id: "m226",
      author: "Sofie",
      initials: "SL",
      text: "Utstillingen var verdt turen.",
      time: "Fre",
      mine: false,
    },
  ],
  c20: [
    {
      id: "m227",
      author: "Barcode Arkitekturtur",
      initials: "BA",
      text: "Neste tur starter ved Operaen.",
      time: "I går",
      mine: false,
    },
    {
      id: "m228",
      author: "Erik",
      initials: "EH",
      text: "Lærerikt om byutviklingen.",
      time: "I går",
      mine: false,
    },
  ],
  c21: [
    {
      id: "m229",
      author: "Grønland Krydderverksted",
      initials: "GK",
      text: "Kurs i indisk krydderblanding lørdag.",
      time: "Fre",
      mine: false,
    },
    {
      id: "m230",
      author: "Ingrid",
      initials: "IS",
      text: "Takk for oppskriften på garam masala.",
      time: "Fre",
      mine: false,
    },
  ],
  c22: [
    {
      id: "m231",
      author: "Frogner Skjønnhetssalong",
      initials: "FS",
      text: "Ledige timer fredag ettermiddag.",
      time: "I går",
      mine: false,
    },
    {
      id: "m232",
      author: "Nina",
      initials: "ND",
      text: "Hyggelig betjening som alltid.",
      time: "I går",
      mine: false,
    },
  ],
  "c-g1": [
    {
      id: "m-c-g1-1",
      author: "Maria",
      initials: "MM",
      text: "Noen som blir med på kaffen onsdag? Jeg tar med kanelboller.",
      time: "19.12",
      mine: false,
    },
    {
      id: "m-c-g1-2",
      author: "Jonas",
      initials: "JB",
      text: "Jeg kommer, men må gå litt før ti.",
      time: "19.20",
      mine: false,
    },
    {
      id: "m-c-g1-3",
      author: "Nina",
      initials: "ND",
      text: "Tar med en kollega som nettopp har flyttet til Løkka, håper det går fint.",
      time: "20.03",
      mine: false,
    },
  ],
  "c-g2": [
    {
      id: "m-c-g2-1",
      author: "Åse",
      initials: "ÅK",
      text: "Hvor langt har dere kommet i boka? Jeg er på kapittel tolv.",
      time: "17.45",
      mine: false,
    },
    {
      id: "m-c-g2-2",
      author: "Per",
      initials: "PO",
      text: "Halvveis. Ingen spoilere før søndag, takk.",
      time: "18.02",
      mine: false,
    },
    {
      id: "m-c-g2-3",
      author: "Ingrid",
      initials: "IS",
      text: "Jeg har lest den ferdig og sier ingenting.",
      time: "18.10",
      mine: false,
    },
  ],
  "c-g3": [
    {
      id: "m-c-g3-1",
      author: "Tom",
      initials: "TT",
      text: "Hvem velger flasker til torsdag? Er det ikke Kari sin tur?",
      time: "12.30",
      mine: false,
    },
    {
      id: "m-c-g3-2",
      author: "Kari",
      initials: "KN",
      text: "Jo, det er meg. Det blir noe oransje fra Slovenia og noe med bobler.",
      time: "13.05",
      mine: false,
    },
    {
      id: "m-c-g3-3",
      author: "Maria",
      initials: "MM",
      text: "Jeg tar med ost og brød.",
      time: "13.11",
      mine: false,
    },
  ],
};

// A chat row's preview is its thread's last message (walk 2026-12-25: c1's
// row said «… kl 09 ☕», the thread «… kl 09!»). A row that names who wrote
// it keeps doing so; your own line goes without a name (a new account sees
// it from someone else, chatMessagesFor). The catalogue's chats are built
// the same way (catalog/build.ts).
for (const chat of chats) {
  const m = messagesByChat[chat.id]?.at(-1);
  if (!m) continue;
  const named = /^[^:]+: /.test(chat.last);
  chat.last =
    named && !m.mine ? `${m.author.split(" ")[0]}: ${m.text}` : m.text;
}

export function messagesForChat(chatId: string): MockMessage[] {
  return messagesByChat[chatId] ?? [];
}

export function chatById(id: string): MockChat | undefined {
  return chatIndex().byId.get(id);
}

// ── Profile (MOCK — visual only, NO account/session/reputation backend) ──────
// BLOCKED_CONTRACT_GAP: there is no identity, trust, follow graph, review or
// creator-progression model in the certified contract. Every field below is
// demo art laid out per the design (PDF p12). Counts are NOT real social proof;
// `creatorPath` is illustrative copy only — no thresholds are evaluated.
// The four roles (TP-D-004): Utforsker / Skaper / Bedrift / Enterprise. Copy and
// the Skaper lock are from the onboarding role step (PDF p2).
export type MockPersonaKey = "explorer" | "creator" | "business" | "enterprise";

export type MockVisited = {
  placeId: string; // references `places`
  when: string; // MOCK human label, not a stored timestamp
};

// One row in the profile's Opplevelser tab (PDF p12): hosted or attended.
export type MockProfileActivity = {
  experienceId: string; // references `experiences`
  role: "Arrangert" | "Deltok";
  /** How many days ago it was (MOCK); shown as a date, «19. des.». */
  daysAgo: number;
};

export type MockProfileReview = {
  placeId: string; // references `places`
  stars: number; // MOCK 1–5
  text: string;
  when: string; // MOCK human label
};

// One row in "Mine planer" (REQUIRED_V1). MOCK — no attendance lifecycle.
export type MockPlanState = "upcoming" | "past" | "cancelled" | "waitlisted";
export type MockPlan = {
  experienceId: string; // references `experiences`
  state: MockPlanState;
  note: string; // MOCK line, e.g. "Du er påmeldt"
};

export const PERSONAS: {
  key: MockPersonaKey;
  label: string;
  hint: string;
  icon: string;
  locked?: boolean;
}[] = [
  {
    key: "explorer",
    label: "Utforsker",
    hint: "Finn steder og folk i nærheten",
    icon: "compass-outline",
  },
  {
    key: "creator",
    label: "Skaper",
    hint: "Arranger opplevelser. Se kravene.",
    icon: "color-palette-outline",
    locked: true,
  },
  {
    key: "business",
    label: "Bedrift",
    hint: "Vis fram stedet ditt",
    icon: "tp-business",
  },
  {
    key: "enterprise",
    label: "Enterprise",
    hint: "For bedrifter med flere steder",
    icon: "business-outline",
  },
];

export const profile = {
  name: "Ola Nordmann",
  age: 29, // MOCK
  handle: "@ola",
  bio: "Kaffeelsker · alltid klar for en fotowalk",
  avatar: "person-ola" as const, // key into fixtures/images LIBRARY
  memberSince: "Medlem siden 2024", // MOCK label
  // MOCK follow lists (ids from `people`), not a real follow graph. Profil's
  // Følgere / Følger / Venner (PDF p12) are counted from these lists: who
  // follows you, and who you follow when the session starts (src/lib/following.ts
  // keeps follows made after that). Venner = both ways.
  followerIds: ["u1", "u2", "u3", "u5", "u6", "u7"] as string[],
  followingIds: ["u3", "u4", "u5"] as string[],
  interests: ["Kaffe", "Jazz", "Fotografi", "Brettspill"], // MOCK tags
  // "Veien til Skaper" card (PDF p12/p14). Illustrative copy only — the real
  // creator criteria are not defined (master spec §10: do not fabricate tiers).
  creatorPath: { hosted: 2, required: 3, rating: "4,8" },
  activity: [
    // Every fixture experience names its own host, so the account only went
    // to them (info walk 2026-12-26: an «Arrangert» row with a made-up
    // rating and head count contradicted Fotovandring's page).
    { experienceId: "e6", role: "Deltok", daysAgo: 6 },
    { experienceId: "e3", role: "Deltok", daysAgo: 13 },
    // Went to an earlier Morgenkaffe: Maria hosts it and the next one is in
    // plans (phone walk 2026-12-24: it read as hosted by both).
    { experienceId: "e1", role: "Deltok", daysAgo: 20 },
  ] as MockProfileActivity[],
  // Places the user has "been" — MOCK history, references real place fixtures.
  visited: [
    { placeId: "p1", when: "Sist uke" },
    { placeId: "p2", when: "For 2 uker siden" },
    { placeId: "p3", when: "Forrige måned" },
    { placeId: "p4", when: "I fjor" },
  ] as MockVisited[],
  plans: [
    { experienceId: "e1", state: "upcoming", note: "Du er påmeldt" },
    { experienceId: "e5", state: "upcoming", note: "Du er påmeldt" },
    // No queue position: the spec has no waitlist order (review C3, 0492).
    { experienceId: "e2", state: "waitlisted", note: "På ventelisten" },
    { experienceId: "e3", state: "past", note: "Du deltok" },
    { experienceId: "e4", state: "cancelled", note: "Avlyst av verten" },
  ] as MockPlan[],
  reviews: [
    {
      placeId: "p1",
      stars: 5,
      text: "Beste flat white i byen.",
      when: "I går",
    },
    {
      placeId: "p3",
      stars: 4,
      text: "Rolig og fint, litt trangt på kvelden.",
      when: "Forrige uke",
    },
  ] as MockProfileReview[],
};

// ── People (MOCK — demo neighbours, NO social graph / follow backend) ────────
// BLOCKED_CONTRACT_GAP: there is no person entity, follow edge, mutual-friends
// count, or discovery ranking in the certified contract. `avatar` keys into the
// bundled image LIBRARY (fixtures/images) — stand-in portraits, not real people.
// `mutuals`/`interests`/`area` are demo art; following is local demo state only.
export type MockPerson = {
  id: string;
  name: string;
  handle: string;
  avatar: LibraryKey;
  area: string; // MOCK Oslo neighbourhood label
  bio: string;
  mutuals: number; // MOCK shared-friends count (not a real graph)
  interests: string[]; // MOCK tags, not a canonical taxonomy
  /** MOCK verified badge (user 2026-11-27, Varsler's Filtrer "Verifisert");
   *  no verification rule exists (BLOCKED_CONTRACT_GAP). */
  verified?: boolean;
  /** MOCK profile cover (user 2026-12-18, 0861): a few hand-written people
   *  picked one; the others show the plain band. */
  cover?: LibraryKey;
  /** MOCK Kjønn and Nasjonalitet (user 2026-12-18: hand-written people get
   *  them, shown like your own). Onboarding's answers; none = not given. */
  gender?: string;
  nationalities?: string[];
  /** MOCK usernames on other networks (0870), shown as link pills. */
  socials?: Partial<
    Record<
      | "instagram"
      | "tiktok"
      | "snapchat"
      | "x"
      | "facebook"
      | "linkedin"
      | "youtube",
      string
    >
  >;
};

export const people: MockPerson[] = [
  {
    id: "u1",
    name: "Maria Movik",
    handle: "@maria",
    avatar: "person-maria",
    area: "Grünerløkka",
    gender: "Kvinne",
    nationalities: ["Norge"],
    bio: "Kaffeentusiast og vert for morgenkaffen. Elsker å møte nye folk.",
    mutuals: 4,
    interests: ["Kaffe", "Fotografi", "Bakst"],
    verified: true,
    cover: "venue-cafe-2",
    socials: { instagram: "maria.movik.tp", tiktok: "maria.movik.tp" },
  },
  {
    id: "u2",
    name: "Jonas Berg",
    handle: "@jonasb",
    avatar: "person-jonas",
    area: "Tøyen",
    gender: "Mann",
    nationalities: ["Norge", "Sverige"],
    bio: "Løper, syklist og kaffedrikker. Ofte på kafeen på hjørnet.",
    mutuals: 2,
    interests: ["Løping", "Sykkel", "Kaffe"],
    cover: "river-1",
    socials: { instagram: "jonasberg.tp", linkedin: "jonasberg-tp" },
  },
  {
    id: "u3",
    name: "Åse Kvam",
    handle: "@asek",
    avatar: "person-ase",
    area: "Sofienberg",
    gender: "Kvinne",
    nationalities: ["Norge"],
    bio: "Bokorm. Leder lesesirkelen for nordisk krim.",
    mutuals: 1,
    interests: ["Litteratur", "Diskusjon", "Vin"],
    cover: "venue-books-2",
  },
  {
    id: "u4",
    name: "Sofie Lind",
    handle: "@sofie",
    avatar: "person-sofie",
    area: "Grünerløkka",
    gender: "Kvinne",
    nationalities: ["Danmark"],
    bio: "Musikkelsker og konsertgjenger. Alltid klar for en jazzkveld.",
    mutuals: 3,
    interests: ["Konserter", "Jazz", "Vin"],
  },
  {
    id: "u5",
    name: "Erik Haug",
    handle: "@erikh",
    avatar: "person-erik",
    area: "Grønland",
    gender: "Mann",
    nationalities: ["Norge", "Pakistan"],
    bio: "Hobbykokk og krydderjeger. Driver et lite sykkelverksted på si.",
    mutuals: 0,
    interests: ["Matlaging", "Sykkel", "Verksted"],
  },
  {
    id: "u6",
    name: "Nina Dahl",
    handle: "@ninad",
    avatar: "person-nina",
    area: "Torshov",
    gender: "Ikke-binær",
    nationalities: ["Norge"],
    bio: "Naturvin, lange turer og helgeklatring.",
    mutuals: 2,
    interests: ["Vin", "Friluftsliv", "Klatring"],
    verified: true,
  },
  {
    id: "u7",
    name: "Tom Tangen",
    handle: "@tomt",
    avatar: "person-tom",
    area: "Vulkan",
    gender: "Mann",
    nationalities: ["Polen"],
    bio: "Jobber med vin og liker å forklare hvordan den lages. Vert for naturvinkveldene.",
    mutuals: 1,
    interests: ["Vin", "Mat", "Kortreist"],
  },
  {
    id: "u8",
    name: "Per Olsen",
    handle: "@perfoto",
    avatar: "person-per",
    area: "Grünerløkka",
    gender: "Vil ikke si",
    nationalities: [],
    bio: "Fotograf som liker gatelivet på Løkka. Viser gjerne enkle grep for bedre bilder.",
    mutuals: 0,
    interests: ["Fotografi", "Byvandring", "Kaffe"],
  },
];

const personIndex = lazyIndex(
  () => people.length,
  () => firstBy(people, (p) => p.id),
);

export function personById(id: string | undefined): MockPerson | undefined {
  return id ? personIndex().get(id) : undefined;
}

// ── Marketplace (MOCK — B2B collaboration listings, NO commerce backend) ──
// Per the design (PDF p15–p16) and master spec §13, Marketplace is a B2B
// collaboration space for creators, businesses and enterprises — venues,
// creators, sponsorships, co-hosting and brand deals — not a consumer goods
// market. BLOCKED_CONTRACT_GAP: there is no listing, offer, contract, pricing
// or payment model in the certified contract. `terms` is a display string only;
// nothing can be requested, signed or paid.
export type MockListingType =
  | "Lokale"
  | "Skaper"
  | "Sponsing"
  | "Samarrangement"
  | "Merkevare";

export const LISTING_TYPES: MockListingType[] = [
  "Lokale",
  "Skaper",
  "Sponsing",
  "Samarrangement",
  "Merkevare",
];

export type MockListing = {
  id: string;
  title: string;
  type: MockListingType;
  terms: string; // MOCK display label, e.g. "Gratis mot eksponering"
  cover: LibraryKey;
  photos: LibraryKey[]; // MOCK gallery, cover first (at least two)
  owner: string;
  ownerMeta: string; // MOCK, e.g. "Verifisert bedrift"
  tags: string[];
  details: { label: string; value: string }[]; // MOCK display rows
  description: string;
  // The owner's Venteliste (PDF p18): how many collaborations the listing
  // takes, how many are taken, and who waits, in the order they joined. MOCK;
  // the count shown is the list length. No auto-accept or queue rule.
  capacity?: number;
  taken?: number;
  waitlist?: MockWaitlistEntry[];
};

export type MockWaitlistEntry = {
  name: string;
  role: "Skaper" | "Bedrift" | "Lokale";
  avatar: LibraryKey;
  joined: string; // MOCK display label, e.g. "Påmeldt 12. juli"
};

export const listings: MockListing[] = [
  {
    id: "m1",
    title: "Intimt jazzcafé-lokale",
    type: "Lokale",
    terms: "Gratis mot eksponering",
    cover: "venue-music",
    photos: ["venue-music", "venue-bar-2"],
    owner: "Oslo Kaffebar",
    ownerMeta: "Verifisert bedrift",
    tags: ["Intimt", "Jazz", "Livemusikk"],
    details: [
      { label: "Tilgjengelig", value: "Kvelder og helger" },
      { label: "Kapasitet", value: "25 personer" },
      { label: "Utstyr", value: "PA-anlegg, lys, kjøkken" },
    ],
    description:
      "Koselig lokale i hjertet av Grünerløkka. Perfekt for intime konserter, smakinger eller workshops.",
    capacity: 5,
    taken: 5,
    waitlist: [
      {
        name: "Sofie Lind",
        role: "Skaper",
        avatar: "person-sofie",
        joined: "Påmeldt 12. juli",
      },
      {
        name: "Erik Haug",
        role: "Skaper",
        avatar: "person-erik",
        joined: "Påmeldt 14. juli",
      },
      {
        name: "Sentrum Scene",
        role: "Lokale",
        avatar: "venue-bar",
        joined: "Påmeldt 15. juli",
      },
      {
        name: "Per Olsen",
        role: "Skaper",
        avatar: "person-per",
        joined: "Påmeldt 18. juli",
      },
      {
        name: "Blå Stasjon",
        role: "Bedrift",
        avatar: "venue-bar-2",
        joined: "Påmeldt 20. juli",
      },
      {
        name: "Nina Dahl",
        role: "Skaper",
        avatar: "person-nina",
        joined: "Påmeldt 22. juli",
      },
    ],
  },
  {
    id: "m2",
    title: "Erfaren jazzvert",
    type: "Skaper",
    terms: "",
    cover: "person-maria",
    photos: ["person-maria", "venue-music"],
    owner: "Maria Movik",
    ownerMeta: "Skaper",
    tags: ["Samarrangement", "Jazz"],
    details: [
      { label: "Tilgjengelig", value: "Torsdag–lørdag" },
      { label: "Erfaring", value: "Arrangert 23 opplevelser" },
    ],
    description:
      "Leter etter et koselig lokale for jazzkvelder. Tar med eget publikum og musikere.",
  },
  {
    id: "m3",
    title: "Sponsoravtale: Live-jazz",
    type: "Sponsing",
    terms: "",
    cover: "venue-bar",
    photos: ["venue-bar", "venue-music"],
    owner: "Elvebredden Kulturfond",
    ownerMeta: "Enterprise",
    tags: ["Festival", "Jazz"],
    details: [
      { label: "Periode", value: "August" },
      { label: "Krav", value: "Logo på arrangement" },
    ],
    description:
      "Støtte til gratis jazzarrangementer i bydelen gjennom sommeren.",
  },
  {
    id: "m4",
    title: "Samarrangement: Kaffekurs",
    type: "Samarrangement",
    terms: "",
    cover: "venue-cafe",
    photos: ["venue-cafe", "venue-cafe-2"],
    owner: "Grünerløkka Bokcafé",
    ownerMeta: "Verifisert bedrift",
    tags: ["Kurs", "Kaffe"],
    details: [
      { label: "Rolle", value: "Primær / sekundær vert" },
      { label: "Kapasitet", value: "12 plasser" },
    ],
    description:
      "Vi har lokalet og bønnene — vi søker en vert som vil lære bort latte art.",
  },
  {
    id: "m5",
    title: "Brand-samarbeid: Keramikk",
    type: "Merkevare",
    terms: "Etter avtale",
    cover: "venue-workshop",
    photos: ["venue-workshop", "pottery-2"],
    owner: "Vulkan Keramikkstudio",
    ownerMeta: "Verifisert bedrift",
    tags: ["Keramikk", "Kreativt"],
    details: [{ label: "Format", value: "Workshop + innhold" }],
    description:
      "Ønsker å samarbeide med skapere om kveldsworkshops og innhold.",
  },
];

export function listingById(id: string): MockListing | undefined {
  return listings.find((l) => l.id === id);
}

// ── Marketplace-analyse and Samarbeidshistorikk (PDF p18), MOCK ─────────────
// Only the owner sees these. Every figure on Marketplace-analyse is computed
// from the lists below (src/features/marketplace/marketplaceStats.ts): views
// and requests from the published listings' numbers, collaborations and the
// average rating from the history. BLOCKED_CONTRACT_GAP: no analytics,
// collaboration or rating backend.
export type StatsRange = "Uke" | "Måned" | "Total";
export const STATS_RANGES: readonly StatsRange[] = ["Uke", "Måned", "Total"];

export type MyListingState = "Aktive" | "Utkast" | "Avsluttede";
/** The viewer's own listings (Mine listings) and their state. Listings
 *  published this session are added here by `created.ts` (createListing).
 *  Only m1 (Oslo Kaffebar, the account's own business): m2 is Maria Movik's
 *  and m3 Elvebredden Kulturfond's (review 2026-11-18 #18). */
export const myListingStates: Record<string, MyListingState> = {
  m1: "Aktive",
};

/** Views and requests per published listing and range. */
export const listingStats: Readonly<
  Record<string, Record<StatsRange, { views: number; requests: number }>>
> = {
  m1: {
    Uke: { views: 38, requests: 2 },
    Måned: { views: 124, requests: 8 },
    Total: { views: 431, requests: 26 },
  },
  m2: {
    Uke: { views: 21, requests: 1 },
    Måned: { views: 87, requests: 5 },
    Total: { views: 298, requests: 14 },
  },
};

/** Average time to answer a request, in hours. */
export const replyHours: Readonly<Record<StatsRange, number>> = {
  Uke: 3,
  Måned: 4,
  Total: 5,
};

/** Shape of "Forespørsler" over the range (relative bar heights, no values). */
export const requestBars: Readonly<Record<StatsRange, number[]>> = {
  Uke: [30, 55, 40, 70, 45, 60, 85],
  Måned: [35, 50, 42, 60, 58, 66, 52, 72, 78, 92],
  Total: [40, 46, 52, 48, 61, 58, 67, 72, 70, 79, 84, 90],
};

export type MockCollab = {
  id: string;
  title: string;
  partner: string;
  /** How long ago it ended (relative, so the list never goes stale). */
  daysAgo: number;
  status: "Fullført" | "Avsluttet";
  /** Your rating of the partner, when given. */
  rating?: number;
};

export const collabHistory: MockCollab[] = [
  {
    id: "ch1",
    title: "Jazzkveld på Blå",
    // Not Oslo Kaffebar: that is the account's own business, and rating it
    // was a self-review (review 2026-11-18 #18).
    partner: "Maria Movik",
    daysAgo: 5,
    status: "Fullført",
  },
  {
    id: "ch2",
    title: "Kaffekurs: Latte art",
    partner: "Grünerløkka Bokcafé",
    daysAgo: 19,
    status: "Fullført",
    rating: 5,
  },
  {
    id: "ch3",
    title: "Vinsmaking for nybegynnere",
    partner: "Kork & Kanne Vinbar",
    daysAgo: 26,
    status: "Avsluttet",
  },
  {
    id: "ch4",
    title: "Keramikk-kveld",
    partner: "Vulkan Keramikkstudio",
    daysAgo: 48,
    status: "Fullført",
    rating: 5,
  },
  {
    id: "ch5",
    title: "Brunsj og yoga",
    partner: "Takåsen Yogastudio",
    daysAgo: 75,
    status: "Fullført",
    rating: 4,
  },
  {
    id: "ch6",
    title: "Fotowalk langs Akerselva",
    partner: "Akerselva Vandring",
    daysAgo: 110,
    status: "Fullført",
    rating: 5,
  },
  {
    id: "ch7",
    title: "Krydderkurs",
    partner: "Grønland Krydderverksted",
    daysAgo: 160,
    status: "Avsluttet",
  },
];

// ── Notifications (MOCK — static demo activity, no real push/inbox) ──────────
// BLOCKED_CONTRACT_GAP: not a real notification feed. `minutesAgo` is a MOCK
// relative offset (demo), not a stored timestamp. Rendered Instagram-style.
export type NotificationType =
  | "join"
  | "message"
  | "review"
  | "follow"
  | "invite";

export type MockNotification = {
  id: string;
  type: NotificationType;
  actorName: string; // bolded actor (person or group)
  actorInitials: string; // avatar initials (no photos exist in fixtures)
  text: string; // Norwegian action text following the actor name
  minutesAgo: number; // MOCK relative time, not a real timestamp
  read: boolean;
  thumbnailTint?: string; // MOCK media placeholder tint (hex); no real images
  // What a tap opens: the fixture the notification names (src/lib/entityRoutes.ts).
  target: NotificationTarget;
};

export type NotificationTarget = {
  kind: "person" | "experience" | "group" | "place" | "reviews" | "chat";
  id: string;
};

export const MOCK_NOTIFICATIONS: MockNotification[] = [
  {
    id: "n1",
    type: "follow",
    actorName: "Jonas Berg",
    actorInitials: "JB",
    text: "begynte å følge deg.",
    minutesAgo: 25,
    read: false,
    target: { kind: "person", id: "u2" },
  },
  {
    id: "n2",
    type: "join",
    actorName: "Maria Movik",
    actorInitials: "MM",
    text: "ble med på «Morgenkaffe & prat».",
    minutesAgo: 120,
    read: false,
    target: { kind: "experience", id: "e1" },
    thumbnailTint: "#3B5B4A",
  },
  {
    id: "n3",
    type: "message",
    // A group chat the viewer is in (review 2026-11-18 JR2: it named a group
    // the viewer had not joined and opened its page, not the thread).
    actorName: "Morgenløp-gjengen",
    actorInitials: "MG",
    text: "Ny melding i gruppa.",
    minutesAgo: 480,
    read: true,
    target: { kind: "chat", id: "c3" },
  },
  {
    id: "n4",
    type: "invite",
    actorName: "Åse Kvam",
    actorInitials: "ÅK",
    // Her own debate night, which the viewer is not in yet (emulator check
    // 2026-12-25: e2, where they are on the waiting list, left Godta and
    // Avslå nothing to answer).
    text: "inviterte deg til «Debattkveld på Ordskiftet».",
    minutesAgo: 2880,
    read: false,
    target: { kind: "experience", id: "e-diskusjon" },
    thumbnailTint: "#4A5A7A",
  },
  // n8 and n9 (Phase 18): two more followers this week (both in
  // profile.followerIds), so Varsler shows same-kind notices collapsed.
  {
    id: "n8",
    type: "follow",
    actorName: "Erik Haug",
    actorInitials: "EH",
    text: "begynte å følge deg.",
    minutesAgo: 4000,
    read: true,
    target: { kind: "person", id: "u5" },
  },
  {
    id: "n5",
    type: "review",
    actorName: "Oslo Kaffebar",
    actorInitials: "OK",
    text: "fikk en ny anmeldelse.",
    minutesAgo: 4320,
    read: true,
    target: { kind: "reviews", id: "p1" },
    thumbnailTint: "#7A5A3B",
  },
  {
    id: "n6",
    type: "follow",
    actorName: "Nina Dahl",
    actorInitials: "ND",
    text: "begynte å følge deg.",
    minutesAgo: 6000,
    read: true,
    target: { kind: "person", id: "u6" },
  },
  {
    id: "n9",
    type: "follow",
    actorName: "Tom Tangen",
    actorInitials: "TT",
    text: "begynte å følge deg.",
    minutesAgo: 7000,
    read: true,
    target: { kind: "person", id: "u7" },
  },
  {
    id: "n7",
    type: "join",
    actorName: "Tom Tangen",
    actorInitials: "TT",
    text: "ble med på «Naturvin-smaking».",
    minutesAgo: 14400,
    read: true,
    target: { kind: "experience", id: "e3" },
    thumbnailTint: "#5A4A7A",
  },
];

// Relative-time label (MOCK). "5 min" / "3 t" / "2 d" / "3 u".
export function notificationTimeLabel(minutesAgo: number): string {
  if (minutesAgo < 60) return `${Math.max(1, Math.round(minutesAgo))} min`;
  const hours = Math.round(minutesAgo / 60);
  if (hours < 24) return `${hours} t`;
  const days = Math.round(minutesAgo / 1440);
  if (days < 7) return `${days} d`;
  return `${Math.round(minutesAgo / 10080)} u`;
}

// Instagram's activity sections (user 2026-12-19: «make the notification
// page look like Instagram»), from the notice's age alone.
export const NOTIFICATION_GROUPS = [
  "I dag",
  "I går",
  "Siste 7 dager",
  "Siste 30 dager",
  "Tidligere",
] as const;
export type NotificationGroup = (typeof NOTIFICATION_GROUPS)[number];

// Buckets a notification by age for Instagram-style section headers.
export function notificationGroup(minutesAgo: number): NotificationGroup {
  if (minutesAgo < 1440) return "I dag";
  if (minutesAgo < 2880) return "I går";
  if (minutesAgo < 10080) return "Siste 7 dager";
  if (minutesAgo < 43200) return "Siste 30 dager";
  return "Tidligere";
}

// Pure filter for the notifications list (MOCK — all state is in-memory demo).
// Removes rows the user dismissed / marked "ikke interessert", hides muted
// types, and optionally keeps only unread (respecting the local read set).
export type NotificationFilterState = {
  dismissedIds?: ReadonlySet<string>;
  notInterestedIds?: ReadonlySet<string>;
  mutedTypes?: ReadonlySet<NotificationType>;
  readIds?: ReadonlySet<string>;
  onlyUnread?: boolean;
};

export function visibleNotifications(
  all: readonly MockNotification[],
  state: NotificationFilterState = {},
): MockNotification[] {
  const {
    dismissedIds,
    notInterestedIds,
    mutedTypes,
    readIds,
    onlyUnread = false,
  } = state;
  return all.filter((n) => {
    if (dismissedIds?.has(n.id)) return false;
    if (notInterestedIds?.has(n.id)) return false;
    if (mutedTypes?.has(n.type)) return false;
    if (onlyUnread) {
      const isRead = readIds ? readIds.has(n.id) : n.read;
      if (isRead) return false;
    }
    return true;
  });
}

// ── Interest catalogue (Phase 19, founder 2026-11-08) ───────────────────────
// Built from the hand-written seeds in src/fixtures/catalog and appended after
// the legacy items (p1, e1, g1 … stay first). Its chats are not joined, so the
// Chat tab lists one only after the viewer joins it.
// The hosts the catalogue adds (fictional, with portraits) join `people`
// first, so every host and contact person resolves.
people.push(...CATALOG_PEOPLE);
const CATALOG = buildCatalog(
  SEEDS,
  {
    personName: (id) => personById(id)?.name,
    legacyGroupFor: (interest) =>
      groups.find((g) => g.interestId === interest)?.id,
    namesFor: (seed, count) => generatedNames(seed, count),
  },
  RESTAURANTS,
);
places.push(...CATALOG.places);
businesses.push(...CATALOG.businesses);
organizations.push(...CATALOG.organizations);
experiences.push(...CATALOG.experiences);
groups.push(...CATALOG.groups);
chats.push(...CATALOG.chats);
Object.assign(messagesByChat, CATALOG.messagesByChat);
reviews.push(...CATALOG.reviews);
experienceReviews.push(...CATALOG.experienceReviews);
Object.assign(attendeesByExperience, CATALOG.attendees);
