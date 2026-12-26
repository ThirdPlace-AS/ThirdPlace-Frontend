// Enterprise page (/enterprise/[id]), 2026-12-19: «Let enterprises post
// stories too», the user's pick «Make an enterprise page first». No PDF page:
// an enterprise (TP-D-004's fourth role) had no page in the app, so its
// stories had nowhere to show. Built from the group page's parts: its
// locations' photos, what it says about itself, its stories («Historier»,
// with a + for whoever runs it) and its locations as rows that open their
// place pages. MOCK data (`enterprises` in src/fixtures); nothing here
// claims a rule about what an enterprise is or may do.
// Its top is the shared account header since 2026-12-19 («Businesses,
// organization and community's should also have their profiles»): the
// logo with its story ring, name, «Enterprise · N steder», about.
import { router, useLocalSearchParams, type Href } from "expo-router";
import { View } from "react-native";

import { Gallery } from "@/components/map/Gallery";
import { AccountHeader } from "@/components/profile/AccountHeader";
import { ShareButton } from "@/features/entity/ShareButton";
import { MomentsRow } from "@/components/stories/StoryRows";
import { ListRow, Text } from "@/components/ui";
import {
  PLACE_KIND_LABEL,
  areaLabel,
  enterpriseById,
  placeById,
  type MockPlace,
} from "@/fixtures";
import { accountLogo, coverForPlace, libImage } from "@/fixtures/images";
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
      // The name is in the account header just below (Detail #16).
      title="Enterprise"
      trailing={
        ent ? (
          <ShareButton
            message={`${ent.name} på ThirdPlace: thirdplace.app/enterprise/${ent.id}`}
          />
        ) : undefined
      }
      missing={ent ? undefined : "Fant ikke selskapet"}
    >
      {() =>
        ent ? (
          <View className="gap-6">
            {places.length > 0 ? (
              <Gallery
                photos={places.map((p) => libImage(coverForPlace(p)))}
                height={200}
                label={ent.name}
              />
            ) : null}
            <AccountHeader
              name={ent.name}
              line={`Enterprise · ${places.length} ${places.length === 1 ? "sted" : "steder"}`}
              about={ent.about}
              logo={accountLogo(ent.id)}
              ownerId={enterpriseOwner(ent.id)}
            />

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
