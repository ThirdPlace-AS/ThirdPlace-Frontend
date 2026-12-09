// «Du er inne» (v69): a page after the accepted code, before the map. The
// café's door open and lit (the `welcome` drawing; Under 18 has it shut), the
// receipt of what was set up (receipt.ts), and one button to the map on the
// first place kept. No back arrow: the account is made, and system back goes
// on to the map like the button. A success haptic marks the account made
// (O1: a real local completion).
import { type Href } from "expo-router";
import { useEffect, useMemo } from "react";
import { ScrollView, View } from "react-native";

import {
  Button,
  Screen,
  StickyFooter,
  Text,
  TextScaleCap,
} from "@/components/ui";
import { haptics } from "@/lib/haptics";
import { resetToOverMap } from "@/lib/navigation";
import { takeSignInReturn } from "@/lib/signInReturn";
import { useStepBack } from "@/lib/useStepBack";

import { SceneView } from "./art/SceneView";
import { clearReceipt, getReceipt, type ReceiptRow } from "./receipt";

const MAX_TAGS = 3;

function Row({ row }: { row: ReceiptRow }) {
  const shown = row.tags.slice(0, MAX_TAGS);
  const more = row.tags.length - shown.length;
  return (
    <View className="gap-2 border-b border-line py-3">
      <Text variant="label" weight="semibold">
        {row.label}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {[...shown, ...(more > 0 ? [`+${more}`] : [])].map((t) => (
          <View key={t} className="rounded-full bg-surfaceMuted px-3 py-1">
            <Text variant="label">{t}</Text>
          </View>
        ))}
      </View>
      {row.note ? (
        <Text variant="caption" tone="muted">
          {row.note}
        </Text>
      ) : null}
    </View>
  );
}

// Text grows to at most twice its size here (Større tekst × the phone).
const TEXT_CAP = 2;

export default function DoneScreen() {
  const receipt = useMemo(() => getReceipt(), []);
  useEffect(() => {
    haptics.success();
  }, []);
  const toMap = () => {
    clearReceipt();
    const back = takeSignInReturn();
    const href: Href =
      back !== "/map"
        ? back
        : receipt?.focus
          ? (`/map?focus=${receipt.focus}` as Href)
          : "/map";
    resetToOverMap(href);
  };
  useStepBack(true, toMap);
  const name = receipt?.firstName ?? "";
  return (
    <TextScaleCap.Provider value={TEXT_CAP}>
      <Screen edges={["top", "bottom"]}>
        <ScrollView
          className="flex-1"
          contentContainerClassName="gap-4 px-6 py-6"
        >
          <View importantForAccessibility="no-hide-descendants">
            <SceneView name="welcome" style={{ width: "100%" }} />
          </View>
          <View className="gap-2">
            <Text variant="display" accessibilityRole="header">
              {name ? `Du er inne, ${name}` : "Du er inne"}
            </Text>
            <Text variant="body" tone="muted">
              Dette har du satt opp.
            </Text>
          </View>
          {receipt?.rows.length ? (
            <View className="rounded-md border border-line bg-surface px-4">
              {receipt.rows.map((r) => (
                <Row key={r.label} row={r} />
              ))}
            </View>
          ) : null}
        </ScrollView>
        <StickyFooter safeBottom>
          <Button
            label={receipt?.hasArea ? "Utforsk byen din" : "Utforsk kartet"}
            onPress={toMap}
          />
        </StickyFooter>
      </Screen>
    </TextScaleCap.Provider>
  );
}
