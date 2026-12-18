import { router, type Href } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { Icon, pageBody, Screen, Text, Button, Input } from "@/components/ui";
import { RouteHeader } from "@/components/RouteHeader";
import { showToast } from "@/components/Toast";
import { confirmToast } from "@/copy";

// Importer innhold (PDF p26): paste a link (event page, Instagram post) to
// prefill an experience or place. Importer opens Legg til to finish the
// draft. BLOCKED_CONTRACT_GAP: no content-import contract; nothing is parsed.
export function ImportContentScreen() {
  const [url, setUrl] = useState("");
  const valid = /^https?:\/\/\S+\.\S+/.test(url.trim());
  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Importer innhold" />
      <ScrollView
        contentContainerClassName={pageBody.blocks}
        keyboardShouldPersistTaps="handled"
      >
        <Text variant="caption" tone="muted">
          Lim inn en lenke til et arrangement eller et innlegg, så fyller vi ut
          det vi kan.
        </Text>
        <Input
          label="Lenke"
          placeholder="https://…"
          value={url}
          onChangeText={setUrl}
          type="url"
        />
        {url.length > 0 && !valid ? (
          <Text variant="caption" tone="danger">
            Skriv inn en hel lenke som starter med https://
          </Text>
        ) : null}
        <View className="gap-2 rounded-md bg-surfaceMuted p-3">
          {[
            "Arrangementssider",
            "Instagram-innlegg",
            "Facebook-arrangementer",
          ].map((s) => (
            <View key={s} className="flex-row items-center gap-2">
              <Icon name="link-outline" size="sm" tone="ink" />
              <Text variant="label" weight="regular">
                {s}
              </Text>
            </View>
          ))}
        </View>

        <Button
          label="Importer"
          variant="ink"
          disabled={!valid}
          onPress={() => {
            // Back to the Legg til it was opened from (0582): the form leaves
            // the stack, so back from there does not reopen it (0454), and no
            // second Legg til lands on top of the first.
            router.dismissTo("/add" as Href);
            showToast(confirmToast.imported);
          }}
        />
      </ScrollView>
    </Screen>
  );
}

// Inviter kontakter (PDF p22): permission explainer before reading contacts.
// Continues to Folk with a confirmation. BLOCKED_CONTRACT_GAP: the device
// contacts permission is never requested and no contact is read or uploaded.
export function InviteContactsScreen() {
  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Inviter kontakter" />
      <ScrollView contentContainerClassName={pageBody.blocks}>
        <View className="items-center gap-3">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-surfaceMuted">
            <Icon name="people-outline" size="xl" tone="ink" />
          </View>
          <Text variant="h2" weight="bold" className="text-center">
            Finn venner som allerede er her
          </Text>
          <Text variant="caption" tone="muted" className="px-4 text-center">
            Se hvem av kontaktene dine som bruker ThirdPlace, og inviter resten.
          </Text>
        </View>

        <Button
          label="Gi tilgang til kontakter"
          variant="ink"
          onPress={() => {
            // Back to the Folk it was opened from (0582), past Inviter: the
            // permission step leaves the stack (0454) and Folk is not opened
            // a second time on top of itself.
            router.dismissTo("/people" as Href);
            showToast(confirmToast.contactsSynced);
          }}
        />
      </ScrollView>
    </Screen>
  );
}
