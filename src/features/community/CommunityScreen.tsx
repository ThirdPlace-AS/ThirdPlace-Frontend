// Community page (/community/[id]), 2026-12-19: «Businesses, organization
// and community's should also have their profiles», the user's pick «A new
// kind of account». No PDF page: a community (Fellesskap) is an account a
// person runs over groups and the places they meet. Laid out as the
// enterprise page: photos, the account's header (logo with its story ring,
// name, «Fellesskap · N medlemmer», what it says about itself), its stories,
// its groups and where they meet, each opening its own page. MOCK data
// (`communities` in src/fixtures); nothing here claims a rule about what a
// community is or may do, and there is no join: no membership contract.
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
  communityById,
  groupById,
  placeById,
  type MockGroup,
  type MockPlace,
} from "@/fixtures";
import { accountLogo, libImage } from "@/fixtures/images";
import { EntityPage } from "@/features/entity/EntityPage";
import { membersLabel } from "@/lib/format";
import { communityOwner } from "@/lib/stories";

export default function CommunityScreen() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const com = communityById(id);
  const groupsOf = (com?.groupIds ?? []).flatMap((g) => {
    const group = groupById(g);
    return group ? [group] : [];
  });
  const places = (com?.placeIds ?? []).flatMap((p) => {
    const place = placeById(p);
    return place ? [place] : [];
  });

  return (
    <EntityPage
      // The name is in the account header just below (review 2026-12-19,
      // Detail #16); the bar says what kind of page it is and offers Del.
      title="Fellesskap"
      trailing={
        com ? (
          <ShareButton
            message={`${com.name} på ThirdPlace: thirdplace.app/community/${com.id}`}
          />
        ) : undefined
      }
      missing={com ? undefined : "Fant ikke fellesskapet"}
    >
      {() =>
        com ? (
          <View className="gap-6">
            <Gallery
              photos={[
                libImage(com.cover),
                ...groupsOf.map((g) => libImage(g.cover)),
              ]}
              height={200}
              label={com.name}
            />
            <AccountHeader
              name={com.name}
              line={`Fellesskap · ${membersLabel(com.memberCount)}`}
              about={com.about}
              logo={accountLogo(com.id)}
              ownerId={communityOwner(com.id)}
            />

            <MomentsRow
              ownerId={communityOwner(com.id)}
              title="Historier"
              divider={false}
            />

            {groupsOf.length > 0 ? (
              <View className="gap-3">
                <Text variant="h1" accessibilityRole="header">
                  Grupper
                </Text>
                {groupsOf.map((g: MockGroup) => {
                  const home = g.homePlaceId
                    ? placeById(g.homePlaceId)
                    : undefined;
                  return (
                    <ListRow
                      key={g.id}
                      variant="card"
                      icon="people-outline"
                      title={g.name}
                      subtitle={
                        home
                          ? `${membersLabel(g.memberCount)} · ${home.name}`
                          : membersLabel(g.memberCount)
                      }
                      onPress={() => router.push(`/group/${g.id}` as Href)}
                    />
                  );
                })}
              </View>
            ) : null}

            {places.length > 0 ? (
              <View className="gap-3">
                <Text variant="h1" accessibilityRole="header">
                  Møtes på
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
