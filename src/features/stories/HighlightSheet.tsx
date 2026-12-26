import { useState } from "react";
import { View } from "react-native";

import { showToastAfterSheet } from "@/components/Toast";
import {
  Button,
  Icon,
  IconDisc,
  Input,
  ListRow,
  Sheet,
  SheetActions,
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
            <View>
              {mine.map((h) => {
                const disc = (
                  <IconDisc>
                    <Icon name="bookmark-outline" size="md" />
                  </IconDisc>
                );
                // Already in this highlight: the row stays, with its tick,
                // and does nothing.
                if (h.storyIds.includes(storyId))
                  return (
                    <View
                      key={h.id}
                      accessible
                      accessibilityLabel={`${h.title}, festet`}
                      accessibilityState={{ disabled: true }}
                    >
                      <ListRow
                        variant="sheet"
                        title={h.title}
                        leading={disc}
                        trailing={
                          <Icon name="checkmark" size="md" tone="muted" />
                        }
                      />
                    </View>
                  );
                return (
                  <ListRow
                    key={h.id}
                    variant="sheet"
                    title={h.title}
                    leading={disc}
                    chevron={false}
                    accessibilityLabel={h.title}
                    onPress={() => {
                      pinToHighlight(storyId, { highlightId: h.id });
                      close();
                      showToastAfterSheet(confirmToast.storyPinned);
                    }}
                  />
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
          <SheetActions>
            <Button
              label="Fest"
              disabled={!name}
              onPress={() => {
                pinToHighlight(storyId, { title: name });
                close();
                showToastAfterSheet(confirmToast.storyPinned);
              }}
            />
          </SheetActions>
        </View>
      )}
    </Sheet>
  );
}
