// Enterprise page (/enterprise/[id]), 2026-12-19: «Let enterprises post
// stories too», the user's pick «Make an enterprise page first». No PDF page:
// an enterprise (TP-D-004's fourth role) had no page in the app, so its
// stories had nowhere to show. Built from the group page's parts: its
// locations' photos, what it says about itself, its stories («Historier»,
// with a + for whoever runs it) and its locations as rows that open their
// place pages. MOCK data (`enterprises` in src/fixtures); nothing here
// claims a rule about what an enterprise is or may do.
import { router, useLocalSearchParams, type Href } from "expo-router";
import { View } from "react-native";

import { Gallery } from "@/components/map/Gallery";
import { MomentsRow } from "@/components/stories/StoryRows";
import { ListRow, Text } from "@/components/ui";
import {
  PLACE_KIND_LABEL,
  areaLabel,
  enterpriseById,
  placeById,
  type MockPlace,
} from "@/fixtures";
import { coverForPlace, libImage } from "@/fixtures/images";
import { EntityPage } from "@/features/entity/EntityPage";
import { enterpriseOwner } from "@/lib/stories";

export default function EnterpriseScreen() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const ent = enterpriseById(id);
  const places = (ent?.placeIds ?? []).flatMap((p) => {
    const place = placeById(p);
    return place ? [place] : [];
  });

  return (
    <EntityPage
      title={ent?.name ?? "Enterprise"}
      missing={ent ? undefined : "Fant ikke selskapet"}
    >
      {() =>
        ent ? (
          <View className="gap-6">
            <View className="gap-3">
              {places.length > 0 ? (
                <Gallery
                  photos={places.map((p) => libImage(coverForPlace(p)))}
                  height={200}
                  label={ent.name}
                />
              ) : null}
              <Text variant="caption" tone="muted">
                {ent.about}
              </Text>
              <Text variant="caption" tone="muted">
                {`Enterprise · ${places.length} ${places.length === 1 ? "sted" : "steder"}`}
              </Text>
            </View>

            <MomentsRow
              ownerId={enterpriseOwner(ent.id)}
              title="Historier"
              divider={false}
            />

            {places.length > 0 ? (
              <View className="gap-3">
                <Text variant="h1" accessibilityRole="header">
                  Steder
                </Text>
                {places.map((p: MockPlace) => (
                  <ListRow
                    key={p.id}
                    variant="card"
                    icon="location-outline"
                    title={p.name}
                    subtitle={`${PLACE_KIND_LABEL[p.kind]} · ${areaLabel(p.coord)}`}
                    onPress={() => router.push(`/place/${p.id}` as Href)}
                  />
                ))}
              </View>
            ) : null}
          </View>
        ) : null
      }
    </EntityPage>
  );
}
