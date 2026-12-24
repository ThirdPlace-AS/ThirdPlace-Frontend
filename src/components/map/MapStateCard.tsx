// The map's floating state cards: the empty overlay (no results) and the
// card that holds it and the error state. Taps outside the card still reach
// the map.
import type React from "react";
import { View } from "react-native";

import { Button, Chip, EmptyState } from "@/components/ui";
import { useElevation } from "@/theme";

import { appliedFilterChips, type MapFilters } from "./services/mapFilters";
import type { DiscoveryMode } from "./types/mapPresentation";

export function MapStateCard({
  children,
  dim = false,
}: {
  children: React.ReactNode;
  /** Dims the map behind the card, so a state that stops the map (offline)
   *  does not read as part of it (HIG review PHONE-24, 0849). Taps still
   *  reach the map and its buttons. */
  dim?: boolean;
}) {
  const elev = useElevation();
  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-0 items-center justify-center p-gutter"
    >
      {dim ? (
        <View pointerEvents="none" className="absolute inset-0 bg-scrim/40" />
      ) : null}
      <View className="w-full max-w-sm rounded-md bg-surface" style={elev.e2}>
        {children}
      </View>
    </View>
  );
}

// The choices an empty result offers in place of a full reset: the search
// and the filters that narrow it, at most MAX_REMOVALS (controls review
// 2026-12-24 item 34). The sort changes no count, so it is not one of them.
const MAX_REMOVALS = 3;
export type EmptyRemoval = { key: string; label: string };
export function emptyRemovals(
  filters: MapFilters,
  query: string,
): EmptyRemoval[] {
  const out: EmptyRemoval[] = [];
  const q = query.trim();
  if (q) out.push({ key: "query", label: "Fjern søket" });
  for (const c of appliedFilterChips(filters)) {
    if (c.key === "ratingSort") continue;
    out.push({ key: c.key, label: `Fjern «${c.label}»` });
  }
  return out.slice(0, MAX_REMOVALS);
}

// No results for the current mode and filters. An empty Lagret with nothing
// saved says so (the Lagret page's copy) and offers no reset (0465). When the
// search or filters hide everything (Lagret included, item 18), the card offers
// to take away one of them, the search first, with Nullstill second (item 34);
// nothing is added to the map itself.
export function MapEmptyCard({
  mode,
  message,
  onReset,
  onTrending,
  filters,
  query = "",
  hiddenBySearch = false,
  onApplyFilters,
  onClearQuery,
}: {
  mode: DiscoveryMode;
  message: string;
  onReset: () => void;
  /** Live with nothing on now (M5): over to Trending. */
  onTrending?: () => void;
  /** The applied filters and search, for the «Fjern …» choices. */
  filters?: MapFilters;
  query?: string;
  /** Lagret holds items, but the search or filters hide them all. */
  hiddenBySearch?: boolean;
  onApplyFilters?: (next: MapFilters) => void;
  onClearQuery?: () => void;
}) {
  const removals = filters ? emptyRemovals(filters, query) : [];
  const remove = (key: string) => {
    if (key === "query") {
      onClearQuery?.();
      return;
    }
    if (!filters) return;
    const chip = appliedFilterChips(filters).find((c) => c.key === key);
    if (chip) onApplyFilters?.(chip.remove(filters));
  };
  const narrowed = removals.length > 0;
  return (
    <MapStateCard>
      {mode === "saved" && !hiddenBySearch ? (
        <EmptyState
          fill={false}
          icon="bookmark-outline"
          title="Ingenting lagret – ennå"
          message="Lagre stedene og opplevelsene du ikke vil gå glipp av."
        />
      ) : mode === "live" && onTrending ? (
        // Nothing on now or in the next hours (M5, phone review 2026-12-15).
        <EmptyState
          fill={false}
          icon="time-outline"
          title="Ikke noe akkurat nå"
          message={message}
          actionLabel="Se Trending"
          onAction={onTrending}
        />
      ) : narrowed ? (
        <EmptyState
          fill={false}
          icon={mode === "saved" ? "bookmark-outline" : "search"}
          title="Ingen treff"
          message={message}
          footer={
            <View className="w-full items-center gap-4">
              <View className="flex-row flex-wrap justify-center gap-2">
                {removals.map((r) => (
                  <Chip
                    key={r.key}
                    label={r.label}
                    icon="close"
                    variant="outline"
                    size="sm"
                    onPress={() => remove(r.key)}
                  />
                ))}
              </View>
              <Button
                label="Nullstill"
                variant="secondary"
                size="sm"
                rounded="full"
                fullWidth={false}
                onPress={onReset}
              />
            </View>
          }
        />
      ) : (
        <EmptyState
          fill={false}
          icon="search"
          title="Ingen treff"
          message={message}
          actionLabel="Nullstill"
          onAction={onReset}
        />
      )}
    </MapStateCard>
  );
}
