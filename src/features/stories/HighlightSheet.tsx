import { useState } from "react";
import { View } from "react-native";

import { showToastAfterSheet } from "@/components/Toast";
import {
  Button,
  Icon,
  IconDisc,
  Input,
  Pressable,
  Sheet,
  Text,
} from "@/components/ui";
import { confirmToast } from "@/copy/confirm";
import {
  highlightsOf,
  ME,
  pinToHighlight,
  useStoriesState,
} from "@/lib/stories";

// Fest til høydepunkt (user 2026-12-18: «24 h, highlights keep»): keep one
// of your stories on your profile past its 24 hours, in a highlight you
// already have or a new one you name here.
export function HighlightSheet({
  storyId,
  onClose,
}: {
  storyId: string;
  onClose: () => void;
}) {
  const state = useStoriesState();
  const mine = highlightsOf(state, ME);
  const [title, setTitle] = useState("");
  const name = title.trim();

  return (
    <Sheet
      visible
      onClose={onClose}
      title="Fest til høydepunkt"
      // The explanation in the sheet's description slot (sheets review
      // 2026-12-24).
      description="Et høydepunkt blir liggende på profilen din etter 24 timer."
    >
      {(close) => (
        <View className="gap-4">
          {mine.length > 0 ? (
            <View className="gap-1">
              {mine.map((h) => {
                const has = h.storyIds.includes(storyId);
                return (
                  <Pressable
                    key={h.id}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: has }}
                    accessibilityLabel={has ? `${h.title}, festet` : h.title}
                    disabled={has}
                    onPress={() => {
                      pinToHighlight(storyId, { highlightId: h.id });
                      close();
                      showToastAfterSheet(confirmToast.storyPinned);
                    }}
                    contentClassName="min-h-target flex-row items-center gap-3 rounded-sm py-2"
                  >
                    <IconDisc>
                      <Icon name="bookmark-outline" size="md" />
                    </IconDisc>
                    <Text variant="body" className="flex-1">
                      {h.title}
                    </Text>
                    {has ? (
                      <Icon name="checkmark" size="md" tone="muted" />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          <Input
            label="Nytt høydepunkt"
            placeholder="Gi det et navn"
            value={title}
            onChangeText={setTitle}
            maxLength={24}
            returnKeyType="done"
          />
          <Button
            label="Fest"
            disabled={!name}
            onPress={() => {
              pinToHighlight(storyId, { title: name });
              close();
              showToastAfterSheet(confirmToast.storyPinned);
            }}
          />
        </View>
      )}
    </Sheet>
  );
}
