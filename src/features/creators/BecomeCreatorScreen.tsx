import { router, type Href } from "expo-router";
import { ScrollView, View } from "react-native";
import {
  Button,
  Card,
  Icon,
  IconDisc,
  type IconName,
  LINK_SLOP,
  pageBody,
  Pressable as UIPressable,
  Screen,
  Text,
} from "@/components/ui";
import { RouteHeader } from "@/components/RouteHeader";
import { creatorRequirements } from "./requirements";

// Bli Skaper, per the design (PDF p14): the requirements to unlock the
// Skaper role (and with it Dashbord and Marketplace). Master spec §10: the real
// creator criteria are not defined, so the three requirements are the design's
// illustrative copy and nothing is evaluated (BLOCKED_CONTRACT_GAP). Review
// 2026-11-18 (G-01 = H-11, #25): no progress ("2 av 3", "oppfylt", bars), no
// "X av Y krav oppfylt" and no "Søk om Skaper-rolle" (it could never be
// pressed) until the criteria and the application exist (G-Q1, H-Q5).
// In creatorRequirements()'s order: opplevelser, vurdering, identitet.
const REQ_ICONS: IconName[] = [
  "tp-experience",
  "star-outline",
  "shield-checkmark-outline",
];

export default function BecomeCreatorScreen() {
  const reqs = creatorRequirements();

  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Bli Skaper" />
      <ScrollView contentContainerClassName={pageBody.blocks}>
        <Text variant="label" weight="regular" tone="muted">
          Kravene under viser veien til Skaper-rollen.
        </Text>

        {reqs.map((r, i) => {
          const next = r.next;
          return (
            <Card key={r.label} className="gap-2">
              <View className="flex-row items-center gap-3">
                {/* What each asks for, not an empty circle: an unticked ring
                    read as a checklist with a state, which nothing here has
                    (review 2026-11-18 G-01). */}
                <IconDisc size="sm">
                  <Icon
                    name={REQ_ICONS[i] ?? "ribbon-outline"}
                    size="md"
                    tone="ink"
                  />
                </IconDisc>
                <View className="flex-1">
                  <Text variant="body" weight="semibold">
                    {r.label}
                  </Text>
                </View>
              </View>
              {/* Next step for an open requirement (R30). */}
              {next ? (
                <UIPressable
                  accessibilityRole="link"
                  onPress={() => router.push(next.href)}
                  hitSlop={LINK_SLOP}
                  className="self-start"
                  // A text link dims when pressed (DESIGN_SYSTEM.md §4).
                  feedback="dim"
                >
                  <Text variant="label" tone="ember">
                    {next.label}
                  </Text>
                </UIPressable>
              ) : null}
            </Card>
          );
        })}

        <Button
          label="Se en skaperprofil"
          variant="secondary"
          onPress={() =>
            router.push({ pathname: "/people/[id]", params: { id: "u1" } })
          }
        />
        <Button
          label="Se Markedsplass"
          variant="secondary"
          onPress={() => router.push("/marketplace" as Href)}
        />
      </ScrollView>
    </Screen>
  );
}
