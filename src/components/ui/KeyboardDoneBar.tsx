// KeyboardDoneBar: «Ferdig» over an iPhone number pad (HIG review CREATE-02,
// 0838). iOS number and phone pads have no return key, so a price or a
// number could only be put away by dragging the page. Android's pads carry
// their own done key, so nothing is drawn there.
import {
  InputAccessoryView,
  Keyboard,
  Platform,
  View,
  type KeyboardTypeOptions,
} from "react-native";

import { LINK_TARGET, Pressable } from "./Pressable";
import { Text } from "./Text";

const PADS: readonly KeyboardTypeOptions[] = [
  "number-pad",
  "decimal-pad",
  "numeric",
  "phone-pad",
];

/** Whether a field with this keyboard needs the bar (iPhone pads only). */
export function needsDoneBar(keyboard: KeyboardTypeOptions | undefined) {
  return Platform.OS === "ios" && !!keyboard && PADS.includes(keyboard);
}

/** The bar itself; pass the same id as the field's inputAccessoryViewID. */
export function KeyboardDoneBar({ nativeID }: { nativeID: string }) {
  if (Platform.OS !== "ios") return null;
  return (
    <InputAccessoryView nativeID={nativeID}>
      <View className="flex-row justify-end border-t border-line bg-surfaceMuted px-4">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ferdig"
          onPress={() => Keyboard.dismiss()}
          style={LINK_TARGET}
          contentClassName="px-2"
        >
          {/* Ink, as every edit link (DESIGN_SYSTEM.md: pink is for the
              brand's fills, not a keyboard's done key; fix-all 2026-12-25). */}
          <Text variant="body" weight="semibold" tone="ink">
            Ferdig
          </Text>
        </Pressable>
      </View>
    </InputAccessoryView>
  );
}
