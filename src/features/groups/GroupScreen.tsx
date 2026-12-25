// Group page (/group/[id]), Phase 12 H4c: a group opened from an experience,
// a deep link or (H5b) the new-group flow is a page with a real back.
// The header's ••• holds Del and Rapporter gruppen, like a person's page
// (HIG review PAGES-14): Del is the phone's share sheet with the group's
// link, as on a place or an experience; reporting is personal, so a guest
// gets the sign-in sheet in its place.
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Share, View } from "react-native";

import { ReportSheet } from "@/components/actions/ActionSheets";
import {
  GroupContent,
  GroupJoinBar,
} from "@/components/map/content/GroupContent";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { SignInPrompt } from "@/components/SignInPrompt";
import { IconButton, ListRow, Sheet } from "@/components/ui";
import { groupById } from "@/fixtures";
import { EntityPage } from "@/features/entity/EntityPage";
import { presentation } from "@/theme";

// Sheets close in 200 ms; the next one opens after that (one Modal at a time).
const SHEET_SWAP_MS = presentation.afterExit;

export default function GroupScreen() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const group = groupById(id);
  const { isGuest } = useGuestMode();
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState(false);
  const [signIn, setSignIn] = useState(false);

  const afterMenu = (next: () => void) => {
    setMenu(false);
    setTimeout(next, SHEET_SWAP_MS);
  };

  return (
    <EntityPage
      title={group?.name ?? "Gruppe"}
      missing={group ? undefined : "Fant ikke gruppen"}
      trailing={
        <IconButton
          icon="ellipsis-horizontal"
          label="Mer"
          onPress={() => setMenu(true)}
        />
      }
      // Bli medlem stays in reach as the page scrolls, as an experience's
      // join card does (controls review 2026-12-24, item 52).
      footer={group ? <GroupJoinBar id={id} /> : undefined}
    >
      {() => (
        <>
          <GroupContent id={id} actionInCard />
          {group ? (
            <Sheet
              visible={menu}
              onClose={() => setMenu(false)}
              title={group.name}
            >
              {/* Rows with no gap, bare icons; Rapporter takes nothing away,
                  so it is ink as in every ••• menu (design audit
                  2026-12-25: only Fjern følger, Blokker and the like are
                  red). */}
              <View>
                <ListRow
                  variant="sheet"
                  icon="share-outline"
                  title="Del"
                  chevron={false}
                  onPress={() =>
                    afterMenu(() => {
                      void Share.share({
                        message: `${group.name} på ThirdPlace: thirdplace.app/group/${group.id}`,
                      }).catch(() => {});
                    })
                  }
                />
                <ListRow
                  variant="sheet"
                  icon="flag-outline"
                  title="Rapporter gruppen"
                  chevron={false}
                  onPress={() =>
                    afterMenu(() =>
                      isGuest ? setSignIn(true) : setReport(true),
                    )
                  }
                />
              </View>
            </Sheet>
          ) : null}
          {report && group ? (
            // Names what is reported, as in a chat or on a person.
            <ReportSheet target={group.name} onClose={() => setReport(false)} />
          ) : null}
          <SignInPrompt
            visible={signIn}
            onClose={() => setSignIn(false)}
            action="rapportere"
          />
        </>
      )}
    </EntityPage>
  );
}
