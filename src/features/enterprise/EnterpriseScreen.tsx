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
import { Fragment } from "react";
import { View } from "react-native";

import { Gallery } from "@/components/map/Gallery";
import { AccountHeader } from "@/components/profile/AccountHeader";
import { ShareButton } from "@/features/entity/ShareButton";
import { MomentsRow } from "@/components/stories/StoryRows";
import { Card, Divider, ListRow, LoadingImage, Text } from "@/components/ui";
import {
  PLACE_KIND_LABEL,
  areaLabel,
  enterpriseById,
  placeById,
  type MockPlace,
} from "@/fixtures";
import {
  accountLogo,
  coverForPlace,
  libImage,
  libThumb,
} from "@/fixtures/images";
import { EntityPage } from "@/features/entity/EntityPage";
import { useCanPostAs } from "@/lib/storyAccounts";
import { enterpriseOwner } from "@/lib/stories";

const THUMB = { width: "100%", height: "100%" } as const;

export default function EnterpriseScreen() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const ent = enterpriseById(id);
  // Business review 2026-12-25 (B-43): «Historier» held only the logo again,
  // which the header's ring already plays; it stays for whoever runs the
  // enterprise, as the + that starts a new story.
  const canPost = useCanPostAs(ent ? enterpriseOwner(ent.id) : undefined);
  const places = (ent?.placeIds ?? []).flatMap((p) => {
    const place = placeById(p);
    return place ? [place] : [];
  });

  return (
    <EntityPage
      // An empty bar, as on the photo-led pages: the name is in the
      // account header just below (Detail #16), and the role word «Enterprise»
      // in its line (business review 2026-12-25, B-44).
      title=""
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

            {canPost ? (
              <MomentsRow
                ownerId={enterpriseOwner(ent.id)}
                title="Historier"
                divider={false}
              />
            ) : null}

            {places.length > 0 ? (
              <View className="gap-3">
                <Text variant="h1" accessibilityRole="header">
                  Steder
                </Text>
                {/* One grouped list, each place with its photo (B-45). */}
                <Card padding="none" className="overflow-hidden">
                  {places.map((p: MockPlace, i) => (
                    <Fragment key={p.id}>
                      {i > 0 ? <Divider inset={16} /> : null}
                      <ListRow
                        leading={
                          <View className="h-12 w-12 overflow-hidden rounded-sm bg-surfaceMuted">
                            <LoadingImage
                              source={libThumb(coverForPlace(p))}
                              contentFit="cover"
                              accessible={false}
                              style={THUMB}
                            />
                          </View>
                        }
                        title={p.name}
                        subtitle={`${PLACE_KIND_LABEL[p.kind]} · ${areaLabel(p.coord)}`}
                        onPress={() => router.push(`/place/${p.id}` as Href)}
                      />
                    </Fragment>
                  ))}
                </Card>
              </View>
            ) : null}
          </View>
        ) : null
      }
    </EntityPage>
  );
}
