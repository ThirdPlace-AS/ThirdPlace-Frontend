// Bundled demo photo for a discovery item (browse cards). Fixture art only —
// no media contract. Returns undefined when the item has no photo, so the
// card can fall back to its placeholder.

import { experienceById, groupById, placeById } from "@/fixtures";
import { coverForPlace, libImage, photosForPlace } from "@/fixtures/images";

import type { DiscoveryItem } from "../types/mapPresentation";

import type { PhotoSource } from "@/fixtures/photoSource";
export function coverForItem(
  item: Pick<DiscoveryItem, "kind" | "id">,
): PhotoSource | undefined {
  switch (item.kind) {
    case "place": {
      const p = placeById(item.id);
      return p ? libImage(coverForPlace(p)) : undefined;
    }
    case "experience":
      return experienceById(item.id)?.photos[0];
    case "group": {
      const g = groupById(item.id);
      return g ? libImage(g.cover) : undefined;
    }
    default:
      return undefined;
  }
}

/** Every photo for a card or detail gallery, cover first (at least two per
 * item since 2026-11-06). Empty when there is none. */
export function photosForItem(
  item: Pick<DiscoveryItem, "kind" | "id">,
): PhotoSource[] {
  switch (item.kind) {
    case "experience":
      return experienceById(item.id)?.photos ?? [];
    case "place": {
      const p = placeById(item.id);
      return p ? photosForPlace(p).map(libImage) : [];
    }
    case "group":
      return (groupById(item.id)?.photos ?? []).map(libImage);
    default: {
      const cover = coverForItem(item);
      return cover ? [cover] : [];
    }
  }
}
