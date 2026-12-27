import { router, type Href } from "expo-router";
import { useState } from "react";
import { FlatList, View } from "react-native";

import {
  EmptyState,
  FollowButton,
  Header,
  IconButton,
  Screen,
  Text,
  Button,
  Chip,
  SearchBar,
  Sheet,
  SheetActions,
} from "@/components/ui";
import { foldNb } from "@/lib/foldNb";
import { InterestPicker } from "@/components/pickers/InterestPicker";
import { SignInPrompt } from "@/components/SignInPrompt";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { people, type MockPerson } from "@/fixtures";
import { AREAS } from "@/fixtures/catalog/areas";
import { distanceFromOrigin, useOrigin } from "@/lib/origin";
import { useMyProfile } from "@/lib/myProfile";
import { toggleFollow as toggleFollowing, useFollowing } from "@/lib/following";

import { PersonListRow } from "./PersonListRow";

// People discovery. BLOCKED_CONTRACT_GAP: no person entity, social
// graph, or follow backend. Following is local demo state (reset on reload) and a
// guest is sent to the demo sign-in prompt instead of a fake follow success.
// How far an area may lie from the origin to count as Nærheten: the map's
// own «nearby» scale, about a short trip across town.
const NEAR_M = 5000;

export default function PeopleScreen() {
  const guest = useGuestMode();
  const following = useFollowing();
  const me = useMyProfile();
  const [signIn, setSignIn] = useState(false);
  // PDF p22: Alle / Nærheten / Interesser tabs + "Filter folk" sheet.
  const [tab, setTab] = useState<"all" | "near" | "interests">("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterTags, setFilterTags] = useState<string[]>([]);
  // A name or @handle (controls review 2026-12-24, item 80), folded so
  // «oystein» finds «Øystein».
  const [query, setQuery] = useState("");
  const needle = foldNb(query.trim());
  const shared = (p: MockPerson) =>
    p.interests.filter((i) => me.interests.includes(i));
  // Nærheten: people whose area lies near the origin (the map's starting
  // point or your position), nearest first (review 2026-12-19, Profil #8:
  // it was everyone outside Grünerløkka's name).
  const origin = useOrigin();
  const away = (p: MockPerson) => {
    const area = AREAS.find((a) => a.name === p.area);
    return area ? distanceFromOrigin(area.coord, origin) : Infinity;
  };
  const filtered = people.filter((p) => {
    if (needle && !foldNb(`${p.name} ${p.handle}`).includes(needle))
      return false;
    if (tab === "near" && away(p) > NEAR_M) return false;
    if (tab === "interests" && shared(p).length === 0) return false;
    if (filterTags.length && !p.interests.some((i) => filterTags.includes(i)))
      return false;
    return true;
  });
  const list =
    tab === "near" ? [...filtered].sort((a, b) => away(a) - away(b)) : filtered;

  const toggleFollow = (id: string) => {
    if (guest.isGuest) {
      setSignIn(true);
      return;
    }
    toggleFollowing(id);
  };

  return (
    <Screen edges={["top"]}>
      <Header title="Oppdag folk" />
      <View className="px-gutter pb-2 pt-3">
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Søk etter navn eller brukernavn"
          accessibilityLabel="Søk etter folk"
        />
      </View>
      <FlatList
        data={list}
        keyExtractor={(p) => p.id}
        contentContainerClassName="px-gutter pb-12"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListEmptyComponent={
          <EmptyState
            fill={false}
            icon="people-outline"
            title="Ingen treff"
            message={
              needle
                ? `Ingen matcher «${query.trim()}».`
                : "Prøv et annet filter."
            }
            actionLabel="Vis alle"
            onAction={() => {
              setTab("all");
              setFilterTags([]);
              setQuery("");
            }}
          />
        }
        ListHeaderComponent={
          <View className="gap-3 pb-3 pt-1">
            <Text variant="label" weight="regular" tone="muted">
              Folk du kanskje vil bli kjent med.
            </Text>
            {/* No "N felles" counts: the spec defines no mutual-friend
                count (review 2026-11-18 G-08). */}

            <View className="flex-row flex-wrap items-center gap-2">
              <Chip
                label="Alle"
                size="sm"
                role="radio"
                selected={tab === "all"}
                onPress={() => setTab("all")}
              />
              <Chip
                label="Nærheten"
                size="sm"
                role="radio"
                selected={tab === "near"}
                onPress={() => setTab("near")}
              />
              <Chip
                label="Interesser"
                size="sm"
                role="radio"
                selected={tab === "interests"}
                onPress={() => setTab("interests")}
              />
              <IconButton
                icon="options-outline"
                label="Filter folk"
                variant="outline"
                size="sm"
                badge={filterTags.length > 0}
                selected={filterTags.length > 0}
                onPress={() => setFilterOpen(true)}
                className="ml-auto"
              />
              <IconButton
                icon="person-add-outline"
                label="Inviter venner"
                variant="outline"
                size="sm"
                onPress={() => router.push("/invite")}
              />
            </View>
          </View>
        }
        ItemSeparatorComponent={() => <View className="h-2" />}
        renderItem={({ item }) => (
          <PersonRow
            person={item}
            shared={shared(item)}
            following={following.has(item.id)}
            onPress={() => router.push(`/people/${item.id}` as Href)}
            onFollow={() => toggleFollow(item.id)}
          />
        )}
      />

      <Sheet
        visible={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="Filter folk"
        // A long picker (design audit 2026-12-25: ~80 chips ran off the
        // sheet): tall, the shared interest picker's search pinned on top,
        // the interests scrolling, the buttons pinned at the foot, as
        // Rediger profil's Interesser.
        fullHeight
      >
        <View className="flex-1 gap-3">
          <InterestPicker
            fill
            value={filterTags}
            onToggle={(t) =>
              setFilterTags((s) =>
                s.includes(t) ? s.filter((x) => x !== t) : [...s, t],
              )
            }
          />
          <View className="border-t border-line bg-background pt-3">
            <SheetActions>
              <Button
                label={`Vis ${list.length} personer`}
                variant="ink"
                onPress={() => setFilterOpen(false)}
              />
              {filterTags.length ? (
                <Button
                  label="Nullstill"
                  variant="secondary"
                  onPress={() => setFilterTags([])}
                />
              ) : null}
            </SheetActions>
          </View>
        </View>
      </Sheet>
      <SignInPrompt
        visible={signIn}
        onClose={() => setSignIn(false)}
        action="følge folk"
      />
    </Screen>
  );
}

// A flat row, as Følgere and Venner (design audit 2026-12-25): the Følg
// button sits beside the pressable part, never inside it.
// The line says why they are here when it is a fact from both profiles:
// the interests you share, as Følgere says it (user 2026-12-26, B5); else
// their area.
function PersonRow({
  person,
  shared,
  following,
  onPress,
  onFollow,
}: {
  person: MockPerson;
  shared: readonly string[];
  following: boolean;
  onPress: () => void;
  onFollow: () => void;
}) {
  return (
    <PersonListRow
      person={person}
      line={shared.length > 0 ? `Felles: ${shared.join(", ")}` : person.area}
      onPress={onPress}
      action={
        <FollowButton
          following={following}
          onPress={onFollow}
          name={person.name}
        />
      }
    />
  );
}
