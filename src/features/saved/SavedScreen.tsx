import { router, type Href } from "expo-router";
import { useMemo, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import {
  Chip,
  HeartToggle,
  Icon,
  ListRow,
  LoadingImage,
  Pressable,
  Screen,
  Text,
} from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { gutterPx, motion } from "@/theme";
import { RouteHeader } from "@/components/RouteHeader";
import { showToast } from "@/components/Toast";
import { ShareSheet } from "@/components/actions/ActionSheets";
import { ContextMenu } from "@/components/actions/ContextMenu";
import { EmptyState } from "@/components/states/StateView";
import { useMapSaved } from "@/components/map/hooks/useMapSaved";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import {
  businessById,
  experienceById,
  PLACE_KIND_LABEL,
  placeById,
  placeRating,
} from "@/fixtures";
import { experienceKindLabel } from "@/components/map/services/itemType";
import { coverForPlace, libImage } from "@/fixtures/images";
import { Illustration } from "@/components/illustrations/Illustration";
import { ratingTag } from "@/lib/format";
import { whenLabel } from "@/lib/whenLabel";

import type { PhotoSource } from "@/fixtures/photoSource";
// The list's padding and gaps as a style (review of the speed pass: no
// className on an animated component); the values the classes
// "gap-4 px-gutter pb-12 flex-grow" resolve to (true px since 0427).
// pageBody.blocks' 16 on top, as Mine planer (design audit 2026-12-25: the
// chips nearly touched the title).
const LIST_CONTENT = {
  gap: 16,
  paddingHorizontal: gutterPx,
  paddingTop: 16,
  paddingBottom: 48,
  flexGrow: 1,
};

const SAVED_A11Y_ACTIONS = [
  { name: "share", label: "Del" },
  { name: "map", label: "Vis på kartet" },
  { name: "remove", label: "Fjern fra Lagret" },
];

const GAP = 12;
const COLUMNS = { gap: GAP };

type Kind = "place" | "experience" | "business";
type Row = {
  key: string;
  kind: Kind;
  title: string;
  meta: string;
  placeId?: string;
  /** The tile's photo: the experience's own, else its place's cover. */
  photo?: PhotoSource;
  // Phase 19: every saved thing opens a page, and "Vis på kartet" focuses a
  // pin (a saved business shows its place).
  href: Href;
  mapKey: string;
};
const FILTERS: { key: Kind | null; label: string }[] = [
  { key: null, label: "Alle" },
  // Bedrifter are places too; Steder holds the clubs and city spaces.
  { key: "place", label: "Steder" },
  { key: "experience", label: "Opplevelser" },
  { key: "business", label: "Bedrifter" },
];

// Lagret, per the design (PDF p14) — the one unified Saved surface
// (REQUIRED_V1, master spec §11). Reads the same in-memory store the map's
// "Lagret" mode and the swipe deck write to, so a save anywhere shows here.
// BLOCKED_CONTRACT_GAP: persistence is contract-blocked (CB-5) — the list
// clears on reload.
export default function SavedScreen() {
  const { savedIds, toggle } = useMapSaved();
  const { isGuest } = useGuestMode();
  const reduced = useReducedMotion();
  // Half the row each, gap taken out, so a last odd tile is as wide as the
  // others (a 50 % share ignores the gap).
  const { width } = useWindowDimensions();
  const tile = useMemo(
    () => ({ width: (width - gutterPx * 2 - GAP) / 2 }),
    [width],
  );
  const savedExperienceCount = savedIds.filter((k) =>
    k.startsWith("experience:"),
  ).length;
  const [filter, setFilter] = useState<Kind | null>(null);
  const [shareFor, setShareFor] = useState<{
    key: string;
    title: string;
  } | null>(null);
  // The row put back with "Angre": the only row that fades in.
  const [restoredKey, setRestoredKey] = useState<string | null>(null);
  const unsave = (key: string, title: string) => {
    toggle(key);
    showToast({
      title: "Fjernet fra Lagret",
      body: title,
      icon: "bookmark-outline",
      action: {
        label: "Angre",
        onPress: () => {
          setRestoredKey(key);
          toggle(key);
        },
      },
    });
  };

  const rows = useMemo<Row[]>(
    () =>
      savedIds.flatMap((key): Row[] => {
        const [kind, id] = key.split(":") as [string, string];
        if (kind === "place") {
          const p = placeById(id);
          return p
            ? [
                {
                  key,
                  kind: p.kind === "bedrift" ? "business" : "place",
                  title: p.name,
                  // No star without a review.
                  meta: [
                    PLACE_KIND_LABEL[p.kind],
                    ratingTag(placeRating(p.id).score, placeRating(p.id).count),
                  ]
                    .filter(Boolean)
                    .join(" · "),
                  placeId: p.id,
                  href: `/place/${p.id}` as Href,
                  mapKey: key,
                },
              ]
            : [];
        }
        if (kind === "experience") {
          const e = experienceById(id);
          return e
            ? [
                {
                  key,
                  kind: "experience",
                  title: e.title,
                  meta: `${experienceKindLabel(e)} · ${whenLabel(e)}`,
                  placeId: e.placeId,
                  photo: e.photos[0],
                  href: `/experience/${e.id}` as Href,
                  mapKey: key,
                },
              ]
            : [];
        }
        if (kind === "business") {
          const b = businessById(id);
          return b
            ? [
                {
                  key,
                  kind: "business",
                  title: b.name,
                  meta: `Bedrift · ${b.category}`,
                  placeId: b.placeId,
                  href: `/place/${b.placeId}` as Href,
                  mapKey: `place:${b.placeId}`,
                },
              ]
            : [];
        }
        return [];
      }),
    [savedIds],
  );
  // The last save removed: the next save starts on Alle again.
  if (rows.length === 0 && filter !== null) setFilter(null);
  const visible = filter ? rows.filter((r) => r.kind === filter) : rows;

  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Lagret" />
      {/* Motion (user 2026-11-09: animations where they feel natural): an
          unsaved row fades out and the rows below close up; the one put back
          with "Angre" fades in. Nothing else fades in: not the list on
          opening, rows mounted while scrolling or rows a filter chip shows
          (review of the speed pass). */}
      <Animated.FlatList
        data={visible}
        keyExtractor={(r) => r.key}
        // Two photo tiles a row (user 2026-12-18, 0864: as Airbnb's
        // Ønskelister and Instagram's Lagret). Reanimated's layout
        // transition works on one column only, so the tiles left close up
        // without it.
        numColumns={2}
        columnWrapperStyle={COLUMNS}
        contentContainerStyle={LIST_CONTENT}
        ListHeaderComponent={
          <View className="gap-3 pb-2">
            {/* Approved addition (2026-11-06): turn saved experiences into a
                group decision. Signed in, two or more saved experiences. */}
            {!isGuest && savedExperienceCount >= 2 ? (
              <ListRow
                variant="card"
                icon="people-outline"
                title="Sveip lagrede med venner"
                subtitle={`${savedExperienceCount} lagrede opplevelser`}
                onPress={() =>
                  router.push({
                    pathname: "/group-swipe",
                    params: { from: "saved" },
                  })
                }
              />
            ) : null}
            {/* Nothing saved, nothing to filter: the chips go with the last
                save (walk 4 2026-12-25 #37). */}
            {rows.length > 0 ? (
              <View
                accessibilityRole="radiogroup"
                className="flex-row flex-wrap gap-2"
              >
                {FILTERS.map((f) => (
                  <Chip
                    key={f.label}
                    label={f.label}
                    size="sm"
                    role="radio"
                    selected={filter === f.key}
                    onPress={() => setFilter(f.key)}
                  />
                ))}
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          // A chip that hides everything is not «nothing saved» (Sveip #9).
          filter && rows.length > 0 ? (
            <EmptyState
              icon="bookmark-outline"
              title={`Ingen ${FILTERS.find((f) => f.key === filter)?.label.toLowerCase() ?? "treff"} lagret`}
              actionLabel="Vis alle"
              onAction={() => setFilter(null)}
            />
          ) : (
            <EmptyState
              icon="bookmark-outline"
              illustration={<Illustration name="emptySaved" />}
              title="Ingenting lagret – ennå"
              message="Lagre stedene og opplevelsene du ikke vil gå glipp av."
              actionLabel="Utforsk kartet"
              onAction={() => router.navigate("/map")}
            />
          )
        }
        renderItem={({ item }) => {
          const place = item.placeId ? placeById(item.placeId) : undefined;
          const photo =
            item.photo ?? (place ? libImage(coverForPlace(place)) : undefined);
          return (
            // The animated wrapper carries no className (dropped on a cold
            // start, CLAUDE.md); the tile inside keeps its own.
            <Animated.View
              style={tile}
              entering={
                reduced || item.key !== restoredKey
                  ? undefined
                  : FadeIn.duration(motion.duration.base)
              }
              exiting={
                reduced ? undefined : FadeOut.duration(motion.duration.fast)
              }
            >
              {/* Long press (Phase 18): Fjern, Del, Vis på kartet. */}
              <ContextMenu
                title={item.title}
                actions={[
                  {
                    label: "Fjern fra Lagret",
                    icon: "bookmark-outline",
                    afterClose: true,
                    destructive: true,
                    onPress: () => unsave(item.key, item.title),
                  },
                  {
                    label: "Del",
                    icon: "share-outline",
                    afterClose: true,
                    onPress: () =>
                      setShareFor({ key: item.key, title: item.title }),
                  },
                  {
                    label: "Vis på kartet",
                    icon: "map-outline",
                    afterClose: true,
                    onPress: () =>
                      router.navigate({
                        pathname: "/map",
                        params: {
                          focus: item.mapKey,
                          // At the peek, the map in view.
                          peek: "1",
                          at: String(Date.now()),
                        },
                      }),
                  },
                ]}
              >
                {(openMenu) => (
                  <View>
                    <Pressable
                      accessibilityRole="link"
                      accessibilityLabel={`${item.title}, ${item.meta}`}
                      // The long-press menu as screen-reader actions
                      // (Sveip #10).
                      accessibilityActions={SAVED_A11Y_ACTIONS}
                      onAccessibilityAction={(e) => {
                        const a = e.nativeEvent.actionName;
                        if (a === "share")
                          setShareFor({ key: item.key, title: item.title });
                        else if (a === "map")
                          router.navigate({
                            pathname: "/map",
                            params: {
                              focus: item.mapKey,
                              at: String(Date.now()),
                            },
                          });
                        else if (a === "remove") unsave(item.key, item.title);
                      }}
                      onLongPress={openMenu}
                      // Everything opens its page (a business its place).
                      onPress={() => router.push(item.href)}
                      press="card"
                      contentClassName="gap-2"
                    >
                      <View
                        className="overflow-hidden rounded-md bg-surfaceMuted"
                        style={{ aspectRatio: 1 }}
                      >
                        {photo ? (
                          <LoadingImage
                            source={photo}
                            contentFit="cover"
                            transition={150}
                            accessible={false}
                            style={{ flex: 1 }}
                          />
                        ) : (
                          <View className="flex-1 items-center justify-center">
                            <Icon
                              name="bookmark-outline"
                              size="xl"
                              tone="muted"
                            />
                          </View>
                        )}
                      </View>
                      <View className="gap-1">
                        <Text variant="label" numberOfLines={2}>
                          {item.title}
                        </Text>
                        <Text
                          variant="label"
                          weight="regular"
                          tone="muted"
                          numberOfLines={1}
                        >
                          {item.meta}
                        </Text>
                      </View>
                    </Pressable>
                    {/* A sibling over the photo, not a button inside the
                        tile's link. */}
                    <View className="absolute right-2 top-2">
                      <HeartToggle
                        kind="bookmark"
                        selected
                        variant="media"
                        size="sm"
                        label={`Fjern ${item.title} fra lagret`}
                        onToggle={() => unsave(item.key, item.title)}
                      />
                    </View>
                  </View>
                )}
              </ContextMenu>
            </Animated.View>
          );
        }}
      />
      {shareFor ? (
        <ShareSheet
          title={shareFor.title}
          slug={shareFor.key.replace(":", "/")}
          onClose={() => setShareFor(null)}
        />
      ) : null}
    </Screen>
  );
}
