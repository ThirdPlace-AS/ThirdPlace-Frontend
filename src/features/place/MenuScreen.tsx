// The whole menu of a café, bar or restaurant (/place/[id]/menu), opened from
// the Meny section's "Vis hele menyen" (user 2026-11-10). A page, not a sheet:
// it is read and scrolled (founder 2026-11-06, pages for what you read). The
// offerings are single-choice chips; each section is a heading, so a screen
// reader can move section by section (the venue menus contract asks for
// accessible section navigation). Labels are the venue's own claims, so the
// page says so and points to the staff for allergens (never a medical
// guarantee). MOCK fixture content (src/fixtures/menus).
//
// After Wolt, Uber Eats and Deliveroo (user 2026-12-19, «menu section with
// apps that does menu the best»): a row of the sections sticks under the
// header, a tap scrolls to its section and the row follows your scroll; the
// venue's own labels filter the items ("Vis bare"). Nothing is ranked or
// marked popular: the menu has no such data.
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  View,
  type ScrollViewInstance,
} from "react-native";

import {
  MenuItemRow,
  NO_MENU_TEXT,
  OfferingChips,
  offeringIndex,
  useMenuPhotos,
} from "@/components/place/MenuSection";
import { RouteHeader } from "@/components/RouteHeader";
import {
  Chip,
  EmptyState,
  LINK_TARGET,
  Pressable,
  Screen,
  Text,
} from "@/components/ui";
import { placeById } from "@/fixtures";
import { menuForPlace } from "@/fixtures/menus";
import type {
  MenuLabel,
  MockMenuOffering,
  MockMenuSection,
} from "@/fixtures/menus/types";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export const MENU_FOOTNOTE =
  "Merkingen er stedets egen. Spør personalet om allergener.";
export const NO_MATCH_TEXT = "Ingen retter har all merkingen du valgte.";

/** Labels you can narrow the menu to: what the offering's items carry, in
 *  the labels' own order. "Inneholder nøtter" warns, it is not a choice. */
export function filterLabels(offering: MockMenuOffering): MenuLabel[] {
  const seen = new Set<MenuLabel>();
  for (const s of offering.sections)
    for (const it of s.items) for (const l of it.labels ?? []) seen.add(l);
  seen.delete("Inneholder nøtter");
  return [...seen];
}

/** The offering's sections with only the items carrying every picked label;
 *  sections left empty drop out. */
export function filterSections(
  offering: MockMenuOffering,
  picked: readonly MenuLabel[],
): MockMenuSection[] {
  if (picked.length === 0) return offering.sections;
  return offering.sections.flatMap((s) => {
    const items = s.items.filter((it) =>
      picked.every((l) => it.labels?.includes(l)),
    );
    return items.length > 0 ? [{ ...s, items }] : [];
  });
}

/** One section in the stuck row: a word with a line under it when its
 *  section is in view (tabs, so it does not read as the offering chips). */
function SectionTab({
  title,
  selected,
  onPress,
}: {
  title: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ selected }}
      accessibilityHint="Går til denne delen av menyen"
      onPress={onPress}
      feedback="none"
      contentStyle={LINK_TARGET}
      contentClassName="justify-end"
    >
      <Text
        variant="label"
        weight="semibold"
        tone={selected ? "ink" : "muted"}
        className="pb-2"
      >
        {title}
      </Text>
      <View
        className={selected ? "bg-ink" : "bg-transparent"}
        style={TAB_LINE}
      />
    </Pressable>
  );
}

const TAB_LINE = { height: 2 } as const;

// Room above a section when a chip scrolls to it, under the stuck row.
const SECTION_GAP = 12;

export default function MenuScreen() {
  const { id, offering: asked } = useLocalSearchParams<{
    id: string;
    offering?: string;
  }>();
  const place = id ? placeById(id) : undefined;
  const menu = place ? menuForPlace(place.id) : undefined;
  const reduced = useReducedMotion();
  // Opens on the offering chosen in the page's Meny section.
  const [active, setActive] = useState(() =>
    offeringIndex(asked, menu?.offerings.length ?? 0),
  );
  const offering = menu?.offerings[active] ?? menu?.offerings[0];
  const [picked, setPicked] = useState<MenuLabel[]>([]);
  const labels = useMemo(
    () => (offering ? filterLabels(offering) : []),
    [offering],
  );
  const sections = useMemo(
    () => (offering ? filterSections(offering, picked) : []),
    [offering, picked],
  );
  // The section in view, lit in the stuck row.
  const [current, setCurrent] = useState(0);
  // A tapped photo pages through its section's photographed items (0458).
  const photos = useMenuPhotos();

  const page = useRef<ScrollViewInstance>(null);
  const bar = useRef<ScrollViewInstance>(null);
  // Where each section starts on the page, and each chip in the row.
  const sectionY = useRef<number[]>([]);
  const chipX = useRef<number[]>([]);
  const listY = useRef(0);
  const barH = useRef(0);
  // A tapped tab stays lit until a finger scrolls (a short last section
  // never reaches the top, so the scroll alone would not light it).
  const tapped = useRef(false);

  const pickOffering = (i: number) => {
    setActive(i);
    setPicked([]);
    setCurrent(0);
  };
  const toggleLabel = (l: MenuLabel) => {
    setCurrent(0);
    setPicked((old) =>
      old.includes(l) ? old.filter((x) => x !== l) : [...old, l],
    );
  };

  const goTo = (i: number) => {
    tapped.current = true;
    setCurrent(i);
    const y = listY.current + (sectionY.current[i] ?? 0);
    page.current?.scrollTo({
      y: Math.max(0, y - barH.current - SECTION_GAP),
      animated: !reduced,
    });
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (tapped.current) return;
    const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
    const top = contentOffset.y + barH.current + SECTION_GAP + 1;
    const ys = sectionY.current;
    let i = 0;
    for (let j = 0; j < sections.length; j++)
      if (listY.current + (ys[j] ?? Infinity) <= top) i = j;
    // At the end of the page the last section is the one in view.
    if (contentOffset.y + layoutMeasurement.height >= contentSize.height - 1)
      i = sections.length - 1;
    setCurrent((old) => (old === i ? old : i));
  };

  // The row keeps the lit chip in view.
  useEffect(() => {
    const x = chipX.current[current];
    if (x == null) return;
    bar.current?.scrollTo({ x: Math.max(0, x - 16), animated: !reduced });
  }, [current, reduced]);

  const measureSection = (i: number) => (e: LayoutChangeEvent) => {
    sectionY.current[i] = e.nativeEvent.layout.y;
  };
  const measureChip = (i: number) => (e: LayoutChangeEvent) => {
    chipX.current[i] = e.nativeEvent.layout.x;
  };

  const showBar = sections.length > 1;

  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Meny" />
      <ScrollView
        ref={page}
        contentContainerClassName="grow pb-12"
        stickyHeaderIndices={showBar ? [1] : undefined}
        onScroll={showBar ? onScroll : undefined}
        onScrollBeginDrag={() => {
          tapped.current = false;
        }}
        scrollEventThrottle={32}
      >
        <View className="gap-4 px-gutter pt-4">
          {!place ? (
            <EmptyState
              fill={false}
              icon="restaurant-outline"
              title="Fant ikke stedet"
            />
          ) : (
            <>
              <Text variant="label" tone="muted">
                {place.name}
              </Text>
              {!menu || !offering ? (
                <EmptyState
                  fill={false}
                  icon="restaurant-outline"
                  title={NO_MENU_TEXT}
                />
              ) : (
                <>
                  <OfferingChips
                    offerings={menu.offerings}
                    active={active}
                    onPick={pickOffering}
                  />
                  {offering.when ? (
                    <Text variant="caption" tone="muted">
                      {offering.when}
                    </Text>
                  ) : null}
                  {labels.length > 0 ? (
                    <View className="gap-2">
                      <Text variant="caption" tone="muted">
                        Vis bare
                      </Text>
                      <View className="flex-row flex-wrap gap-2">
                        {labels.map((l) => (
                          <Chip
                            key={l}
                            label={l}
                            size="sm"
                            role="checkbox"
                            selected={picked.includes(l)}
                            onPress={() => toggleLabel(l)}
                          />
                        ))}
                      </View>
                    </View>
                  ) : null}
                </>
              )}
            </>
          )}
        </View>

        {showBar ? (
          <View
            className="border-b border-line bg-background pt-2"
            onLayout={(e) => {
              barH.current = e.nativeEvent.layout.height;
            }}
          >
            <ScrollView
              ref={bar}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-6 px-gutter"
              accessibilityLabel="Deler av menyen"
            >
              {sections.map((s, i) => (
                <View key={s.title} onLayout={measureChip(i)}>
                  <SectionTab
                    title={s.title}
                    selected={i === current}
                    onPress={() => goTo(i)}
                  />
                </View>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {offering ? (
          <View
            className="gap-6 px-gutter pt-6"
            onLayout={(e) => {
              listY.current = e.nativeEvent.layout.y;
            }}
          >
            {sections.length === 0 ? (
              <Text variant="body" tone="muted">
                {NO_MATCH_TEXT}
              </Text>
            ) : (
              sections.map((s, i) => (
                <View
                  key={s.title}
                  className="gap-4"
                  onLayout={measureSection(i)}
                >
                  <Text variant="h2" accessibilityRole="header">
                    {s.title}
                  </Text>
                  {s.items.map((it) => (
                    <MenuItemRow
                      key={it.name}
                      item={it}
                      onPhoto={(from) => photos.open(s.items, it, from)}
                    />
                  ))}
                </View>
              ))
            )}
            <Text variant="caption" tone="muted">
              {MENU_FOOTNOTE}
            </Text>
          </View>
        ) : null}
      </ScrollView>
      {photos.viewer}
    </Screen>
  );
}
