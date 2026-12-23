// Inline photo gallery for detail views (place, business, group, listing):
// a rounded box that pages through the photos with dots (PhotoPager).
// Bundled fixture photos only (BLOCKED_CONTRACT_GAP: no media contract).
import { useState } from "react";
import { View } from "react-native";

import { PhotoPager } from "./PhotoPager";

import type { PhotoSource } from "@/fixtures/photoSource";
export function Gallery({
  photos,
  height = 200,
  label,
}: {
  photos: readonly PhotoSource[];
  height?: number;
  /** Accessible name, e.g. the place name. */
  label: string;
}) {
  const [page, setPage] = useState(0);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        photos.length > 1 ? `${label}, ${photos.length} bilder` : label
      }
      // Which photo shows (HIG review PAGES-10, 0841).
      accessibilityValue={
        photos.length > 1
          ? { text: `bilde ${page + 1} av ${photos.length}` }
          : undefined
      }
      style={{ height }}
      className="overflow-hidden rounded-md bg-surfaceMuted"
    >
      <PhotoPager photos={[...photos]} onIndexChange={setPage} />
    </View>
  );
}
