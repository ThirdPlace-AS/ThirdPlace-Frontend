import { Ionicons } from "@expo/vector-icons";
import BottomSheet, {
  BottomSheetFlatList,
  type BottomSheetFlatListMethods,
} from "@gorhom/bottom-sheet";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import {
  BackHandler,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import {
  Badge,
  HeartToggle,
  Icon,
  LINK_SLOP,
  Loader,
  Pressable as UIPressable,
  SkeletonList,
  Text,
  useSheetChrome,
} from "@/components/ui";
import {
  duration,
  easing,
  presentation,
  useElevation,
  gutterPx,
  spring,
} from "@/theme";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { areaFor, type MockWeather } from "@/fixtures";
import { useOrigin } from "@/lib/origin";
import { formatRating, hasScore } from "@/lib/format";
import { GoingLine } from "@/components/GoingLine";
import { OFFLINE_PILL_SPACE } from "@/components/OfflineBanner";
import { useOnline } from "@/lib/network";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { PhotoPager } from "./PhotoPager";
import { sheetA11yChrome } from "./sheetA11y";
import { photosForItem } from "./services/itemCover";
import { browseCardLine, browseCardOpenBadge } from "./services/itemType";
import { browseBackCollapses } from "./hooks/useMapSelection";
import type { DiscoveryItem } from "./types/mapPresentation";

// Airbnb-style persistent "browse" sheet. Always peeks (handle + header,
// measured) when no marker
// detail is open, showing a city + weather header; dragging up expands into a
// list of large image cards for the active discovery results (MASTER_SPEC §6
// map/list alternative). Row tap opens the same detail sheet a marker tap does.
// A floating "Kart" pill collapses the expanded list back to the map peek.
// When a marker detail opens, `hidden` collapses this out of the way.
// The sheet handle area above the header (indicator + vertical padding).
const PEEK_HANDLE = 24;
// The card's floating bookmark (IconButton size "sm") is this tall; the
// opening badge on the other corner is centred on the same line.
const BOOKMARK_PX = 36;
// A tap on a card photo opens the item only if the finger moves less than
// this; more is a swipe through the photos.
const PHOTO_TAP_SLOP = 10;
// After a drag the sheet springs on from the finger's speed and stops at the
// snap without passing it (0572): gorhom's Android default restarted a 250 ms
// ease at release, so a quick drag jumped back before going on.
const SHEET_SPRING = { ...spring.sheet };
const SHOW_EASE = Easing.bezier(...easing.sheet);
// Below this detail position (peek 0, closed -1) only the detail's top edge
// is left on screen, so the browse sheet starts to come back. Higher up
// (-0.6 was tried) its peek showed above the detail as a second sheet.
const LEAVING = -0.95;
const HIDE_EASE = Easing.bezier(...easing.exit);

// Memoised (speed pass 0345): the map screen passes stable props, so this
// sheet renders only when its list, selection or state really change.
// The area line and «N treff» stack with no gap: each keeps the slop away
// from the other, so a tap on either line reaches its own action.
const AREA_SLOP = { ...LINK_SLOP, bottom: 0 } as const;
const COUNT_SLOP = { ...LINK_SLOP, top: 0 } as const;

export const MapBrowseSheet = memo(function MapBrowseSheet({
  items,
  selectedMarkerId,
  onSelect,
  isSaved,
  onToggleSave,
  areaLabel,
  query = null,
  weather,
  hidden,
  detailPosition,
  expandSignal = 0,
  loading = false,
  loadingSlow = false,
  onPeekHeight,
  onAreaPress,
  listKey = "",
  fullHeight,
  screenHeight,
}: {
  items: DiscoveryItem[];
  selectedMarkerId: string | null;
  onSelect: (item: DiscoveryItem) => void;
  isSaved: (markerId: string) => boolean;
  onToggleSave: (item: DiscoveryItem) => void;
  /** Unused since the map's card is the one empty state (design audit
   *  2026-12-25); kept so the map screen's props stay as they are. */
  emptyMessage: string;
  areaLabel: string | null;
  /** The query submitted on Søk while the map shows it: the count line
   *  names it («26 treff for «kaffe»», walk 4 2026-12-25). */
  query?: string | null;
  weather: MockWeather;
  hidden: boolean;
  /** The marker detail's live position (-1 closed, 0 peek). */
  detailPosition?: SharedValue<number>;
  // Bumped to force the sheet to expand (e.g. a SoftMap cluster tap).
  expandSignal?: number;
  /** Mock load in flight: show skeleton cards instead of the empty message. */
  loading?: boolean;
  /** Past 2 s: the loader replaces the skeleton (useLoadPhase). */
  loadingSlow?: boolean;
  /** Measured peek height, so map tools can sit just above it. */
  onPeekHeight?: (h: number) => void;
  /** The area line opens Posisjon (controls review 2026-12-24 item 36). */
  onAreaPress?: () => void;
  /** Changes with the mode, the search and the filters: the list then
   *  scrolls back to its top (item 37). */
  listKey?: string;
  /** Height of the full snap: the map's height less the search bar and
   *  mode chips on top, so the open list never covers them. */
  fullHeight?: number | null;
  /** The map's own height (the sheet's container). */
  screenHeight?: number | null;
}) {
  const chrome = useSheetChrome();
  // Peek = handle + the measured city/weather header, so no card photo shows
  // under it (review L11; a fixed 8% left a sliver of the first card).
  const [peek, setPeek] = useState<number | null>(null);
  // Full stops just under the search bar and mode chips (user 2026-11-25:
  // it covered the pills): the measured room below them, never under mid.
  const snapPoints = useMemo(
    () => [
      peek ?? "8%",
      "49%",
      fullHeight != null && screenHeight != null
        ? Math.max(fullHeight, Math.round(screenHeight * 0.6))
        : "83.5%",
    ],
    [peek, fullHeight, screenHeight],
  );
  const sheetRef = useRef<BottomSheet>(null);
  // Live fractional snap index (0 peek · 1 mid · 2 full), written by gorhom;
  // the floating "Kart" pill reads it. Per mount, so it starts at the peek.
  const browseAnimatedIndex = useSharedValue(0);
  const collapseToPeek = useCallback(
    () => sheetRef.current?.snapToIndex(0),
    [],
  );
  // «N treff» in the peek pulls the list up to the middle (item 36).
  const showList = useCallback(() => {
    if (items.length > 0) sheetRef.current?.snapToIndex(1);
  }, [items.length]);

  // A new list (mode, filters, search: `listKey`) starts at its top
  // (controls review 2026-12-24 item 37): the old offset left the first results
  // scrolled away. The items alone change on a save or the clock's minute,
  // which keep the list's place.
  const listRef = useRef<BottomSheetFlatListMethods>(null);
  const shownKey = useRef(listKey);
  useEffect(() => {
    if (shownKey.current === listKey) return;
    shownKey.current = listKey;
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [listKey]);

  // Collapse to the peek (lowest snap) while a marker detail is open, and
  // restore to it when the detail closes. Never `close()` — the sheet must
  // never drop below its minimum snap point; a marker detail renders on top
  // and covers the peek.
  useEffect(() => {
    sheetRef.current?.snapToIndex(0);
  }, [hidden]);

  // System back (0454): with the list pulled up and no detail open, back
  // lowers it to the peek instead of leaving the map (or the app). The map
  // screen's own handler only acts while a detail is open, so the two never
  // both claim one press.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (!browseBackCollapses(browseAnimatedIndex.get(), hidden)) {
          return false;
        }
        sheetRef.current?.snapToIndex(0);
        return true;
      });
      return () => sub.remove();
    }, [hidden, browseAnimatedIndex]),
  );

  // Out of sight while a marker detail is open (0574): at its peek behind
  // the detail, it showed as a second sheet with its own handle when the
  // detail was dragged down past it. It fades out as the detail opens and
  // rises back in as the detail slides below the peek: waiting for the
  // detail's onClose left the bare map on screen for about half a second
  // (phone frame log, 2026-11-27).
  const reduced = useReducedMotion();
  const shown = useSharedValue(hidden ? 0 : 1);
  const showTo = useCallback(
    (to: 0 | 1) => {
      "worklet";
      shown.value = withTiming(
        to,
        to === 0
          ? { duration: duration.fast, easing: HIDE_EASE }
          : {
              duration: reduced ? duration.fast : presentation.enter,
              easing: SHOW_EASE,
            },
      );
    },
    [reduced, shown],
  );
  useEffect(() => {
    showTo(hidden ? 0 : 1);
  }, [hidden, showTo]);
  useAnimatedReaction(
    () => (detailPosition ? detailPosition.value < LEAVING : false),
    (leaving, was) => {
      if (!hidden || was === null || leaving === was) return;
      showTo(leaving ? 1 : 0);
    },
    [hidden, showTo],
  );
  const rise = reduced ? 0 : 24;
  const shownStyle = useAnimatedStyle(
    () => ({
      opacity: shown.value,
      transform: [{ translateY: (1 - shown.value) * rise }],
    }),
    [rise],
  );

  // Expand on demand (cluster tap).
  useEffect(() => {
    if (expandSignal > 0 && !hidden) sheetRef.current?.snapToIndex(1);
  }, [expandSignal, hidden]);

  // No results: the map's floating card (MapEmptyCard / the error card) is
  // the one empty state (design audit 2026-12-25: the list's own line
  // showed under it while the pulled-up sheet hid the card). The sheet
  // lowers to its peek and stays there until there is a list to pull up.
  const empty = !loading && items.length === 0;
  useEffect(() => {
    if (empty) sheetRef.current?.snapToIndex(0);
  }, [empty]);

  // Parent callbacks are read through refs so the card callbacks stay stable;
  // with memoized cards, a map re-render only re-renders cards whose
  // selected/saved state actually changed.
  const onSelectRef = useRef(onSelect);
  const onToggleSaveRef = useRef(onToggleSave);
  useEffect(() => {
    onSelectRef.current = onSelect;
    onToggleSaveRef.current = onToggleSave;
  }, [onSelect, onToggleSave]);
  const handleSelect = useCallback(
    (item: DiscoveryItem) => onSelectRef.current(item),
    [],
  );
  const handleToggleSave = useCallback(
    (item: DiscoveryItem) => onToggleSaveRef.current(item),
    [],
  );
  // The cards span the sheet (the window) less the list's gutters; measured
  // here once instead of by every card's photo pager (speed pass 0349).
  const cardWidth = Math.round(useWindowDimensions().width - 2 * gutterPx);
  const renderItem = useCallback(
    ({ item }: { item: DiscoveryItem }) => (
      <BrowseCard
        item={item}
        width={cardWidth}
        selected={item.markerId === selectedMarkerId}
        saved={isSaved(item.markerId)}
        onSelect={handleSelect}
        onToggleSave={handleToggleSave}
      />
    ),
    [cardWidth, selectedMarkerId, isSaved, handleSelect, handleToggleSave],
  );

  // The municipality the person is in (Phase 19: Oslo and Akershus), then
  // the picked area or "Min posisjon", as before.
  const city = areaFor(useOrigin().coord).municipality;
  const cityLine = areaLabel ? `${city} · ${areaLabel}` : city;
  const countLine = query
    ? `${items.length} treff for «${query}»`
    : `${items.length} treff`;
  // The pill is mounted whenever the sheet is live; its own opacity hides it
  // until the sheet nears full extent.
  const showMapPill = !hidden;

  return (
    <>
      <Animated.View
        pointerEvents={hidden ? "none" : "box-none"}
        style={[StyleSheet.absoluteFill, shownStyle]}
      >
        <BottomSheet
          ref={sheetRef}
          index={0}
          // Placed at the peek on the first frame, no mount slide. With the
          // mount animation, the measured peek changed the snap points mid-slide
          // and the native view stayed at the closed position (below the tab
          // bar) on the rebuilt dev client, although gorhom reported index 0.
          animateOnMount={false}
          snapPoints={snapPoints}
          animatedIndex={browseAnimatedIndex}
          animationConfigs={SHEET_SPRING}
          enableDynamicSizing={false}
          enablePanDownToClose={false}
          // Hard requirement: the sheet must never slide below its lowest snap
          // point. gorhom's default overdrag rubber-bands ~60px past the peek on
          // an active down-drag; disabling it clamps the gesture at index 0.
          enableOverDrag={false}
          enableContentPanningGesture={!empty}
          enableHandlePanningGesture={!empty}
          {...chrome}
          {...sheetA11yChrome}
        >
          {/* Peek header — city (left) + weather (right). Always visible. */}
          <View
            onLayout={(e) => {
              const h = Math.round(e.nativeEvent.layout.height);
              if (h > 0) {
                setPeek(PEEK_HANDLE + h);
                onPeekHeight?.(PEEK_HANDLE + h);
              }
            }}
            className="flex-row items-center justify-between pb-3 px-gutter"
          >
            <View className="flex-row items-center flex-1 gap-2">
              <Icon name="location" size="md" tone="ember" />
              <View className="flex-1 items-start">
                {/* The area line opens Posisjon, with a chevron that says
                    so; «N treff» pulls the list up (controls review
                    2026-12-24 item 36). Slop, not padding, keeps the peek's
                    height. */}
                <UIPressable
                  accessibilityRole="button"
                  accessibilityLabel={cityLine}
                  accessibilityHint="Velg posisjon"
                  onPress={onAreaPress}
                  disabled={!onAreaPress}
                  // No slop below: «N treff» sits right under it, and its
                  // slop above won the taps on most of this line (map check
                  // 2026-12-25: «Oslo» pulled the list up instead).
                  hitSlop={AREA_SLOP}
                  feedback="dim"
                  className="max-w-full"
                  contentClassName="flex-row items-center gap-1"
                >
                  <Text
                    variant="body"
                    weight="semibold"
                    numberOfLines={1}
                    className="shrink"
                  >
                    {cityLine}
                  </Text>
                  {onAreaPress ? (
                    <Icon name="chevron-down" size="sm" tone="ink" />
                  ) : null}
                </UIPressable>
                {/* How many results the list holds (fixture count; benchmark
                  B1). No sort claim: there is no ranking contract. */}
                {loading ? null : (
                  <UIPressable
                    accessibilityRole="button"
                    accessibilityLabel={countLine}
                    accessibilityHint="Viser listen"
                    onPress={showList}
                    hitSlop={COUNT_SLOP}
                    feedback="dim"
                  >
                    <Text
                      variant="caption"
                      weight="semibold"
                      tone="muted"
                      numberOfLines={1}
                    >
                      {countLine}
                    </Text>
                  </UIPressable>
                )}
              </View>
            </View>
            <View className="flex-row items-center gap-2">
              {/* Fixture weather (MockWeather), not a live reading. Plain
                  icon and number, as Apple Maps and Google Maps show it: it
                  has no action, and the bordered pill it was read as a chip
                  to tap (map check 2026-12-25). */}
              <View
                accessible
                accessibilityLabel={`Vær: ${weather.label}, ${weather.tempC} grader`}
                className="flex-row items-center gap-1"
              >
                <Icon
                  name={weather.icon as keyof typeof Ionicons.glyphMap}
                  size="md"
                  tone="ink"
                />
                <Text variant="label">{weather.tempC}°</Text>
              </View>
            </View>
          </View>

          <BottomSheetFlatList
            ref={listRef}
            data={items}
            keyExtractor={(i) => i.markerId}
            // The space between cards is a separator, never the container's
            // gap: a separator is part of its cell, so the cells meet. With a
            // gap, an offset that falls between two cards finds no cell, the
            // list reads it as past the end and renders every card (all 428
            // at launch, about 600 MB of images; 0967).
            contentContainerClassName="px-gutter pb-28"
            ItemSeparatorComponent={CARD_GAP}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              loading ? (
                loadingSlow ? (
                  <Loader label="Laster steder …" />
                ) : (
                  <SkeletonList
                    variant="mediaCard"
                    count={2}
                    label="Laster steder"
                  />
                )
              ) : // The map's floating card says it (see `empty` above).
              undefined
            }
            renderItem={renderItem}
            initialNumToRender={4}
            maxToRenderPerBatch={4}
            // Two screens of cards above and below (was three; speed pass
            // 0349). The cards differ in height (lines, tags, who is going),
            // so there is no getItemLayout.
            windowSize={5}
          />
        </BottomSheet>
      </Animated.View>

      {/* Floating "Kart" pill — fades + slides in as the sheet nears full
          extent; tapping it collapses the
          list back to the map. */}
      {showMapPill ? (
        <MapPill index={browseAnimatedIndex} onPress={collapseToPeek} />
      ) : null}
    </>
  );
});

// The floating "Kart" pill fades + slides in as the sheet goes mid (index 1)
// → full (index 2), driven by the shared animated index. `interactive` gates
// touches so the invisible pill never swallows taps on the cards below while
// it is faded out. It lives in its own component (0931): when that state sat
// in MapBrowseSheet, flipping it mid-drag re-rendered the whole sheet and its
// list, a long React commit in the middle of the drag.
// 24 px between cards (pt-6 is real px), inside the cell above.
const CARD_GAP = <View className="pt-6" />;

const MapPill = memo(function MapPill({
  index,
  onPress,
}: {
  index: SharedValue<number>;
  onPress: () => void;
}) {
  const elev = useElevation();
  // Offline, «Ingen internettforbindelse» sits where this pill does, just
  // above the tab bar: the pill moves up by its room (OfflineBanner).
  const online = useOnline();
  const [interactive, setInteractive] = useState(false);
  const pillStyle = useAnimatedStyle(() => {
    const progress = interpolate(
      index.value,
      [1, 2],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return {
      opacity: progress,
      transform: [{ translateY: (1 - progress) * 24 }],
    };
  });
  useAnimatedReaction(
    () => interpolate(index.value, [1, 2], [0, 1], Extrapolation.CLAMP),
    (progress, prev) => {
      const active = progress > 0.6;
      if (active !== (prev != null && prev > 0.6)) {
        runOnJS(setInteractive)(active);
      }
    },
  );
  return (
    // Positioned by a plain View; the animated wrapper only carries the
    // fade/slide style (className on Animated views is lost on a cold
    // start — CLAUDE.md).
    <View
      pointerEvents={interactive ? "box-none" : "none"}
      className="absolute inset-x-0 items-center bottom-8"
      style={online ? undefined : { bottom: 32 + OFFLINE_PILL_SPACE }}
    >
      <Animated.View style={pillStyle}>
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel="Vis kart"
          onPress={onPress}
          contentClassName="flex-row items-center gap-2 rounded-full bg-ink px-4 py-3"
          contentStyle={elev.e2}
        >
          <Text variant="label" tone="onInk">
            Kart
          </Text>
          <Icon name="map" size="sm" tone="onInk" />
        </UIPressable>
      </Animated.View>
    </View>
  );
});

// One result card. Memoized: props are primitives + stable callbacks, so it
// re-renders only when its own item/selected/saved changes.
export const BrowseCard = memo(function BrowseCard({
  item,
  width,
  selected,
  saved,
  onSelect,
  onToggleSave,
}: {
  item: DiscoveryItem;
  /** The card's width, when the list knows it: the photos page without a
   * layout pass of their own. */
  width?: number;
  selected: boolean;
  saved: boolean;
  onSelect: (item: DiscoveryItem) => void;
  onToggleSave: (item: DiscoveryItem) => void;
}) {
  const photos = photosForItem(item);
  // Tags that repeat the type line ("Festival", the activity) are left out:
  // every fact once.
  const typeWords = new Set(
    (item.typeLabel ?? "").toLowerCase().split(" · ").filter(Boolean),
  );
  const tags = (item.tags ?? [])
    .filter((t) => !typeWords.has(t.toLowerCase()))
    .slice(0, 3);
  const line = browseCardLine(item);
  const openBadge = browseCardOpenBadge(item);
  // The photo sits outside the card's press (user 2026-11-29: "Make it
  // easier to slide the images … without clicking on the content"): a swipe
  // only pages, and a tap that barely moves opens the item.
  const photoTap = useMemo(
    () =>
      Gesture.Tap()
        .maxDistance(PHOTO_TAP_SLOP)
        .runOnJS(true)
        .onEnd((_e, ok) => {
          if (ok) onSelect(item);
        }),
    [item, onSelect],
  );
  const isExperience = item.kind === "experience";
  return (
    // Card wrapper is a View; the save button is a SIBLING of the
    // select Pressable (never nested) — nested <button> is invalid
    // DOM on web.
    <View className="relative gap-3">
      {/* Hero: bundled photo (placeholder when an item has none). Near-square
          (benchmark B2), swipeable when the item has several (B3). Hidden
          from a screen reader: the card's button below names the item. */}
      <GestureDetector gesture={photoTap}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ aspectRatio: 1.05 }}
          className="w-full items-center justify-center overflow-hidden rounded-lg bg-surfaceMuted"
        >
          {photos.length > 0 ? (
            <PhotoPager
              photos={photos}
              // Dots at the top, on the bookmark's row; the vibe pills sit
              // at the bottom (user 2026-11-29).
              dotsAt="top"
              dotsRow={BOOKMARK_PX}
              width={width}
            />
          ) : (
            <Icon name="image-outline" size="2xl" tone="muted" />
          )}
          {/* The photo's bottom edge: the vibe pills on the left, one row,
              and an experience's faces of who is going on the right (user
              2026-11-29); touches pass through to the photos. */}
          {tags.length > 0 || isExperience ? (
            <View
              pointerEvents="none"
              className="absolute inset-x-3 bottom-3 flex-row items-end gap-2"
            >
              <View className="flex-1 flex-row gap-2 overflow-hidden">
                {tags.map((t) => (
                  <View
                    key={t}
                    className="rounded-full bg-surface/90 px-3 py-1"
                  >
                    <Text variant="caption" weight="medium" numberOfLines={1}>
                      {t}
                    </Text>
                  </View>
                ))}
              </View>
              {isExperience ? (
                <GoingLine id={item.id} part="faces" onMedia />
              ) : null}
            </View>
          ) : null}
          {/* The selected card's 2 px ink ring lies over the photo's edge, so
              selecting changes no layout (0933): as a border on the photo box,
              with the photo 4 px narrower, the box's photo, dots and pills
              stayed unpainted on Android once the place closed and the
              border came off. */}
          {selected ? (
            <View
              pointerEvents="none"
              className="absolute inset-0 rounded-lg border-2 border-ink"
            />
          ) : null}
        </View>
      </GestureDetector>
      <UIPressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        // A screen reader hears the type, area and distance the card leaves
        // out (founder 2026-11-08) and a place's opening (the badge on a
        // Bedrift or Byrom photo is drawn only).
        accessibilityLabel={`${item.title}, ${item.subtitle}${
          item.openNow === undefined
            ? ""
            : item.openNow
              ? ", åpent nå"
              : ", stengt nå"
        }`}
        onPress={() => onSelect(item)}
        // No long-press menu on the cards (user 2026-11-09); Lagret and
        // Chat rows keep theirs.
        contentClassName="gap-3"
        // The text under the photo opens the item without a press effect
        // (user 2026-11-29: "the info … dont need press effect").
        feedback="none"
      >
        {/* Body (founder 2026-11-08): title + rating, then what it is
            (a business's or city space's kind, "Buldresenter", "Park"; an
            experience's activity; "Organisasjon") with a Bedrift's or
            Byrom's distance (2026-11-09), an Organisasjon's opening or an
            experience's time; for an experience who is going and its price
            (places show no price). The vibe pills sit on the photo. No pin
            category or area. */}
        <View className="gap-1">
          <View className="flex-row items-center gap-2">
            <Text
              variant="body"
              weight="semibold"
              className="flex-1"
              numberOfLines={1}
            >
              {item.title}
            </Text>
            {item.rating != null && (item.reviewCount ?? 0) > 0 ? (
              hasScore(item.reviewCount ?? 0) ? (
                <View className="flex-row items-center gap-1">
                  <Icon name="star" size="sm" tone="ink" />
                  <Text variant="label">{formatRating(item.rating)}</Text>
                  <Text variant="caption" tone="muted">
                    ({item.reviewCount})
                  </Text>
                </View>
              ) : (
                <Text variant="label">Ny</Text>
              )
            ) : null}
          </View>
          {line ? (
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {line}
            </Text>
          ) : null}
          {item.kind === "experience" ? (
            <>
              {/* The places left; the faces sit on the photo. Live with
                  your own join (Phase 16). */}
              <GoingLine id={item.id} part="spots" />
              {item.price ? (
                <Text variant="label" numberOfLines={1}>
                  {item.price}
                </Text>
              ) : null}
            </>
          ) : null}
        </View>
      </UIPressable>

      {/* Top-right save — sibling overlay over the hero. The save icon (a
          bookmark, as in Sveip), not a heart (founder 2026-11-08). */}
      <HeartToggle
        kind="bookmark"
        selected={saved}
        onToggle={() => onToggleSave(item)}
        variant="floating"
        size="sm"
        className="absolute right-3 top-3"
      />

      {/* Top-left: a Bedrift's or Byrom's opening, green "Åpent" or red
          "Stengt" (user 2026-11-09). A plain View as tall as the bookmark, so the
          two sit on one line; touches pass through to the photos. */}
      {openBadge ? (
        <View
          pointerEvents="none"
          className="absolute left-3 top-3 justify-center"
          style={{ height: BOOKMARK_PX }}
        >
          <Badge
            kind="status"
            solid
            tone={openBadge.tone}
            label={openBadge.label}
          />
        </View>
      ) : null}
    </View>
  );
});
