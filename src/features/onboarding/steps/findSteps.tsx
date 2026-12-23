// The «find» pages of the onboarding (prototype v69): Steder (3), Utvalget
// (30, the stack), Interesser (4) and «Her er noen steder» (5). They give
// before they ask: kinds of places, five real places to swipe, the interests
// lighting up the town, and five places for those interests to keep. Every
// list is a plain lookup over the fixtures (find/places.ts); nothing is
// ranked. A place kept here goes to the draft's `saved` and reaches Lagret
// once the account is made (finish.ts); nothing opens a page before then
// (founder answer #1).
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Keyboard,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from "react-native";

import { placeTypeLabel } from "@/components/map/services/itemType";
import {
  ChipGroup,
  HeartToggle,
  Pressable,
  SearchBar,
  Text,
} from "@/components/ui";
import {
  interestById,
  interestForLabel,
  type Interest,
} from "@/fixtures/catalog/interests";
import { coverForPlace, imagePreview, libThumb } from "@/fixtures/images";
import { useFocusOnMount } from "@/hooks/useFocusOnMount";
import { distanceLabelFor } from "@/lib/origin";
import { useThemeColors } from "@/theme";

import { SEARCH_MAX } from "../data/limits";
import { useOnbDraft, type OnbDraft } from "../draft";
import { STACK } from "../flow";
import { HERO_OVERLAP, MapHero } from "../find/MapHero";
import { ShellHeader } from "../shellHeader";
import {
  KINDS,
  findOrigin,
  interestMatches,
  payoff,
  pickerSections,
  stackItems,
} from "../find/places";
import { StackDeck } from "../find/StackDeck";
import { OnbPage, OnbTitle } from "./OnbPage";
import type { StepDefs } from "./types";
import { BoldTick } from "./marks";

const MIN_PICKS = 5;

const toggle = (list: readonly string[], v: string) =>
  list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

// ---------- 3 Steder ----------

/** A tile's height: 128 at most, less on a short phone so all eight fit
 *  above the footer as in the prototype (audit 2026-12-09 a18). */
const tileHeight = (screenH: number) =>
  Math.round(Math.min(128, Math.max(96, screenH * 0.14)));

/** The prototype's .ktile::after, in its photo ink (26, 15, 8). */
const TILE_SHADE = ["rgba(26,15,8,0)", "rgba(26,15,8,0.76)"] as const;

function KindTile({
  label,
  photo,
  on,
  height,
  onPress,
}: {
  label: string;
  photo: (typeof KINDS)[number]["photo"];
  on: boolean;
  height: number;
  onPress: () => void;
}) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      onPress={onPress}
      className="flex-1"
      contentClassName={`overflow-hidden rounded-md border-2 ${on ? "border-ink" : "border-surface"}`}
    >
      {/* A plain height: the class on Pressable's inner view collapsed it on
          the device (emulator walk 2026-12-09). */}
      <View style={{ height }} />
      <Image
        source={libThumb(photo)}
        contentFit="cover"
        style={StyleSheet.absoluteFill}
        accessibilityIgnoresInvertColors
      />
      {/* The prototype's shade: clear down to 30 %, then the photo ink at
          76 % at the foot; no band behind the label (parity audit Low). */}
      <LinearGradient
        pointerEvents="none"
        colors={TILE_SHADE}
        locations={[0.3, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View className="absolute bottom-0 left-0 right-0 px-3 pb-2">
        <Text
          variant="label"
          weight="semibold"
          tone="onMedia"
          numberOfLines={2}
        >
          {label}
        </Text>
      </View>
      {on ? (
        // A white tick on an ember disc, top right (prototype). Place and
        // fill are plain styles: the classes were dropped inside Pressable's
        // inner view on the device (audit 2026-12-09 a17).
        <View
          className="items-center justify-center rounded-full"
          style={{
            position: "absolute",
            top: 9,
            right: 9,
            width: 28,
            height: 28,
            backgroundColor: c.ember,
          }}
        >
          <BoldTick color={c.onMedia} />
        </View>
      ) : null}
    </Pressable>
  );
}

function StederPage() {
  const kinds = useOnbDraft((s) => s.kinds);
  const patch = useOnbDraft((s) => s.patch);
  const tileH = tileHeight(useWindowDimensions().height);
  const rows: (typeof KINDS)[number][][] = [];
  for (let i = 0; i < KINDS.length; i += 2) rows.push(KINDS.slice(i, i + 2));
  return (
    <OnbPage
      title="Hva slags steder liker du?" // [F]
      sub="Velg én eller flere. Så viser vi deg steder." // [F]
    >
      <View
        className="gap-3"
        accessibilityLabel="Hva slags steder liker du?" // [F]
      >
        {rows.map((row) => (
          <View key={row[0]!.key} className="flex-row gap-3">
            {row.map((k) => (
              <KindTile
                key={k.key}
                label={k.label}
                photo={k.photo}
                on={kinds.includes(k.key)}
                height={tileH}
                onPress={() => patch({ kinds: toggle(kinds, k.key) })}
              />
            ))}
          </View>
        ))}
      </View>
    </OnbPage>
  );
}

// ---------- 30 Utvalget ----------

function StackPage() {
  const kinds = useOnbDraft((s) => s.kinds);
  const area = useOnbDraft((s) => s.area);
  const origin = useMemo(() => findOrigin(area), [area]);
  const items = useMemo(() => stackItems(kinds, origin), [kinds, origin]);
  const focusRef = useFocusOnMount();
  return (
    <View className="flex-1 gap-6 px-4 pb-6 pt-4">
      <View className="gap-2">
        <Text variant="display" accessibilityRole="header" ref={focusRef}>
          Hva liker du?
        </Text>
        <Text variant="body" tone="muted">
          {
            "Sveip til høyre på det du liker, så lærer vi smaken din å kjenne." // [F]
          }
        </Text>
      </View>
      {/* Inset 8 pt inside the gutters, as the prototype's .stackwrap. */}
      <View className="flex-1 px-2">
        <StackDeck items={items} origin={origin} showDist={!!area} />
      </View>
    </View>
  );
}

// ---------- 4 Interesser ----------

function InteresserPage() {
  const kinds = useOnbDraft((s) => s.kinds);
  const picks = useOnbDraft((s) => s.picks);
  const patch = useOnbDraft((s) => s.patch);
  const [q, setQ] = useState("");
  // With the keyboard up the search field docks under the header, the title
  // scrolled away whole: a partial scroll left half the title as a sliver
  // under the progress bar (parity audit 2026-12-13, Low).
  const listRef = useRef<ScrollViewInstance | null>(null);
  const [titleH, setTitleH] = useState(0);
  const [searching, setSearching] = useState(false);
  // A short hit list («Yoga» alone) left too little to scroll the title
  // away, so it stopped part way under the progress bar (phone walk
  // 2026-12-23). While searching, the content is at least the view plus the
  // title tall, so the dock always goes the whole way.
  const [viewH, setViewH] = useState(0);
  useEffect(() => {
    if (!searching || !titleH) return;
    const dock = () => listRef.current?.scrollTo({ y: titleH, animated: true });
    const sub = Keyboard.addListener("keyboardDidShow", dock);
    if (Keyboard.isVisible()) dock();
    return () => sub.remove();
  }, [searching, titleH]);
  const matches = useMemo(() => interestMatches(q), [q]);
  // Every category open from the start: the page asks for five, and the
  // kinds picked on Steder alone could hold fewer (walk 2026-12-12 S1).
  // They still come first.
  const sections = useMemo(
    () => pickerSections(kinds, picks, true),
    [kinds, picks],
  );
  const pickedLabels = useMemo(
    () =>
      picks.flatMap((id) => {
        const i = interestById(id);
        return i ? [i.label] : [];
      }),
    [picks],
  );
  const onToggle = (label: string) => {
    const i = interestForLabel(label);
    if (i) patch({ picks: toggle(picks, i.id) });
  };
  const group = (title: string, items: readonly Interest[]) => (
    <View key={title} className="gap-2">
      {/* Uppercase like the prototype's .grp h3 (audit 0689). */}
      <Text
        variant="caption"
        weight="semibold"
        tone="muted"
        className="uppercase tracking-wide"
        accessibilityRole="header"
      >
        {title}
      </Text>
      <ChipGroup
        multiple
        label={title}
        options={items.map((i) => i.label)}
        value={pickedLabels}
        onChange={onToggle}
      />
    </View>
  );
  return (
    <View className="flex-1">
      <MapHero picks={picks} />
      {/* The page is a sheet over the map's lower edge, holding the header
          (prototype mapmode). */}
      <View
        className="flex-1 overflow-hidden rounded-t-xl bg-background"
        style={{ marginTop: -HERO_OVERLAP }}
      >
        <View className="pt-2">
          <ShellHeader />
        </View>
        <ScrollView
          ref={listRef}
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          stickyHeaderIndices={[1]}
          onLayout={(e) => setViewH(e.nativeEvent.layout.height)}
          contentContainerStyle={
            searching && viewH && titleH
              ? { minHeight: viewH + titleH }
              : undefined
          }
        >
          <View
            className="gap-2 px-4 pt-4"
            onLayout={(e) => setTitleH(e.nativeEvent.layout.height)}
          >
            <Text variant="display" accessibilityRole="header">
              Lys opp byen din
            </Text>
            <Text variant="body" tone="muted">
              Velg minst 5 interesser.
            </Text>
          </View>
          <View className="bg-background px-4 py-3">
            <SearchBar
              autoCapitalize="none"
              focusRing
              placeholder="Søk etter en interesse"
              accessibilityLabel="Søk etter en interesse"
              value={q}
              onChangeText={setQ}
              onFocus={() => setSearching(true)}
              onBlur={() => setSearching(false)}
              maxLength={SEARCH_MAX}
            />
          </View>
          <View className="gap-4 px-4 pb-6">
            {matches ? (
              matches.length ? (
                group("Treff", matches)
              ) : (
                <Text variant="label" tone="muted">
                  {`Ingen interesser passer «${q.trim()}».`}
                </Text>
              )
            ) : (
              sections.map((s) => group(s.title, s.items))
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

// ---------- 5 «Her er noen steder» ----------

function HerErPage() {
  const picks = useOnbDraft((s) => s.picks);
  const kinds = useOnbDraft((s) => s.kinds);
  const area = useOnbDraft((s) => s.area);
  const saved = useOnbDraft((s) => s.saved);
  const patch = useOnbDraft((s) => s.patch);
  const origin = useMemo(() => findOrigin(area), [area]);
  const rows = useMemo(
    () => payoff(picks, kinds, origin),
    [picks, kinds, origin],
  );
  // The rows count as seen, so the reveal pages do not show them again.
  useEffect(() => {
    const d = useOnbDraft.getState();
    const add = rows
      .map((r) => r.place.id)
      .filter((id) => !d.seen.includes(id));
    if (add.length) d.patch({ seen: [...d.seen, ...add] });
  }, [rows]);
  const onToggleSave = (id: string, title: string) => {
    const on = !saved.includes(id);
    patch({ saved: on ? [...saved, id] : saved.filter((x) => x !== id) });
    AccessibilityInfo.announceForAccessibility(
      on ? `${title} er lagret.` : `${title} er ikke lagret lenger.`, // [F]
    );
  };
  return (
    <View className="flex-1">
      <MapHero picks={picks} />
      <View
        className="flex-1 overflow-hidden rounded-t-xl bg-background"
        style={{ marginTop: -HERO_OVERLAP }}
      >
        <View className="pt-2">
          <ShellHeader />
        </View>
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          <View className="gap-6 px-4 pb-6 pt-4">
            <OnbTitle
              eyebrow={"Fra interessene dine" /* [F] */}
              title={"Her er noen steder" /* [F] */}
              sub={
                "Steder ut fra det du valgte. Lagre dem du vil se igjen." /* [F] */
              }
            />
            <View className="gap-4">
              {rows.map(({ place }) => {
                const on = saved.includes(place.id);
                const meta = [
                  placeTypeLabel(place),
                  area ? distanceLabelFor(place.coord, origin) : null,
                ]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <View key={place.id} className="flex-row items-center gap-3">
                    <View
                      accessible
                      accessibilityLabel={`${place.name}, ${meta}`}
                      className="flex-1 flex-row items-center gap-3"
                    >
                      <View className="overflow-hidden rounded-sm bg-surfaceMuted">
                        <Image
                          source={libThumb(coverForPlace(place))}
                          placeholder={imagePreview(
                            libThumb(coverForPlace(place)),
                          )}
                          contentFit="cover"
                          style={{ width: 72, height: 72 }}
                          accessibilityIgnoresInvertColors
                        />
                      </View>
                      <View className="flex-1 gap-1">
                        <Text variant="title" numberOfLines={2}>
                          {place.name}
                        </Text>
                        <Text variant="caption" tone="muted" numberOfLines={1}>
                          {meta}
                        </Text>
                      </View>
                    </View>
                    <HeartToggle
                      kind="bookmark"
                      variant="ghost"
                      selectedTone="ink"
                      selected={on}
                      onToggle={() => onToggleSave(place.id, place.name)}
                      label={
                        on
                          ? `Fjern ${place.name} fra lagret`
                          : `Lagre ${place.name}`
                      }
                    />
                  </View>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

export const FIND_STEPS: StepDefs = {
  3: {
    Page: StederPage,
    ready: (d: OnbDraft) => d.kinds.length > 0,
    why: () => "Velg minst ett sted.", // [F]
  },
  [STACK]: {
    Page: StackPage,
  },
  4: {
    Page: InteresserPage,
    bleed: true,
    hero: true,
    // Its search hides the footer while the keyboard is up, as Område, Språk
    // and Nasjonalitet do (parity audit 2026-12-13 H1).
    search: true,
    cta: (d: OnbDraft) => {
      const n = d.picks.length;
      return n < MIN_PICKS ? `Velg ${MIN_PICKS - n} til` : "Fortsett"; // [F]
    },
    ready: (d: OnbDraft) => d.picks.length >= MIN_PICKS,
    why: (d: OnbDraft) => {
      const n = d.picks.length;
      return n
        ? `Du har valgt ${n}. Velg ${MIN_PICKS - n} til.` // [F]
        : "Velg minst 5 interesser.";
    },
  },
  5: {
    Page: HerErPage,
    bleed: true,
    hero: true,
  },
};
