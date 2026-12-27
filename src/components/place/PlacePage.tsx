// Place page (Phase 12 H5d), in the reference video's layout like the
// experience page: inset gallery with the photo viewer, centred name and
// description, a rating line built from the place's reviews, chips; icon rows
// (Adresse, Åpningstider, Prisnivå); Meny for a café, bar
// or restaurant (user 2026-11-10, MenuSection.tsx); Vurderinger; "Hvor du
// finner oss" with the map card; Samtalen; Flere steder i nærheten; Ting å
// vite (tilgjengelighet, spesielle åpningstider, kilde); footer links. Every
// fact once. MOCK fixture data; no booking or ranking (BLOCKED_CONTRACT_GAP).
import type { Href } from "expo-router";
import { useMemo, useRef, useState, type ComponentRef } from "react";
import {
  useSheetStageFirst,
  useSheetStageReady,
} from "@/components/map/sheetStage";
import { View } from "react-native";
// Rails in the map page sheet scroll with Gesture Handler: its pan gesture
// took the horizontal drag from the core ScrollView on Android (phone
// 2026-11-26).
import { ScrollView as RailScrollView } from "react-native-gesture-handler";

import { ReportSheet } from "@/components/actions/ActionSheets";
import { useGuestGate } from "@/components/useGuestGate";
import {
  ChatSection,
  KnowSection,
  MeetingMap,
  type Know,
} from "@/components/experience/ExperienceSections";
import {
  FooterLink,
  HeroGallery,
  InfoRow,
} from "@/components/experience/ExperiencePage";
import { MenuSection } from "@/components/place/MenuSection";
import { PlaceActions } from "@/components/place/PlaceActions";
import { AccountHeader } from "@/components/profile/AccountHeader";
import { MomentsRow } from "@/components/stories/StoryRows";
import { placeOwner } from "@/lib/stories";
import { usePageScroll } from "@/components/pageScroll";
import { ReviewsSection } from "@/components/reviews/ReviewsSection";
import {
  Button,
  Card,
  Divider,
  Icon,
  LoadingImage,
  Section,
  Text,
  Pressable as UIPressable,
  LINK_SLOP,
  Tag,
} from "@/components/ui";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { switchToBusiness } from "@/lib/activeAccount";
import { useOwnedBusinesses } from "@/lib/ownedBusinesses";
import {
  PLACE_KIND_LABEL,
  businessForPlace,
  chatForPlace,
  experiences,
  groups,
  organizationForPlace,
  enterpriseForPlace,
  personById,
  placeById,
  places,
  priceBandFor,
  ratingOf,
  reviewsForPlace,
  type MockBusiness,
  type MockPlace,
} from "@/fixtures";
import { useCreatedVersion } from "@/fixtures/created";
import { isMenuVenue } from "@/fixtures/menus";
import {
  coverForPlace,
  libImage,
  libThumb,
  photosForPlace,
} from "@/fixtures/images";
import {
  hasScore,
  membersLabel,
  placeCountLabel,
  ratingShort,
  ratingSpoken,
  ratingTag,
  reviewCountLabel,
} from "@/lib/format";
import { isPlaceOpen, openStatusLine } from "@/lib/openingHours";
import { useMinute } from "@/hooks/useMinute";
import {
  ITEM_TYPE_ICON,
  experienceTypeLabel,
  placeTypeLabel,
} from "@/components/map/services/itemType";
import { NEARBY_M, distanceMeters } from "@/lib/distance";
import { distanceLabelFor, useOrigin } from "@/lib/origin";
import { whenLabel } from "@/lib/whenLabel";

/** The signed-in person's business that runs this place, if any (business
 *  review 2026-12-25, B-46): its owner sees the page without Lagre and
 *  «Skriv en anmeldelse», with a way to its Arbeidsflate. A guest owns
 *  nothing. */
export function useOwnBusiness(
  placeId: string | undefined,
): MockBusiness | undefined {
  const { isGuest } = useGuestMode();
  const owned = useOwnedBusinesses();
  if (isGuest || !placeId) return undefined;
  return owned.find((b) => b.placeId === placeId);
}

/** The place a saved-store key names (`markerId("place", id)`), else
 *  undefined: the page top bars know their page only by that key. */
export function placeIdOfKey(key: string): string | undefined {
  return key.startsWith("place:") ? key.slice("place:".length) : undefined;
}

/** The owner's way to their business's Arbeidsflate (B-46). It acts as the
 *  business, so the hub shows this one (B-08). */
function OwnerCard({
  business,
  onNavigate,
}: {
  business: MockBusiness;
  onNavigate: (href: Href) => void;
}) {
  return (
    <Card className="flex-row items-center gap-3">
      <Text variant="body" weight="semibold" className="flex-1">
        Dette er din bedrift
      </Text>
      <Button
        label="Arbeidsflate"
        variant="secondary"
        size="sm"
        // Not full width: the line beside it needs the room (phone check
        // 2026-12-25 drew the card tall with the text squeezed out).
        fullWidth={false}
        onPress={() => {
          switchToBusiness(business.id);
          onNavigate("/workspace" as Href);
        }}
      />
    </Card>
  );
}

/** "✓ Verifisert" under a verified business's name (PDF p6). */
/** Open or closed with when that changes, «Åpent · stenger 17.00» (info
 *  walk B2), read each minute; the week's hours under it. A city space open
 *  around the clock says «Alltid åpent» once (C1: it also said «Åpent nå»). */
function OpenStatusRow({ place }: { place: MockPlace }) {
  const minute = useMinute();
  const line = useMemo(
    () => openStatusLine(place, new Date(minute * 60_000)),
    [place, minute],
  );
  const always = line === "Alltid åpent";
  return (
    <InfoRow
      icon="time-outline"
      title={
        line ??
        (isPlaceOpen(place, new Date(minute * 60_000))
          ? "Åpent nå"
          : "Stengt nå")
      }
      subtitle={always ? undefined : place.hours}
      lines={2}
    />
  );
}

function VerifiedChip() {
  // The same small tag as the ones beside it (0614). The row reads it out
  // as «Verifisert bedrift» with the tags.
  return <Tag label="Verifisert" tone="success" icon="checkmark-circle" />;
}

/** Chips: vibes, then tags not already a vibe (each once). */
export function placeChips(p: Pick<MockPlace, "vibes" | "tags">): string[] {
  // «Gratis» is the Prisnivå row's word: not a chip as well (info walk C1).
  const seen = new Set<string>(["gratis"]);
  return [...p.vibes, ...p.tags].filter((c) => {
    const k = c.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Other places, nearest first (straight-line distance between the pins). */
export function nearbyPlaces(p: MockPlace, count = 6): MockPlace[] {
  // Nearest first, and only what is near (Phase 19: across Akershus the
  // nearest place can be a town away).
  return places
    .filter((q) => q.id !== p.id && q.placeStatus !== "unavailable")
    .map((q) => ({ q, d: distanceMeters(q.coord, p.coord) }))
    .filter((x) => x.d <= NEARBY_M)
    .sort((a, b) => a.d - b.d)
    .slice(0, count)
    .map((x) => x.q);
}

/** "Ting å vite" for a place: facts the listing has, nothing invented. */
export function placeThingsToKnow(p: MockPlace): Know[] {
  const items: Know[] = [
    {
      key: "tilgjengelighet",
      icon: "accessibility-outline",
      title: "Tilgjengelighet",
      summary: p.accessibility.length
        ? p.accessibility.join(", ")
        : "Ikke oppgitt",
      more: p.accessibility.length > 1,
      detail: p.accessibility.length
        ? p.accessibility.map((a) => ({
            icon: "checkmark-circle-outline" as const,
            text: a,
          }))
        : [{ icon: "information-circle-outline", text: "Ikke oppgitt." }],
    },
  ];
  if (p.specialHours)
    items.push({
      key: "spesielle",
      icon: "calendar-outline",
      title: "Spesielle åpningstider",
      summary: p.specialHours,
      detail: [{ icon: "time-outline", text: p.specialHours }],
    });
  // A byrom: what is there, who it is for, the season (Phase 19).
  if (p.space)
    items.push({
      key: "fasiliteter",
      icon: "leaf-outline",
      title: "Fasiliteter",
      summary: p.space.facilities.join(", "),
      // The sheet adds who it is for and the season.
      more: true,
      detail: [
        ...p.space.facilities.map((f) => ({
          icon: "checkmark-circle-outline" as const,
          text: f,
        })),
        { icon: "people-outline", text: p.space.access },
        ...(p.space.season
          ? [
              {
                icon: "sunny-outline" as const,
                text: `Sesong: ${p.space.season}`,
              },
            ]
          : []),
      ],
    });
  // The fixture line starts «Kilde: …»; the row's title already says it.
  const bare = p.source.replace(/^Kilde:\s*/i, "");
  const source = bare.charAt(0).toUpperCase() + bare.slice(1);
  items.push({
    key: "kilde",
    icon: "shield-checkmark-outline",
    title: "Kilde",
    summary: source,
    detail: [{ icon: "information-circle-outline", text: source }],
  });
  return items;
}

export function PlacePage({
  place,
  onNavigate,
  hideGallery = false,
}: {
  place: MockPlace;
  onNavigate: (href: Href) => void;
  /** Leaves out the photo gallery (Sveip's details show the card's photo
   *  above the page). */
  hideGallery?: boolean;
}) {
  // In the map sheet: the open shows the gallery (what the peek shows), the
  // first rows come once the sheet rests, the rest a moment later (0381).
  const first = useSheetStageFirst();
  const ready = useSheetStageReady();
  const [report, setReport] = useState(false);
  // Reviewing and reporting are personal (founder 2026-11-19 Q1).
  const { gate, prompt: signInPrompt } = useGuestGate();
  const reviews = reviewsForPlace(place.id);
  const origin = useOrigin();
  const { score, count } = ratingOf(reviews);
  // The rating link brings the page's own reviews into view (Airbnb
  // tap-through 2026-11-26); without a scrolling host, or before they have
  // mounted, it opens all reviews as before.
  const reviewsAnchor = useRef<ComponentRef<typeof View>>(null);
  const pageScroll = usePageScroll();
  const toReviews = () => {
    if (!pageScroll?.scrollToAnchor(reviewsAnchor.current))
      onNavigate(reviewsHref);
  };
  const reviewsHref = `/place/${place.id}/reviews` as Href;
  // Lists over every place, experience and group: worked out once per page
  // (speed pass 0348), and the same photo list for the gallery each render.
  // Something made in Legg til joins the lists below (review of the speed
  // pass: the memoised lists kept the arrays they first saw).
  const created = useCreatedVersion();
  const photos = useMemo(() => photosForPlace(place).map(libImage), [place]);
  const band = priceBandFor(place.priceNok);
  // The lists below the first screen are worked out only once they show.
  const nearby = useMemo(
    () => (ready ? nearbyPlaces(place) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- created: a place made in Legg til
    [place, created, ready],
  );
  // Phase 19: who runs it, what happens here, which groups meet here.
  const business =
    place.kind === "bedrift" ? businessForPlace(place.id) : undefined;
  // The owner's view (B-46): no review of their own place.
  const ownBusiness = useOwnBusiness(place.id);
  const org =
    place.kind === "organisasjon" ? organizationForPlace(place.id) : undefined;
  const contact = org ? personById(org.contactPersonId) : undefined;
  // The company it is part of (2026-12-19, MOCK `enterprises`).
  const enterprise = enterpriseForPlace(place.id);
  const happening = useMemo(
    () =>
      ready
        ? experiences.filter(
            (e) =>
              e.status !== "cancelled" &&
              (e.placeId === place.id || e.organizerPlaceId === place.id),
          )
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- created: an experience made in Legg til
    [place.id, created, ready],
  );
  const meetingHere = useMemo(
    () => (ready ? groups.filter((g) => g.homePlaceId === place.id) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- created: a group made in Legg til
    [place.id, created, ready],
  );

  // A business or an organisation has an account behind its page; a city
  // space has none.
  const account = place.kind !== "byrom";
  const ratingLink =
    count > 0 ? (
      <UIPressable
        accessibilityRole="link"
        accessibilityLabel={`${ratingSpoken(score, count)}, ${reviewCountLabel(count)}. Gå til vurderingene`}
        onPress={toReviews}
        hitSlop={LINK_SLOP}
        // The tag chips 12 dp below take taps in their own boxes, so
        // the slop alone left about 42 dp (0498). py-3 makes the box
        // itself about 42 dp, about 58 with the top slop; the negative
        // margins keep the text above and the chips below 12 dp away.
        className="-mb-3 -mt-2"
        contentClassName="flex-row items-center gap-1 py-3"
      >
        {hasScore(count) ? <Icon name="star" size="sm" tone="ink" /> : null}
        <Text variant="caption" weight="semibold">
          {ratingShort(score, count)}
        </Text>
        <Text variant="caption" tone="muted">
          ·
        </Text>
        <Text variant="caption" weight="semibold">
          {reviewCountLabel(count)}
        </Text>
      </UIPressable>
    ) : null;
  const chips = placeChips(place);
  const chipsRow = (center: boolean) => (
    <View
      // One stop for the whole row: TalkBack stopped on every tag, six
      // stops of single words before the address (walk 2026-12-24).
      accessible
      accessibilityLabel={[
        business?.verified ? "Verifisert bedrift" : null,
        ...chips,
      ]
        .filter(Boolean)
        .join(", ")}
      className={
        center
          ? "mt-1 flex-row flex-wrap justify-center gap-2"
          : "flex-row flex-wrap gap-2"
      }
    >
      {/* The place page is the business's one profile (user 2026-11-10),
          so its verified mark sits here, as PDF p6 draws it. */}
      {business?.verified ? <VerifiedChip /> : null}
      {chips.map((c) => (
        <Tag key={c} label={c} />
      ))}
    </View>
  );

  return (
    // 32 between sections (Airbnb tap-through 2026-11-26: more air around
    // the dividers than our 24).
    <View className="gap-8">
      {hideGallery ? null : <HeroGallery title={place.name} photos={photos} />}

      {first ? (
        <>
          {ownBusiness ? (
            <OwnerCard business={ownBusiness} onNavigate={onNavigate} />
          ) : null}
          {account ? (
            // A business's or an organisation's place page is its profile
            // (one profile, 0370): the account header, as a community's and
            // an enterprise's page (2026-12-19).
            <AccountHeader
              name={place.name}
              // The word the top bar leaves out: it already says «Kafé» for a
              // business and «Organisasjon» for an organisation (phone walk
              // 2026-12-24: «Kafé» showed twice).
              line={
                placeTypeLabel(place) === place.category
                  ? PLACE_KIND_LABEL[place.kind]
                  : place.category || PLACE_KIND_LABEL[place.kind]
              }
              about={place.about}
              logo={libThumb(coverForPlace(place))}
              ownerId={placeOwner(place.id)}
              size="lg"
            >
              <View className="items-start">{ratingLink}</View>
              {chipsRow(false)}
            </AccountHeader>
          ) : (
            /* The experience page's title block (Airbnb app sizes, 0614). */
            <View className="items-center gap-3 px-2">
              <Text
                variant="display"
                weight="semibold"
                className="text-center"
                accessibilityRole="header"
              >
                {place.name}
              </Text>
              <Text
                variant="label"
                weight="regular"
                tone="muted"
                className="text-center"
              >
                {place.about}
              </Text>
              {ratingLink}
              {chipsRow(true)}
            </View>
          )}
          {/* Veibeskrivelse under the name (walk 4, user 2026-12-25: «Peek
              and page»); Lagre and Del live in the top bar, which stays
              while you scroll (info walk C1: they showed twice). The gap
              above stays the section gap's half. */}
          <View className="-mt-4">
            <PlaceActions place={place} />
          </View>

          <Divider />

          <View className="gap-1">
            <InfoRow
              icon="location-outline"
              title={place.address}
              // How far away it is, from the person (the map's place sheet showed
              // it before it became this page, 2026-11-09).
              // Category and area left out (layout review 2026-12-24: shown
              // once, in the title block and the address).
              subtitle={distanceLabelFor(place.coord, origin)}
            />
            <OpenStatusRow place={place} />
            <InfoRow
              icon="pricetag-outline"
              title="Prisnivå"
              subtitle={band === "Gratis" ? "Gratis" : `${band} kr`}
            />
            {/* Who runs it and what they say about themselves, as facts on this
            page: a business or organisation has one profile, this one (user
            2026-11-10, "don't need 2 business profiles"). */}
            {business ? (
              <InfoRow
                icon="storefront-outline"
                title={`Drives av ${business.name}`}
                subtitle={business.about}
                lines={2}
              />
            ) : null}
            {enterprise ? (
              <InfoRow
                icon="business-outline"
                title={`Del av ${enterprise.name}`}
                // Only the places that exist count (review 2026-12-19, Detail #6).
                subtitle={`Enterprise · ${placeCountLabel(enterprise.placeIds.filter((id) => placeById(id)).length)}`}
                onPress={() =>
                  onNavigate(`/enterprise/${enterprise.id}` as Href)
                }
              />
            ) : null}
            {org ? (
              <>
                <InfoRow
                  icon={ITEM_TYPE_ICON.organisasjon}
                  // A club named like its place would say its name twice.
                  title={
                    org.name === place.name
                      ? org.form
                      : `${org.name} · ${org.form}`
                  }
                  subtitle={org.about}
                  lines={3}
                />
                {contact ? (
                  <InfoRow
                    icon="person-circle-outline"
                    title={contact.name}
                    subtitle="Kontaktperson"
                    onPress={() => onNavigate(`/people/${contact.id}` as Href)}
                    peekId={contact.id}
                  />
                ) : null}
                <InfoRow
                  icon="list-outline"
                  title="Hva vi gjør"
                  subtitle={org.activities.join(" · ")}
                  lines={2}
                />
              </>
            ) : null}
          </View>
        </>
      ) : null}

      {/* Below the first screen: in the map sheet, a moment after it has
          come to rest (R3a, 0381, src/components/map/sheetStage.ts). */}
      {ready ? (
        <>
          {/* A business or an organisation posts as its place (2026-12-19);
              a city space has no one behind it. */}
          <MomentsRow
            tag={{ kind: "place", id: place.id }}
            ownerId={place.kind === "byrom" ? undefined : placeOwner(place.id)}
          />
          {isMenuVenue(place) ? (
            <>
              <Divider />
              <MenuSection place={place} onNavigate={onNavigate} />
            </>
          ) : null}

          <Divider />

          <View ref={reviewsAnchor} collapsable={false}>
            <ReviewsSection
              reviews={reviews}
              onShowAll={() => onNavigate(reviewsHref)}
              // Beside the reviews, not in the footer (controls review
              // 2026-12-24, item 51). Not on the owner's own place (B-46).
              onWrite={
                ownBusiness
                  ? undefined
                  : gate("skrive en anmeldelse", () =>
                      onNavigate(`/review/place/${place.id}` as Href),
                    )
              }
            />
          </View>

          <Divider />

          {/* A city space has no "us" to find (walk 4, 2026-12-25). */}
          <Section
            size="medium"
            title={
              place.kind === "byrom" ? "Hvor det ligger" : "Hvor du finner oss"
            }
          >
            {/* The map only: the address and Veibeskrivelse are at the top
                (info walk C1). */}
            <MeetingMap
              coord={place.coord}
              label={place.name}
              onShowOnMap={() =>
                onNavigate(
                  `/map?focus=place:${place.id}&peek=1&at=${Date.now()}` as Href,
                )
              }
            />
          </Section>

          {happening.length > 0 ? (
            <Section size="medium" title="Hva skjer her">
              <View className="gap-1">
                {happening.map((e) => (
                  <InfoRow
                    key={e.id}
                    icon={
                      e.format === "event"
                        ? "calendar-outline"
                        : "tp-experience"
                    }
                    title={e.title}
                    subtitle={`${experienceTypeLabel(e)} · ${whenLabel(e)}`}
                    onPress={() => onNavigate(`/experience/${e.id}` as Href)}
                  />
                ))}
              </View>
            </Section>
          ) : null}

          {meetingHere.length > 0 ? (
            <Section size="medium" title="Grupper som møtes her">
              <View className="gap-1">
                {meetingHere.map((g) => (
                  <InfoRow
                    key={g.id}
                    icon="people-outline"
                    title={g.name}
                    subtitle={`Gruppe · ${membersLabel(g.memberCount)}`}
                    onPress={() => onNavigate(`/group/${g.id}` as Href)}
                  />
                ))}
              </View>
            </Section>
          ) : null}

          {/* Every place has its chat here, in the map sheet too (user
          2026-11-10: "every place, business and experiances must have a chat
          on the details modal sheet", "same as the experiances"). The only
          place it shows: the floating chat card went (founder 2026-12-25). */}
          <ChatSection chat={chatForPlace(place.id)} onNavigate={onNavigate} />

          {nearby.length > 0 ? (
            <Section size="medium" title="Flere steder i nærheten">
              <RailScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                snapToInterval={188}
                decelerationRate="fast"
                contentContainerStyle={{ gap: 12 }}
              >
                {nearby.map((p) => {
                  const r = ratingOf(reviewsForPlace(p.id));
                  return (
                    <UIPressable
                      key={p.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${p.name}, ${p.category}`}
                      onPress={() => onNavigate(`/place/${p.id}` as Href)}
                      style={{ width: 176 }}
                      contentClassName="gap-2"
                      press="card"
                    >
                      <LoadingImage
                        thumb
                        source={libThumb(coverForPlace(p))}
                        contentFit="cover"
                        transition={150}
                        style={{ width: 176, height: 176, borderRadius: 14 }}
                      />
                      <Text variant="title" numberOfLines={1}>
                        {p.name}
                      </Text>
                      {/* Category on its own line, distance and rating on the
                          next: at 14 px one line cut the distance
                          («Pingpongbar · 15… · ★ 4,7», 640 pt pass 2026-12-27,
                          1133; the rating was cut before, design audit
                          2026-12-25). */}
                      <View className="gap-1">
                        <Text
                          variant="label"
                          weight="regular"
                          tone="muted"
                          numberOfLines={1}
                        >
                          {p.category}
                        </Text>
                        <Text
                          variant="label"
                          weight="regular"
                          tone="muted"
                          numberOfLines={1}
                        >
                          {r.count
                            ? `${distanceLabelFor(p.coord, origin)} · ${ratingTag(r.score, r.count)}`
                            : distanceLabelFor(p.coord, origin)}
                        </Text>
                      </View>
                    </UIPressable>
                  );
                })}
              </RailScrollView>
            </Section>
          ) : null}

          <Divider />

          <KnowSection items={placeThingsToKnow(place)} />

          <Divider />

          <View className="gap-1">
            <FooterLink
              quiet
              icon="flag-outline"
              label="Rapporter stedet"
              onPress={gate("rapportere", () => setReport(true))}
            />
          </View>

          {report ? <ReportSheet onClose={() => setReport(false)} /> : null}
          {signInPrompt}
        </>
      ) : null}
    </View>
  );
}
