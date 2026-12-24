// Inline photo gallery for detail views (place, business, group, listing):
// a rounded box that pages through the photos with dots (PhotoPager). A tap
// opens the photos full screen (controls review 2026-12-24, item 60); a
// screen reader swipes up or down to turn them and activates to open them.
// Bundled fixture photos only (BLOCKED_CONTRACT_GAP: no media contract).
import { useState } from "react";
import { View, type AccessibilityActionEvent } from "react-native";

import { PhotoViewer } from "@/components/ui";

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
  // The page a screen reader asked for (the pager scrolls there).
  const [asked, setAsked] = useState<number | undefined>(undefined);
  const [viewerAt, setViewerAt] = useState<number | null>(null);
  const many = photos.length > 1;
  const turn = (d: number) => {
    const next = Math.max(0, Math.min(photos.length - 1, page + d));
    setAsked(next);
    setPage(next);
  };
  const onAction = (e: AccessibilityActionEvent) => {
    const name = e.nativeEvent.actionName;
    if (name === "increment") turn(1);
    else if (name === "decrement") turn(-1);
    else if (name === "activate") setViewerAt(page);
  };
  return (
    <>
      <View
        accessible
        accessibilityRole={many ? "adjustable" : "imagebutton"}
        accessibilityLabel={many ? `${label}, ${photos.length} bilder` : label}
        accessibilityHint="Åpner bildene i full skjerm"
        // Which photo shows (HIG review PAGES-10, 0841).
        accessibilityValue={
          many ? { text: `bilde ${page + 1} av ${photos.length}` } : undefined
        }
        accessibilityActions={[
          ...(many
            ? [
                { name: "increment" as const, label: "Neste bilde" },
                { name: "decrement" as const, label: "Forrige bilde" },
              ]
            : []),
          { name: "activate" as const, label: "Åpne bildene" },
        ]}
        onAccessibilityAction={onAction}
        style={{ height }}
        className="overflow-hidden rounded-md bg-surfaceMuted"
      >
        <PhotoPager
          photos={[...photos]}
          onIndexChange={setPage}
          page={asked}
          onPress={(i) => setViewerAt(i)}
        />
      </View>
      <PhotoViewer
        photos={photos}
        index={viewerAt}
        onClose={() => setViewerAt(null)}
        label={label}
      />
    </>
  );
}
