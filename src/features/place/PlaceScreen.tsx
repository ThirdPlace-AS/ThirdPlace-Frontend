// Place page (/place/[id]), Phase 12: the video-style PlacePage (H5d) under
// the same top bar as the experience page. Lagret, an experience's venue
// row, "Flere steder i nærheten" and deep links open it; map pins open the
// same PlacePage in the map's page sheet (2026-11-09), Sveip's arrow in place
// (SwipeDetails, 2026-11-18).
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useCallback, useMemo, useRef, type ComponentRef } from "react";
import {
  ScrollView,
  View,
  type ScrollViewInstance,
  type HostInstance,
} from "react-native";

import { PageScrollContext, scrollAnchorIn } from "@/components/pageScroll";
import { SheetStageContext, useRouteStage } from "@/components/map/sheetStage";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { placeCaption } from "@/components/experience/experienceMeta";
import { markerId } from "@/components/map/types/mapPresentation";
import { PlacePage } from "@/components/place/PlacePage";
import { EmptyState, Header, Screen, StatusBarStyle } from "@/components/ui";
import { placeById } from "@/fixtures";
import { PageTopBar } from "@/features/entity/PageTopBar";
import { goBackOr } from "@/lib/navigation";

export default function PlaceScreen() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const place = placeById(id);
  if (!place) {
    return (
      <Screen edges={["top", "bottom"]}>
        <Header title="Sted" />
        <EmptyState
          icon="location-outline"
          title="Fant ikke stedet"
          actionLabel="Til kartet"
          onAction={() => goBackOr("/map")}
        />
      </Screen>
    );
  }
  return <PlacePageBody place={place} />;
}

export function PlacePageBody({
  place,
  onBack,
}: {
  place: NonNullable<ReturnType<typeof placeById>>;
  /** Set where the page is open in place (Sveip's details). */
  onBack?: () => void;
}) {
  const insets = useSafeAreaInsets();
  // The rating link scrolls to the page's reviews (pageScroll.ts).
  const stage = useRouteStage();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const boxRef = useRef<ComponentRef<typeof View>>(null);
  const scrollToAnchor = useCallback(
    (anchor: HostInstance | null) =>
      scrollAnchorIn(boxRef.current, anchor, 16, (y) =>
        scrollRef.current?.scrollTo({ y, animated: true }),
      ),
    [],
  );
  const scroller = useMemo(() => ({ scrollToAnchor }), [scrollToAnchor]);
  // The chat is the page's Samtalen section; the floating chat card went
  // (founder 2026-12-25: the chat shows once).
  return (
    <View className="flex-1 bg-background">
      <StatusBarStyle style="auto" />
      <PageTopBar
        // "Byrom · Kolsås" (Phase 19): what it is and where.
        caption={placeCaption(place)}
        shareMessage={`${place.name} på ThirdPlace: thirdplace.app/place/${place.id}`}
        savedKey={markerId("place", place.id)}
        onBack={onBack}
      />
      <ScrollView
        ref={scrollRef}
        contentContainerClassName="px-6 pt-4"
        // The page bottom (48) above the home indicator.
        contentContainerStyle={{ paddingBottom: insets.bottom + 48 }}
        keyboardShouldPersistTaps="handled"
      >
        <PageScrollContext.Provider value={scroller}>
          {/* In stages, so the push starts at once (0616). */}
          <SheetStageContext.Provider value={stage}>
            <View ref={boxRef}>
              <PlacePage
                place={place}
                onNavigate={(href: Href) => router.push(href)}
              />
            </View>
          </SheetStageContext.Provider>
        </PageScrollContext.Provider>
      </ScrollView>
    </View>
  );
}
