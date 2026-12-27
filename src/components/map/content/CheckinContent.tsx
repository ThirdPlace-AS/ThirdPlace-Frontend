import { useState } from "react";
import { View } from "react-native";
import { Button, Card, Icon, Text } from "@/components/ui";
import { experienceById } from "@/fixtures";
import { useDevSimulation } from "@/lib/devSimulation";

export function CheckinContent({ id }: { id: string }) {
  const exp = experienceById(id);
  // In range unless the dev switch says otherwise (app/_sandbox/simulate).
  // BLOCKED_CONTRACT_GAP: no GPS arrival check is wired, so the copy names
  // no distance (0463: "rundt 40 m" and "~1,2 km" were made up).
  const near = !useDevSimulation().checkinFar;
  const [checkedIn, setCheckedIn] = useState(false);

  if (!exp) {
    return (
      <Text variant="label" weight="regular" tone="muted">
        Fant ikke arrangementet.
      </Text>
    );
  }

  return (
    <View className="gap-6">
      <View className="gap-1">
        <Text variant="title" accessibilityRole="header">
          {exp.title}
        </Text>
        <Text variant="label" weight="regular" tone="muted">
          {exp.when}
        </Text>
      </View>

      {/* The status as one card (the shared shell, not a hand-built one);
          its headline carries the state, the line under it the next step. */}
      <Card className="items-center gap-3 p-6">
        <View
          className={`h-18 w-18 items-center justify-center rounded-full ${
            checkedIn ? "bg-success" : near ? "bg-ember" : "bg-surfaceMuted"
          }`}
        >
          <Icon
            name={checkedIn ? "checkmark" : "tp-arrival"}
            size="2xl"
            tone={checkedIn || near ? "onEmber" : "muted"}
          />
        </View>
        <Text variant="title" className="text-center">
          {checkedIn
            ? "Du er sjekket inn"
            : near
              ? "Du er fremme!"
              : "For langt unna"}
        </Text>
        <Text
          variant="label"
          weight="regular"
          tone="muted"
          className="text-center"
        >
          {checkedIn
            ? "God tur!"
            : near
              ? "Du kan sjekke inn nå."
              : "Kom nærmere stedet for å sjekke inn."}
        </Text>
      </Card>

      <Button
        label={checkedIn ? "Angre innsjekk" : "Sjekk inn"}
        variant={checkedIn ? "secondary" : "ember"}
        disabled={!near && !checkedIn}
        onPress={() => {
          setCheckedIn((c) => !c);
        }}
      />
    </View>
  );
}
