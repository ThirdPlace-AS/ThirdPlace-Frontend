// Arkiverte chatter (PDF p10), a page since Phase 12 H4c: a list you
// browse. Archived chats open read-only.
import { router } from "expo-router";
import { View } from "react-native";

import { EmptyState, Page, Text } from "@/components/ui";
import { chats } from "@/fixtures";
import { isMember, useJoinedChats } from "@/lib/joinedChats";

import { ChatRow } from "./ChatRow";

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function ArchivedChatsScreen() {
  const joined = useJoinedChats();
  // Only chats you were in: a new account has none of the demo's (0643).
  const archived = chats.filter(
    (c) => c.status === "archived" && isMember(c, joined),
  );
  return (
    <Page title="Arkiverte chatter">
      {archived.length ? (
        <>
          {/* The read-only note only over the chats it is about; an empty
              page shows its empty state alone, centred (component pass
              2026-12-25). */}
          <Text variant="label" weight="regular" tone="muted">
            Bare lesing. Du kan ikke sende nye meldinger.
          </Text>
          <View className="gap-3">
            {archived.map((c) => (
              <ChatRow
                key={c.id}
                chat={{
                  ...c,
                  // When it ended, where known; «Arkivert» on every row of
                  // the archive repeated the page's title.
                  // The note starts lower-case in the fixtures («avsluttet
                  // 12. juli»); a preview line starts with a capital.
                  last: c.archivedNote
                    ? `${capitalise(c.archivedNote)} · ${c.last}`
                    : c.last,
                }}
                onPress={() =>
                  router.push({ pathname: "/chat/[id]", params: { id: c.id } })
                }
              />
            ))}
          </View>
        </>
      ) : (
        <EmptyState icon="archive-outline" title="Ingen arkiverte chatter" />
      )}
    </Page>
  );
}
