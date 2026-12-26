// Builds the interest catalogue's fixtures from hand-written seeds (Phase 19).
// Pure and deterministic: the same seeds give the same ids, chats, messages,
// reviews and defaults. src/fixtures/index.ts calls buildCatalog() at the end
// of the module (after `people` exists) and appends the result after the
// legacy items, so p1, e1 and g1 stay first. MOCK (BLOCKED_CONTRACT_GAP).
import { distanceMeters, formatDistance } from "@/lib/distance";
import { media } from "@/theme/media";

import { libImage } from "../images";
import type {
  ExperienceAccess,
  MockAttendee,
  MockBusiness,
  MockChat,
  MockChatAccess,
  MockChatType,
  MockExperience,
  MockExperienceReview,
  MockGroup,
  MockMessage,
  MockOrganization,
  MockPlace,
  MockReview,
  PlaceKind,
  PriceLevel,
  TimeWindow,
} from "../index";
import { AREAS, reviewerArea, seedHash } from "./areas";
import type { InterestId } from "./interests";
import type {
  ArrangementSeed,
  BedriftSeed,
  ByromSeed,
  ChatLineSeed,
  InterestSeed,
  OpplevelseSeed,
  OrganisasjonSeed,
  RestaurantSeed,
  VenueRef,
} from "./types";

// The seeds give nearly every item the same stars (5, 5, 4 → «4,7 · 3»;
// places «4,5 · 2»), so ratings could not tell items apart (info walk
// 2026-12-26 D1). A fixed rule per item spreads them: keep, raise the 4s,
// lower one 5, or lower every 5. A text only ever loses a star (its words
// stay true at 4) or gains one where it was a 4; every seed review stays
// here (varyReviews below then sets the count). MOCK, BLOCKED_CONTRACT_GAP.
function spreadReviews<T extends { rating: number }>(
  id: string,
  list: readonly T[],
): T[] {
  const out = list.map((r) => ({ ...r }));
  switch (seedHash(id) % 4) {
    case 1:
      return out.map((r) => (r.rating === 4 ? { ...r, rating: 5 } : r));
    case 2: {
      const i = out.findIndex((r) => r.rating === 5);
      if (i >= 0) out[i] = { ...out[i]!, rating: 4 };
      return out;
    }
    case 3:
      return out.map((r) => (r.rating === 5 ? { ...r, rating: 4 } : r));
    default:
      return out;
  }
}

// Every item had the same number of reviews (places 2, experiences 3), so a
// count told nothing apart (info walk 2026-12-26, left over). A fixed rule
// per item varies them: about one in six keeps only its first review (and
// shows «Ny»), one in six keeps its own, and the rest gain one to four short
// reviews from a shared pool, written to hold for any place or any
// experience (no product, price, hour or rule named). Reviewers are made-up
// «First L.» names, never a `people` name. MOCK, BLOCKED_CONTRACT_GAP.
type PoolReview = readonly [rating: number, text: string];

const PLACE_POOL: readonly PoolReview[] = [
  [5, "Koselig stemning og hyggelige folk. Kommer gjerne tilbake."],
  [4, "Fint sted å stikke innom. Kan bli litt fullt."],
  [5, "Et av favorittstedene mine i nærområdet."],
  [4, "Lett å finne fram, og vi ble godt tatt imot."],
  [5, "Tok med to venner hit, og alle ville komme igjen."],
  [3, "Helt greit, men ikke noe jeg går ut av min vei for."],
  [4, "God plass og rolig nok til å prate."],
  [5, "Akkurat sånn et nabolagssted skal være."],
  [4, "Hyggelig, men jeg skulle ønske jeg hadde funnet det før."],
  [5, "Var her første gang i går, er allerede tilbake."],
  [4, "Trivelig, og lett å komme til med kollektivt."],
  [3, "Litt bråkete da vi var der, ellers fint."],
  [5, "Alltid en god opplevelse å komme hit."],
  [4, "Bra sted å møte noen for første gang."],
  [5, "Et sted jeg tar med alle som kommer på besøk."],
  [4, "Fin atmosfære, særlig på kvelden."],
  [5, "Har blitt et fast stopp for meg i uka."],
  [4, "Litt bortgjemt, men verdt å lete etter."],
  [5, "Møtte en gammel venn her helt tilfeldig. Kommer tilbake."],
  [3, "Greit nok, men det var mer folk enn jeg likte."],
  [4, "Rolig på formiddagen, mer liv utover dagen."],
  [5, "Lett å bli sittende lenge her."],
  [4, "Fint for en kort pause midt i dagen."],
  [5, "Folk her er åpne og lette å snakke med."],
  [4, "Godt sted å starte en kveld med venner."],
  [5, "Føles som et lite fristed."],
  [3, "Helt ok, men jeg savnet litt mer stemning."],
  [4, "Fint sted, og greit å komme til med sykkel."],
  [5, "Varmt og inkluderende. Akkurat det jeg trengte."],
  [4, "Liker at det er så avslappet her."],
  [5, "Vi var en stor gjeng, og det gikk helt fint."],
  [4, "Trivelig, selv om det var litt trangt da vi kom."],
  [5, "Kommer hit hver gang jeg er i området."],
  [4, "Fin plass å sitte og se på folk."],
  [5, "Et sted med sjel. Anbefales."],
  [3, "Ok for en kort stund, men jeg ble ikke lenge."],
  [4, "Hyggelig, og lett å finne en plass å sitte."],
  [5, "Perfekt for en rolig ettermiddag."],
  [4, "Gikk innom på en tilfeldighet og ble positivt overrasket."],
  [5, "Har tatt med familien flere ganger nå."],
];

const EXPERIENCE_POOL: readonly PoolReview[] = [
  [5, "Godt organisert, og verten fikk alle til å føle seg velkomne."],
  [4, "Hyggelig gjeng. Gikk litt fort, ville gjerne hatt mer tid."],
  [5, "Møtte nye folk og fikk lyst til å bli med igjen."],
  [3, "Greit, men gruppen ble litt stor for min smak."],
  [5, "Akkurat passe tempo og god stemning hele veien."],
  [4, "Kom alene og gikk hjem med to nye bekjente."],
  [5, "Verten var flink til å ta med alle i samtalen."],
  [4, "Fin opplevelse. Litt vanskelig å finne møtestedet."],
  [5, "Lavterskel og hyggelig. Anbefales."],
  [4, "God stemning, men startet noen minutter sent."],
  [5, "Det beste jeg har vært med på på lenge."],
  [3, "Hyggelig nok, men ikke helt det jeg ventet."],
  [5, "Følte meg velkommen fra første minutt."],
  [4, "Trivelig, og lett å komme i prat med folk."],
  [5, "Lærte mye og hadde det gøy samtidig."],
  [4, "Fin gjeng, og verten hadde god oversikt."],
  [5, "Hadde aldri gjort dette før, men følte meg trygg hele tiden."],
  [4, "Godt opplegg. Skulle gjerne vært litt lenger."],
  [5, "Kom med en venn, dro hjem med flere."],
  [3, "Greit, men det ble mye venting underveis."],
  [4, "Avslappet stemning og lett å henge med."],
  [5, "Verten var engasjert og fikk alle med."],
  [4, "Hyggelig, selv om vi var færre enn jeg trodde."],
  [5, "Blir med igjen neste gang, uten tvil."],
  [4, "Fint for deg som vil bli kjent med nye folk."],
  [5, "Et av høydepunktene i måneden min."],
  [3, "Ok opplevelse, men litt for lite struktur for meg."],
  [4, "God balanse mellom å gjøre noe og å prate."],
  [5, "Varm og inkluderende gruppe. Anbefales."],
  [4, "Litt nervøs i starten, men det gikk fort over."],
  [5, "Gikk derfra med et stort smil."],
  [4, "Godt planlagt, og alle fikk komme til orde."],
  [5, "Akkurat det jeg trengte etter en lang uke."],
  [3, "Fint nok, men ikke helt mitt tempo."],
  [4, "Hyggelig, og godt forklart fra start."],
  [5, "Kom hjem med nye venner og gode minner."],
  [4, "Trivelig. Tar med meg en venn neste gang."],
  [5, "Imponert over hvor godt alt var lagt til rette."],
  [4, "Lett å komme inn i gruppen, selv alene."],
  [5, "Ga meg lyst til å prøve mer av dette."],
];

const POOL_STRIDE = 11;

const POOL_NAMES = [
  "Ingrid S.",
  "Henrik L.",
  "Amira H.",
  "Jonas B.",
  "Sofie R.",
  "Eirik M.",
  "Leah T.",
  "Kristian N.",
  "Ylva D.",
  "Omar F.",
  "Tuva G.",
  "Sander J.",
  "Hedda P.",
  "Mikkel A.",
  "Nora V.",
  "Fredrik E.",
  "Selma K.",
  "Viktor O.",
] as const;

const POOL_WHEN = [
  "5 dager siden",
  "1 uke siden",
  "3 uker siden",
  "1 måned siden",
  "2 måneder siden",
  "3 måneder siden",
] as const;

/** −1: keep only the first review; 0: keep them; n: add n from the pool. */
export function reviewCountChange(id: string): number {
  const k = seedHash(`${id}:count`) % 6;
  return k === 0 ? -1 : k === 1 ? 0 : k - 1;
}

/** The item's own reviews, cut to one or grown from the pool. */
function varyReviews<T extends { rating: number }>(
  id: string,
  list: T[],
  pool: readonly PoolReview[],
  extra: (r: {
    author: string;
    rating: number;
    when: string;
    text: string;
  }) => T,
): T[] {
  const change = reviewCountChange(id);
  if (change < 0) return list.slice(0, 1);
  // A stride, not the next texts in a row: neighbouring items took
  // overlapping runs of the same pool (each pool 40 texts, a stride that
  // shares no factor with 40; leftover 1109).
  const start = seedHash(`${id}:pool`) % pool.length;
  const added: T[] = [];
  for (let i = 0; i < change; i += 1) {
    const [rating, text] = pool[(start + i * POOL_STRIDE) % pool.length]!;
    added.push(
      extra({
        author: POOL_NAMES[(seedHash(id) + i * 7) % POOL_NAMES.length]!,
        rating,
        when: POOL_WHEN[(seedHash(`${id}:when`) + i) % POOL_WHEN.length]!,
        text,
      }),
    );
  }
  return [...list, ...added];
}

export type Catalog = {
  places: MockPlace[];
  businesses: MockBusiness[];
  organizations: MockOrganization[];
  experiences: MockExperience[];
  groups: MockGroup[];
  chats: MockChat[];
  messagesByChat: Record<string, MockMessage[]>;
  reviews: MockReview[];
  experienceReviews: MockExperienceReview[];
  attendees: Record<string, Omit<MockAttendee, "shown">[]>;
};

export type BuildContext = {
  /** A person's full name (hosts are people in `people`). */
  personName: (id: string) => string | undefined;
  /** A legacy group for an interest, when the seed has none (g1 for Kaffe). */
  legacyGroupFor: (interest: InterestId) => string | undefined;
  /** Made-up names (generatedNames in index.ts). */
  namesFor: (seed: string, count: number) => string[];
};

// Grünerløkka, the demo map centre: the legacy distance fields count from it.
const CENTRE = AREAS[0]!.coord;

const KIND_SUFFIX: Record<PlaceKind, string> = {
  bedrift: "b",
  organisasjon: "o",
  byrom: "r",
};

const KIND_DEFAULTS: Record<
  PlaceKind,
  {
    source: string;
    audiences: string[];
    durationMin: number;
    timeOfDay: string[];
  }
> = {
  bedrift: {
    source: "Kilde: eier-innsendt",
    audiences: ["Alenereisende", "Par", "Lokalkjente"],
    durationMin: 90,
    timeOfDay: ["ettermiddag", "kveld"],
  },
  organisasjon: {
    source: "Kilde: organisasjonen",
    audiences: ["Store grupper", "Lokalkjente"],
    durationMin: 120,
    timeOfDay: ["kveld"],
  },
  byrom: {
    source: "Kilde: OpenStreetMap + redaksjonelt",
    audiences: ["Barn", "Store grupper", "Førstegangsbesøkende"],
    durationMin: 60,
    timeOfDay: ["morgen", "ettermiddag", "kveld"],
  },
};

const ACCESS_TO_CHAT: Record<ExperienceAccess, MockChatAccess> = {
  Alle: "open",
  "Godkjennes av deg": "closed",
  "Kun invitasjon": "invite_only",
};

const CHAT_TIMES = ["08.42", "09.15", "11.03", "13.27", "16.50", "18.34"];

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/** "Nina Dahl" → "Nina D." (how an experience names its host). */
const hostLabel = (name: string) => {
  const [first, last] = name.split(" ");
  return last ? `${first} ${last[0]}.` : (first ?? name);
};

const priceLevelFor = (nok: number): PriceLevel =>
  nok <= 150 ? 1 : nok <= 500 ? 2 : 3;

/** The "Når" window of a `when` label (a rolling weekday or I dag / I morgen). */
export function dayFor(when: string): TimeWindow {
  if (when.startsWith("I dag")) return "I dag";
  if (when.startsWith("I morgen")) return "I morgen";
  return /^(Lør|Søn)\b/.test(when) ? "Helg" : "Denne uka";
}

function messages(chatId: string, lines: readonly ChatLineSeed[]) {
  return lines.map(
    ([author, text, time], i): MockMessage => ({
      id: `m-${chatId}-${i + 1}`,
      author,
      initials: initialsOf(author),
      text,
      time: time ?? CHAT_TIMES[i % CHAT_TIMES.length]!,
      mine: false,
    }),
  );
}

function chatFrom(
  base: Pick<MockChat, "id" | "name" | "type" | "access"> &
    Partial<Pick<MockChat, "placeId" | "pinnedExperienceId" | "members">>,
  lines: readonly ChatLineSeed[],
  out: Catalog,
) {
  const msgs = messages(base.id, lines);
  const last = msgs[msgs.length - 1];
  out.chats.push({
    ...base,
    last: last?.text ?? "",
    time: "I går",
    unread: 0,
    status: "active",
    // Not joined: the Chat tab lists it only once the viewer joins.
    member: false,
    initials: initialsOf(base.name),
  });
  out.messagesByChat[base.id] = msgs;
}

export function buildCatalog(
  seeds: readonly InterestSeed[],
  ctx: BuildContext,
  restaurants: readonly RestaurantSeed[] = [],
): Catalog {
  const out: Catalog = {
    places: [],
    businesses: [],
    organizations: [],
    experiences: [],
    groups: [],
    chats: [],
    messagesByChat: {},
    reviews: [],
    experienceReviews: [],
    attendees: {},
  };

  // One place with its reviews, its business or organisation record and its
  // chat. The interest seeds' places and the extra restaurants share it.
  const addPlace = (
    kind: PlaceKind,
    p: BedriftSeed | OrganisasjonSeed | ByromSeed,
    id: string,
    slug: InterestId,
    recordId: string,
  ): MockPlace => {
    const d = KIND_DEFAULTS[kind];
    const distanceM = Math.round(distanceMeters(CENTRE, p.coord));
    const place: MockPlace = {
      id,
      name: p.name,
      category: p.category,
      kind,
      interestId: slug,
      ...(kind === "byrom" && "space" in p ? { space: p.space } : {}),
      photos: p.photos,
      distance: formatDistance(distanceM),
      distanceM,
      coord: p.coord,
      priceLevel: priceLevelFor(p.priceNok),
      priceNok: p.priceNok,
      vibes: p.vibes,
      blurb: p.blurb,
      // A fallback only: "Åpent nå" is read from `hours` (isPlaceOpen).
      openNow: p.openNow ?? true,
      tags: p.tags,
      about: p.about,
      address: p.address,
      hours: p.hours,
      ...(p.specialHours ? { specialHours: p.specialHours } : {}),
      accessibility: p.accessibility,
      source: d.source,
      placeStatus: "active",
      types: p.types,
      audiences: p.audiences ?? d.audiences,
      durationMin: p.durationMin ?? d.durationMin,
      timeOfDay: p.timeOfDay ?? d.timeOfDay,
      languages: p.languages ?? ["norsk", "engelsk"],
    };
    out.places.push(place);
    varyReviews(
      id,
      spreadReviews(
        id,
        p.reviews.map(([author, rating, when, text]) => ({
          author,
          rating,
          when,
          text,
        })),
      ),
      PLACE_POOL,
      (r) => r,
    ).forEach((r, i) => {
      const rid = `r-${id}-${i + 1}`;
      // Where the reviewer lives, near the place (info walk D2).
      out.reviews.push({
        id: rid,
        placeId: id,
        area: reviewerArea(p.coord, rid),
        ...r,
      });
    });
    if (kind === "bedrift" && "business" in p) {
      out.businesses.push({
        id: recordId,
        name: p.business.name,
        category: p.category,
        verified: p.business.verified,
        about: p.business.about,
        address: p.address,
        hours: p.hours,
        placeId: id,
      });
    }
    if (kind === "organisasjon" && "org" in p) {
      out.organizations.push({
        id: recordId,
        placeId: id,
        name: p.org.name ?? p.name,
        form: p.org.form,
        about: p.org.about,
        activities: p.org.activities,
        contactPersonId: p.org.contactPersonId,
      });
    }
    const chatType: MockChatType = kind === "bedrift" ? "business" : "place";
    chatFrom(
      {
        id: `c-${id}`,
        name: p.name,
        type: chatType,
        access: "open",
        placeId: id,
      },
      p.chat,
      out,
    );
    return place;
  };

  for (const seed of seeds) {
    const slug = seed.interest;
    const placeIds: Partial<Record<PlaceKind, string>> = {};
    const placeOf = new Map<string, MockPlace>();

    for (const kind of ["bedrift", "organisasjon", "byrom"] as const) {
      const p = seed[kind];
      if (!p) continue;
      const id = `p-${slug}-${KIND_SUFFIX[kind]}`;
      const record = `${kind === "organisasjon" ? "o" : "b"}-${slug}`;
      const place = addPlace(kind, p, id, slug, record);
      placeIds[kind] = id;
      placeOf.set(id, place);
    }

    const venueId = (ref: VenueRef): string | undefined =>
      typeof ref === "string" ? placeIds[ref] : ref.placeId;
    const groupId = seed.gruppe ? `g-${slug}` : ctx.legacyGroupFor(slug);

    const addExperience = (
      e: OpplevelseSeed | ArrangementSeed,
      id: string,
      event: boolean,
    ) => {
      const placeId = venueId(e.venue);
      const venue = placeId ? placeOf.get(placeId) : undefined;
      const hostName = ctx.personName(e.hostId) ?? e.hostId;
      const access = e.access ?? "Alle";
      const at = venue?.coord ?? AREAS[0]!.coord;
      // An event held where the interest's opplevelse also meets puts its
      // meeting point on the other side of the venue, so the pins stay apart.
      const sharesVenue =
        event &&
        seed.opplevelse !== undefined &&
        venueId(seed.opplevelse.venue) === placeId;
      const exp: MockExperience = {
        id,
        title: e.title,
        host: hostLabel(hostName),
        hostId: e.hostId,
        interestId: slug,
        when: e.when,
        ...(placeId ? { placeId } : {}),
        groupId: groupId ?? "",
        status: e.status ?? "open",
        capacity: e.capacity,
        going: e.going,
        ...(e.priceNok ? { priceNok: e.priceNok } : {}),
        day: dayFor(e.when),
        tags: e.tags,
        about: e.about,
        photos: e.photos.map(libImage),
        scrims: e.photos.map(() => media.base),
        category: e.category,
        duration: e.duration,
        durationMin: e.durationMin,
        languages: e.languages ?? ["Norsk"],
        included: e.included,
        vibes: e.vibes,
        energy: e.energy ?? "Middels",
        access,
        cancellation: e.cancellation ?? "Gratis frem til 24 t før",
        repeat: event
          ? "Gjentas ikke"
          : ((e as OpplevelseSeed).repeat ?? "Ukentlig"),
        types: e.types,
        audiences: e.audiences,
        // About 45 m north of the venue (south for an event sharing the
        // opplevelse's venue), so no two pins sit on each other.
        meetingPoint: {
          name: venue?.name ?? e.title,
          address: venue?.address ?? "",
          coord: [at[0], at[1] + (sharesVenue ? -0.0004 : 0.0004)],
        },
        itinerary: e.steps.map(([title, text, photo]) => ({
          title,
          text,
          photo: libImage(photo),
        })),
      };
      if (event) {
        const a = e as ArrangementSeed;
        exp.format = "event";
        exp.days = a.days;
        const org = venueId(a.organizer);
        if (org) exp.organizerPlaceId = org;
      }
      out.experiences.push(exp);
      out.attendees[id] = [
        {
          id: `a-${id}-host`,
          name: hostName,
          initials: initialsOf(hostName),
          isHost: true,
        },
      ];
      varyReviews(
        id,
        spreadReviews(
          id,
          e.reviews.map(([author, area, rating, when, text]) => ({
            author,
            area,
            rating,
            when,
            text,
          })),
        ),
        EXPERIENCE_POOL,
        (r) => ({ ...r, area: reviewerArea(at, `${id}:${r.author}`) }),
      ).forEach((r, i) =>
        out.experienceReviews.push({
          id: `er-${id}-${i + 1}`,
          experienceId: id,
          ...r,
        }),
      );
      chatFrom(
        {
          id: `c-${id}`,
          name: e.title,
          type: "experience",
          access: ACCESS_TO_CHAT[access],
          pinnedExperienceId: id,
        },
        e.chat,
        out,
      );
    };

    if (seed.opplevelse) addExperience(seed.opplevelse, `e-${slug}`, false);
    if (seed.arrangement)
      addExperience(seed.arrangement, `e-${slug}-arr`, true);

    if (seed.gruppe) {
      const g = seed.gruppe;
      const id = `g-${slug}`;
      const chatId = `c-${id}`;
      out.groups.push({
        id,
        name: g.name,
        about: g.about,
        memberCount: g.memberCount,
        members: ctx.namesFor(id, 5).map(initialsOf),
        cover: g.photos[0]!,
        photos: g.photos,
        rules: g.rules,
        interestId: slug,
        interests: [slug, ...(g.alsoInterests ?? [])],
        ...(venueId(g.home) ? { homePlaceId: venueId(g.home) } : {}),
        chatId,
      });
      chatFrom(
        {
          id: chatId,
          name: g.name,
          type: "user_created",
          access: g.access,
          // The group's chat: its members are the group's.
          members: g.memberCount,
        },
        g.chat,
        out,
      );
    }
  }

  // Restaurants (user 2026-11-10, "Add restaurants too"): extra Bedrift
  // places for food interests, on top of each interest's own set of six.
  for (const r of restaurants)
    addPlace("bedrift", r, `p-rest-${r.key}`, r.interest, `b-rest-${r.key}`);
  return out;
}
