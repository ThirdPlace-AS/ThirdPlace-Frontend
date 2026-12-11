// «Du er inne» (v69): a page after the accepted code, before the map. The
// café's door open and lit (the `welcome` drawing; Under 18 has it shut), the
// receipt of what was set up (receipt.ts), and one button to the map on the
// first place kept. No back arrow: the account is made, and system back goes
// on to the map like the button. A success haptic marks the account made
// (O1: a real local completion).
import { type Href } from "expo-router";
import { useEffect, useMemo, useState } from "react";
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
import {
  clearReceipt,
  getReceipt,
  settleOnboarding,
  type ReceiptRow,
} from "./receipt";

// The prototype's .rcard .rr: a 92 pt label column in muted text, the value
// beside it (bold text or chips, «+N» past the row's max), a note under it
// (audit F16–F17).
const LABEL_W = 92;

function Row({ row, first }: { row: ReceiptRow; first: boolean }) {
  const max = row.max ?? row.tags.length;
  const shown = row.tags.slice(0, max);
  const more = row.tags.length - shown.length;
  return (
    <View
      className={`flex-row gap-3 px-4 py-3 ${first ? "" : "border-t border-line"}`}
    >
      <Text variant="label" tone="muted" style={{ width: LABEL_W }}>
        {row.label}
      </Text>
      <View className="flex-1">
        {row.text ? (
          <Text variant="label" weight="semibold">
            {row.tags.join(", ")}
          </Text>
        ) : (
          <View className="flex-row flex-wrap gap-2">
            {[...shown, ...(more > 0 ? [`+${more}`] : [])].map((t) => (
              <View
                key={t}
                className="rounded-full bg-surfaceMuted px-3"
                style={{ paddingVertical: 2 }}
              >
                <Text variant="label" weight="semibold">
                  {t}
                </Text>
              </View>
            ))}
          </View>
        )}
        {row.note ? (
          <Text variant="caption" tone="muted" style={{ marginTop: 2 }}>
            {row.note}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

// The door scene takes the room the rows leave, 148–320 pt (prototype
// .doneart), so the footer never cuts a row at rest (audit F18).
const ART_MIN = 148;
const ART_MAX = 320;
// The scroll area's padding (pt-1, pb-6) around the art and the rest.
const PAD_Y = 4 + 24;

// Text grows to at most twice its size here (Større tekst × the phone).
const TEXT_CAP = 2;

export default function DoneScreen() {
  const receipt = useMemo(() => getReceipt(), []);
  useEffect(() => {
    settleOnboarding();
  }, []);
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
          ? // The first place opens at the peek, as the prototype's first
            // map: a third of the screen, the tab bar in view (F19).
            (`/map?focus=${receipt.focus}&peek=1` as Href)
          : "/map";
    resetToOverMap(href);
  };
  useStepBack(true, toMap);
  const name = receipt?.firstName ?? "";
  const [viewH, setViewH] = useState(0);
  const [restH, setRestH] = useState(0);
  const artH =
    viewH && restH
      ? Math.max(ART_MIN, Math.min(ART_MAX, viewH - restH - PAD_Y))
      : ART_MAX;
  return (
    <TextScaleCap.Provider value={TEXT_CAP}>
      <Screen edges={["top", "bottom"]}>
        <ScrollView
          className="flex-1"
          contentContainerClassName="px-4 pb-6 pt-1"
          onLayout={(e) => setViewH(e.nativeEvent.layout.height)}
        >
          <View
            importantForAccessibility="no-hide-descendants"
            className="items-center"
          >
            <SceneView
              name="welcome"
              style={{ height: artH, maxWidth: "100%" }}
            />
          </View>
          <View onLayout={(e) => setRestH(e.nativeEvent.layout.height)}>
            {/* Centred, as the prototype's #doneTitle / #doneSub (F16). */}
            <View className="gap-1 pt-1">
              <Text
                variant="display"
                accessibilityRole="header"
                className="text-center"
              >
                {name ? `Du er inne, ${name}` : "Du er inne"}
              </Text>
              <Text variant="body" tone="muted" className="text-center">
                Dette har du satt opp.
              </Text>
            </View>
            {receipt?.rows.length ? (
              <View className="mt-6 overflow-hidden rounded-md border border-line bg-surface">
                {receipt.rows.map((r, i) => (
                  <Row key={r.label} row={r} first={i === 0} />
                ))}
              </View>
            ) : null}
          </View>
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
