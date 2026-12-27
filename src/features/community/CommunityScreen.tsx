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

import { InfoRow } from "@/components/experience/ExperiencePage";
import { Gallery } from "@/components/map/Gallery";
import { AccountHeader } from "@/components/profile/AccountHeader";
import { ShareButton } from "@/features/entity/ShareButton";
import { MomentsRow } from "@/components/stories/StoryRows";
import { LoadingImage, Section } from "@/components/ui";
import {
  PLACE_KIND_LABEL,
  areaLabel,
  communityById,
  groupById,
  placeById,
  type MockGroup,
  type MockPlace,
} from "@/fixtures";
import {
  accountLogo,
  coverForPlace,
  libImage,
  libThumb,
} from "@/fixtures/images";
import type { PhotoSource } from "@/fixtures/photoSource";
import { EntityPage } from "@/features/entity/EntityPage";
import { membersLabel } from "@/lib/format";
import { communityOwner } from "@/lib/stories";

const THUMB = { width: "100%", height: "100%" } as const;

/** A row's photo, the 48 pt square the Enterprise page's places show. */
function RowThumb({ source }: { source: PhotoSource }) {
  return (
    <View className="h-11 w-11 overflow-hidden rounded-sm bg-surfaceMuted">
      <LoadingImage
        source={source}
        contentFit="cover"
        accessible={false}
        style={THUMB}
      />
    </View>
  );
}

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
      // An empty bar, as Enterprise's and the photo-led pages: the name is
      // in the account header just below (review 2026-12-19, Detail #16)
      // and «Fellesskap» in its kind line (design audit 2026-12-25).
      title=""
      content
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
          <View className="gap-8">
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
              <Section size="medium" title="Grupper">
                {/* Plain rows with each group's photo, as the place page's
                    «Grupper som møtes her» (design audit 2026-12-25: the
                    bordered card was a second look for the same list). */}
                <View className="gap-1">
                  {groupsOf.map((g: MockGroup) => {
                    const home = g.homePlaceId
                      ? placeById(g.homePlaceId)
                      : undefined;
                    return (
                      <InfoRow
                        key={g.id}
                        leading={<RowThumb source={libThumb(g.cover)} />}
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
              </Section>
            ) : null}

            {places.length > 0 ? (
              <Section size="medium" title="Møtes på">
                <View className="gap-1">
                  {places.map((p: MockPlace) => (
                    <InfoRow
                      key={p.id}
                      leading={<RowThumb source={libThumb(coverForPlace(p))} />}
                      title={p.name}
                      subtitle={`${PLACE_KIND_LABEL[p.kind]} · ${areaLabel(p.coord)}`}
                      onPress={() => router.push(`/place/${p.id}` as Href)}
                    />
                  ))}
                </View>
              </Section>
            ) : null}
          </View>
        ) : null
      }
    </EntityPage>
  );
}
