import { Image } from "expo-image";
import { View } from "react-native";

import { resultForMode } from "@/components/map/services/mapFixtureAdapter";
import { coverForItem } from "@/components/map/services/itemCover";
import type { DiscoveryItem } from "@/components/map/types/mapPresentation";
import { Icon, Text } from "@/components/ui";
import { places } from "@/fixtures";
import { likedInterestIds } from "@/lib/likedInterests";

// Onboarding's last step, «Valgt for deg» (founder 2026-11-29, D3; report
// R1): up to three real places or experiences near the person that share an
// interest they picked, each saying which ("Du valgte Klatring"). It
// replaces the old preview of three generic experiences. The same plain
// sort as For deg (likedInterests.ts): nothing scored. The cards do not
// open pages: before the account exists that would let someone join, save
// or chat without one (founder answer #1); «Se det på kartet» opens the
// first on the map once the account is made. So each is a plain row, not a
// bordered card that looks tappable (onboarding review 2026-11-29, 0641).

const MAX = 3;

/** Up to three nearby items matching the picked interests, nearest first;
 *  the nearest three of anything when none match. */
export function pickedForYou(interests: readonly string[]): {
  items: DiscoveryItem[];
  matched: boolean;
} {
  const { items } = resultForMode({
    mode: "forYou",
    places,
    query: "",
    savedIds: [],
    liked: likedInterestIds(interests),
  });
  const matches = items.filter((i) => i.reason).slice(0, MAX);
  return matches.length
    ? { items: matches, matched: true }
    : { items: items.slice(0, MAX), matched: false };
}

export function PickedForYou({ items }: { items: DiscoveryItem[] }) {
  return (
    <View className="gap-4">
      {items.map((item) => {
        const cover = coverForItem(item);
        return (
          <View
            key={item.markerId}
            accessible
            accessibilityLabel={[item.title, item.reason, item.subtitle]
              .filter(Boolean)
              .join(", ")}
            className="flex-row items-center gap-3"
          >
            <View className="h-14 w-14 items-center justify-center overflow-hidden rounded-sm bg-surfaceMuted">
              {cover ? (
                <Image
                  source={cover}
                  contentFit="cover"
                  style={{ width: 56, height: 56 }}
                  accessibilityIgnoresInvertColors
                />
              ) : (
                <Icon name="tp-experience" size="md" tone="ink" />
              )}
            </View>
            <View className="flex-1 gap-1">
              <Text variant="body" weight="semibold" numberOfLines={1}>
                {item.title}
              </Text>
              {item.reason ? (
                <Text variant="caption" weight="semibold" numberOfLines={1}>
                  {item.reason}
                </Text>
              ) : null}
              <Text variant="caption" tone="muted" numberOfLines={1}>
                {item.subtitle}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}
