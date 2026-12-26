import { useState } from "react";
import { View } from "react-native";

import { showToastAfterSheet } from "@/components/Toast";
import { Button, Icon, Input, Pressable, Sheet, Text } from "@/components/ui";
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
    <Sheet visible onClose={onClose} title="Fest til høydepunkt">
      {(close) => (
        <View className="gap-4">
          <Text variant="label" weight="regular" tone="muted">
            Et høydepunkt blir liggende på profilen din etter 24 timer.
          </Text>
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
                    contentClassName="min-h-12 flex-row items-center gap-3 rounded-sm py-2"
                  >
                    <View className="h-10 w-10 items-center justify-center rounded-full bg-surfaceMuted">
                      <Icon name="bookmark-outline" size="md" />
                    </View>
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
