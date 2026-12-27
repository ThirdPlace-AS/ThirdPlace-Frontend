import { Image } from "expo-image";
import { useEffect, useMemo, useState } from "react";
import { Keyboard, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  SearchBar,
  useTitleWrap,
  LINK_SLOP,
  ICON_SLOP,
  EmptyState,
  Icon,
  BACK_ICON,
  IconButton,
  KeyboardAvoider,
  pageBody,
  type IconName,
  Text,
  Pressable as UIPressable,
} from "@/components/ui";
import { experienceById, groupById, placeById } from "@/fixtures";
import { coverForPlace, libThumb, smallImage } from "@/fixtures/images";
import { wrapFactsLine } from "@/lib/factsLine";

import { useRecentSearches } from "./hooks/useRecentSearches";
import { useRecentlyViewed, type ViewedItem } from "./hooks/useRecentlyViewed";
import {
  searchFixtures,
  warmSearch,
  type SearchResult,
} from "./services/mapSearch";

// Every result row leads with the same 40 px square (icon disc or photo).
const LEAD = { height: 40, width: 40 } as const;
const THUMB = [LEAD, { borderRadius: 8 }] as const;

/** A result's small photo, the one «Nylig sett» shows (walk 4, 2026-12-25:
 *  the rows all led with the same glyph). Null keeps the glyph. */
function resultThumb(r: SearchResult) {
  if (r.kind === "place") {
    const p = placeById(r.id);
    return p ? libThumb(coverForPlace(p)) : null;
  }
  if (r.kind === "experience") {
    const photo = experienceById(r.id)?.photos[0];
    return photo ? smallImage(photo) : null;
  }
  const g = r.kind === "group" ? groupById(r.id) : undefined;
  return g?.cover ? libThumb(g.cover) : null;
}

// Map search (Phase 12 H4c: the /search page, was a full-screen overlay).
// Deterministic fixture search only (no network, no stored history — CB-8).
// Focused field → recent searches and "Nylig sett" (empty query) or grouped
// results (På kartet / Opplevelser / Grupper). The page decides where a
// submit or a pick goes (back to the map with the query, or the item).
// No suggestion chips above the results (user 2026-11-11: "remove the five
// options that appears below the search"): they repeated the result rows.
export function MapSearch({
  initialQuery,
  onBack,
  onSubmit,
  onSelect,
  autoFocus = true,
}: {
  initialQuery: string;
  onBack: () => void;
  onSubmit: (q: string) => void;
  /** The pick and the query it was found with. */
  onSelect: (r: SearchResult, query: string) => void;
  /** Off when back returns here from a pick: the results show, no keyboard. */
  autoFocus?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { recent, add, remove, clear } = useRecentSearches();
  const { viewed, clear: clearViewed } = useRecentlyViewed();
  const [query, setQuery] = useState(initialQuery);
  // «Vis alle N grupper» lists every matching group; a new query folds the
  // list again (controls review 2026-12-24 item 23).
  const [allGroupsFor, setAllGroupsFor] = useState<string | null>(null);
  const allGroups = allGroupsFor !== null && allGroupsFor === query;

  // The search words build while the page opens, not on the first letter.
  useEffect(() => warmSearch(), []);
  const results = useMemo(
    () => searchFixtures(query, { allGroups }),
    [query, allGroups],
  );
  const hasQuery = query.trim() !== "";

  const submit = (q: string) => {
    add(q);
    Keyboard.dismiss();
    // Only groups match: they are listed here, and the map has nothing to
    // show, so the page stays (review 2026-12-19, Map #8).
    const r = q === query ? results : searchFixtures(q);
    if (r.onMap === 0 && r.groups.length > 0) {
      setQuery(q);
      return;
    }
    onSubmit(q);
  };

  const pick = (r: SearchResult) => {
    // «Nylige søk» keeps what was typed, never the picked title: the item
    // itself lands in «Nylig sett» (controls review 2026-12-24 item 39).
    const typed = query.trim();
    if (typed) add(typed);
    Keyboard.dismiss();
    onSelect(r, query);
  };

  return (
    <View className="flex-1 bg-background">
      {/* Full-screen search page: back arrow or Android back leaves it. */}
      <View
        className="flex-1"
        style={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom,
        }}
      >
        {/* Header: the search field, with the back arrow in place of its
            magnifier (user 2026-11-28, 0592: "When the search is active the
            back arrow should replace the search icon inside the search"). */}
        <View className="px-gutter pb-2">
          <SearchBar
            placeholder="Søk steder, opplevelser, grupper"
            value={query}
            onChangeText={setQuery}
            onSubmit={submit}
            autoFocus={autoFocus}
            // No fill of its own (user 2026-11-28, 0601: "Fix the flickering
            // color change of the search"): while the map is drawn under
            // this transparent modal, Android dropped the field's fill as
            // soon as the page redrew (the keyboard, the cursor), so in dark
            // mode the field flicked between #1E1E1E and the page's #121212
            // as the map was hidden and shown again. With a border only, the
            // field is the page's colour in every frame.
            outline
            left={
              // Søk opens as a transparent modal (app/_layout.tsx, 0590):
              // a plain back button drew its arrow there only on a painted
              // layer, which the field's own background now is.
              <IconButton
                icon={BACK_ICON}
                label="Tilbake"
                size="sm"
                tone="ink"
                // Centred where the map bar's magnifier is (0595).
                className="-ml-3"
                onPress={() => {
                  Keyboard.dismiss();
                  onBack();
                }}
              />
            }
          />
        </View>

        {/* The scroll area ends at the keyboard, so the empty state below
            centres in the space that shows (design audit 2026-12-25). */}
        <KeyboardAvoider>
          <ScrollView
            className="flex-1"
            contentContainerClassName={pageBody.sections}
            keyboardShouldPersistTaps="handled"
            // Scrolling the results puts the keyboard away so the last rows
            // show (HIG review MAP-06, 0838).
            keyboardDismissMode="on-drag"
          >
            {!hasQuery ? (
              <>
                {recent.length === 0 && viewed.length === 0 ? (
                  // The magnifier, not a clock: there is no history yet (HIG
                  // review MAP-09). The shared EmptyState, centred in the
                  // page (design audit 2026-12-25: a bare icon at the top).
                  <EmptyState
                    icon="search-outline"
                    title="Søk etter steder, opplevelser og grupper."
                  />
                ) : null}
                <RecentSearches
                  recent={recent}
                  onPick={submit}
                  onRemove={remove}
                  onClear={clear}
                />
                <RecentlyViewed
                  viewed={viewed}
                  onClear={clearViewed}
                  onPick={(v) => {
                    onSelect(
                      {
                        kind: v.kind,
                        id: v.id,
                        title: v.title,
                        subtitle: "",
                      },
                      query,
                    );
                  }}
                />
              </>
            ) : results.total === 0 ? (
              <EmptyState
                icon="search"
                title="Ingen treff"
                message="Prøv et annet søkeord."
              />
            ) : (
              <>
                {/* More matches than the rows show (a type search: "park",
                  "festival"): the submit lists them all on the map. */}
                {results.onMap >
                results.places.length + results.experiences.length ? (
                  <UIPressable
                    accessibilityRole="button"
                    accessibilityLabel={`Vis alle ${results.onMap} på kartet`}
                    onPress={() => submit(query)}
                    contentClassName="flex-row items-center gap-3 rounded-sm py-2"
                  >
                    <View
                      style={LEAD}
                      className="items-center justify-center rounded-full bg-surfaceMuted"
                    >
                      <Icon name="map-outline" size="md" tone="ink" />
                    </View>
                    <Text variant="body" weight="semibold" className="flex-1">
                      {`Vis alle ${results.onMap} på kartet`}
                    </Text>
                    <Icon name="chevron-forward" size="md" tone="muted" />
                  </UIPressable>
                ) : null}
                <ResultGroup
                  title="På kartet"
                  icon="location-outline"
                  items={results.places}
                  onPick={pick}
                />
                <ResultGroup
                  title="Opplevelser"
                  icon="tp-experience"
                  items={results.experiences}
                  onPick={pick}
                />
                <ResultGroup
                  title="Grupper"
                  icon="people-outline"
                  items={results.groups}
                  onPick={pick}
                />
                {results.groupsTotal > results.groups.length ? (
                  <UIPressable
                    accessibilityRole="button"
                    accessibilityLabel={`Vis alle ${results.groupsTotal} grupper`}
                    onPress={() => setAllGroupsFor(query)}
                    contentClassName="flex-row items-center gap-3 rounded-sm py-2"
                  >
                    <View
                      style={LEAD}
                      className="items-center justify-center rounded-full bg-surfaceMuted"
                    >
                      <Icon name="people-outline" size="md" tone="ink" />
                    </View>
                    <Text variant="body" weight="semibold" className="flex-1">
                      {`Vis alle ${results.groupsTotal} grupper`}
                    </Text>
                    <Icon name="chevron-down" size="md" tone="muted" />
                  </UIPressable>
                ) : null}
              </>
            )}
          </ScrollView>
        </KeyboardAvoider>
      </View>
    </View>
  );
}

function RecentSearches({
  recent,
  onPick,
  onRemove,
  onClear,
}: {
  recent: readonly string[];
  onPick: (q: string) => void;
  onRemove: (q: string) => void;
  onClear: () => void;
}) {
  if (recent.length === 0) return null;
  return (
    <View className="gap-1">
      <View className="flex-row items-center justify-between">
        <Text variant="title" accessibilityRole="header">
          Nylige søk
        </Text>
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel="Tøm nylige søk"
          onPress={onClear}
          hitSlop={LINK_SLOP}
          feedback="dim"
        >
          <Text variant="label">Tøm</Text>
        </UIPressable>
      </View>
      {recent.map((q) => (
        <View key={q} className="flex-row items-center gap-3 rounded-sm py-2">
          <UIPressable
            accessibilityRole="button"
            accessibilityLabel={`Søk etter ${q}`}
            onPress={() => onPick(q)}
            className="flex-1"
            contentClassName="flex-row items-center gap-3"
          >
            {/* The other rows' leading box, filled like the result rows' disc
                so the left edges line up too (design audit 2026-12-25: the
                bare clock sat indented beside the thumbnails). */}
            <View
              style={LEAD}
              className="items-center justify-center rounded-full bg-surfaceMuted"
            >
              <Icon name="time-outline" size="md" tone="ink" />
            </View>
            <Text variant="body">{q}</Text>
          </UIPressable>
          <UIPressable
            accessibilityRole="button"
            accessibilityLabel={`Fjern ${q}`}
            onPress={() => onRemove(q)}
            hitSlop={ICON_SLOP}
          >
            <Icon name="close" size="md" tone="muted" />
          </UIPressable>
        </View>
      ))}
    </View>
  );
}

// "Nylig sett" (approved new surface, 2026-11-06): details opened in this
// session, newest first. Local only; the note says it clears on restart.
function RecentlyViewed({
  viewed,
  onPick,
  onClear,
}: {
  viewed: readonly ViewedItem[];
  onPick: (v: ViewedItem) => void;
  onClear: () => void;
}) {
  const wrap = useTitleWrap();
  if (viewed.length === 0) return null;
  return (
    <View className="gap-1">
      <View className="flex-row items-center justify-between">
        <Text variant="title" accessibilityRole="header">
          Nylig sett
        </Text>
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel="Tøm nylig sett"
          onPress={onClear}
          hitSlop={LINK_SLOP}
          feedback="dim"
        >
          <Text variant="label">Tøm</Text>
        </UIPressable>
      </View>
      {viewed.map((v) => {
        const place = v.kind === "place" ? placeById(v.id) : undefined;
        const exp = v.kind === "experience" ? experienceById(v.id) : undefined;
        const src = place
          ? libThumb(coverForPlace(place))
          : exp?.photos[0] && smallImage(exp.photos[0]);
        return (
          <UIPressable
            key={`${v.kind}:${v.id}`}
            accessibilityRole="button"
            accessibilityLabel={`${v.title}, ${v.kind === "place" ? "sted" : "opplevelse"}`}
            onPress={() => onPick(v)}
            press="card"
            contentClassName="flex-row items-center gap-3 rounded-sm py-2"
          >
            {src ? (
              <Image
                source={src}
                contentFit="cover"
                style={THUMB}
                accessible={false}
              />
            ) : (
              <View style={LEAD} className="rounded-sm bg-surfaceMuted" />
            )}
            <View className="flex-1">
              <Text variant="body" {...wrap}>
                {v.title}
              </Text>
              <Text variant="label" weight="regular" tone="muted">
                {v.kind === "place" ? "Sted" : "Opplevelse"}
              </Text>
            </View>
          </UIPressable>
        );
      })}
    </View>
  );
}

function ResultGroup({
  title,
  icon,
  items,
  onPick,
}: {
  title: string;
  icon: IconName;
  items: SearchResult[];
  onPick: (r: SearchResult) => void;
}) {
  // Two lines at large text: the rating and day sat at the end of the
  // subtitle and fell off (HIG review PHONE-12, 0837).
  const wrap = useTitleWrap();
  if (items.length === 0) return null;
  return (
    <View className="gap-1">
      <Text variant="title" accessibilityRole="header">
        {title}
      </Text>
      {items.map((r) => (
        <UIPressable
          key={`${r.kind}:${r.id}`}
          accessibilityRole="button"
          accessibilityLabel={`${r.title}, ${r.subtitle}`}
          onPress={() => onPick(r)}
          contentClassName="flex-row items-center gap-3 rounded-sm py-2"
        >
          <ResultLead result={r} icon={icon} />
          <View className="flex-1">
            <Text variant="body" {...wrap}>
              {r.title}
            </Text>
            <Text variant="label" weight="regular" tone="muted" {...wrap}>
              {wrapFactsLine(r.subtitle)}
            </Text>
          </View>
        </UIPressable>
      ))}
    </View>
  );
}

function ResultLead({
  result,
  icon,
}: {
  result: SearchResult;
  icon: IconName;
}) {
  const src = resultThumb(result);
  if (src)
    return (
      <Image source={src} contentFit="cover" style={THUMB} accessible={false} />
    );
  return (
    <View
      style={LEAD}
      className="items-center justify-center rounded-full bg-surfaceMuted"
    >
      <Icon name={icon} size="md" tone="ink" />
    </View>
  );
}
