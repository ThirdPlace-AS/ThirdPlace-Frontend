import { router } from "expo-router";
import { ScrollView, Share, View } from "react-native";

import { Button, Card, pageBody, Screen, Section, Text } from "@/components/ui";
import { RouteHeader } from "@/components/RouteHeader";
import { copyLink } from "@/lib/clipboard";
import {
  INVITE_CODE,
  INVITE_LINK,
  INVITE_MESSAGE,
} from "@/features/people/inviteLink";

// Inviter venner, per the design (PDF p22): a personal code and copy/share.
// p22's reward ladder and its activity count are hidden: the spec keeps
// referral rewards off until a policy enables them (founder 2026-11-07,
// Phase 15). Nothing is tracked (BLOCKED_CONTRACT_GAP), so no «Aktivitet»
// section with fixed zeros (layout review 2026-12-24).
export default function InviteScreen() {
  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Inviter venner" />
      <ScrollView contentContainerClassName={pageBody.sections}>
        <Text variant="caption" tone="muted">
          Del ThirdPlace med vennene dine.
        </Text>
        <Section title="Din kode">
          <Card className="items-center py-4" padding="none">
            <Text variant="h1" className="tracking-widest">
              {INVITE_CODE}
            </Text>
          </Card>
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button
                label="Kopier lenke"
                variant="secondary"
                onPress={() => void copyLink(INVITE_LINK)}
              />
            </View>
            <View className="flex-1">
              <Button
                label="Del via …"
                variant="ember"
                onPress={() => void Share.share({ message: INVITE_MESSAGE })}
              />
            </View>
          </View>

          <Button
            label="Inviter kontakter"
            variant="secondary"
            onPress={() => router.push("/invite-contacts")}
          />
        </Section>
      </ScrollView>
    </Screen>
  );
}
