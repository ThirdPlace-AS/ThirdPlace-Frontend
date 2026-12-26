import { router, type Href } from "expo-router";
import { ScrollView, View } from "react-native";

import {
  Button,
  Icon,
  IconDisc,
  ListRow,
  Screen,
  StickyFooter,
  Text,
} from "@/components/ui";

// "Du er nå Skaper!", per the design (PDF p14, bottom left): the
// success screen after an approved Skaper application. Applications are not
// evaluated (BLOCKED_CONTRACT_GAP; Bli Skaper keeps its button muted until the
// example requirements are met), so this screen is reachable only by deep link
// (thirdplace://creator-welcome) for review. What the role gives access to is
// the design's copy, not a decided entitlement (BLOCKED_CONTRACT_GAP).
// The PDF's emoji row icons are drawn with the icon set instead.
const ROWS: {
  icon: "trending-up-outline" | "people-outline" | "calendar-outline";
  title: string;
  subtitle: string;
  href: Href;
}[] = [
  {
    icon: "trending-up-outline",
    title: "Dashbord",
    subtitle: "Analyse, inntekt og deltakeroversikt",
    href: "/workspace/analytics" as Href,
  },
  {
    icon: "people-outline",
    title: "Markedsplass",
    subtitle: "Finn samarbeid og venue-partnere",
    href: "/marketplace" as Href,
  },
  {
    icon: "calendar-outline",
    title: "Innholdskalender",
    subtitle: "Planlegg og administrer opplevelser",
    href: "/workspace/calendar" as Href,
  },
];

export default function CreatorWelcomeScreen() {
  const leave = () =>
    router.canGoBack() ? router.back() : router.replace("/profile");
  return (
    <Screen>
      <ScrollView contentContainerClassName="grow justify-center gap-6 px-gutter py-12">
        <View className="items-center gap-4">
          {/* The shared success mark (design audit 2026-12-25): the xl
              disc, as a state view heads its page. */}
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel="Godkjent"
          >
            <IconDisc size="xl" tone="success">
              <Icon name="checkmark" size="xl" tone="success" />
            </IconDisc>
          </View>
          <Text variant="h1" className="text-center" accessibilityRole="header">
            Du er nå Skaper!
          </Text>
          {/* No line naming the three tools (layout review 2026-12-24: shown
              once, in the rows below). */}
        </View>

        <View className="gap-3">
          {ROWS.map((r) => (
            <ListRow
              key={r.title}
              variant="card"
              icon={r.icon}
              title={r.title}
              subtitle={r.subtitle}
              onPress={() => router.push(r.href)}
            />
          ))}
        </View>
      </ScrollView>
      {/* Pinned: on a 640 dp phone the CTA used to sit under the fold. */}
      <StickyFooter>
        <Button
          label="Utforsk ditt nye hjem"
          variant="ink"
          onPress={() => router.push("/marketplace" as Href)}
        />
        {/* The quiet second action as a ghost button, as on Legg til's
            done page: a full-width 48 dp target, not a small grey link. */}
        <Button label="Hopp over for nå" variant="ghost" onPress={leave} />
      </StickyFooter>
    </Screen>
  );
}
