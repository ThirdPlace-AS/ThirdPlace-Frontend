// Top bar of an entity page (experience, place), as in the reference video:
// back, a small centred caption, share and save. Saving is an account action:
// guests get the sign-in prompt. Back falls back to the map on a cold deep
// link (goBackOr).
import { router, type Href } from "expo-router";
import { useState } from "react";
import { Share, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PAGE_BAR_ROW } from "@/components/experience/ExperiencePage";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { useMapSaved } from "@/components/map/hooks/useMapSaved";
import { SignInPrompt } from "@/components/SignInPrompt";
import { showToast } from "@/components/Toast";
import { confirmToast } from "@/copy/confirm";
import { BACK_ICON, HeartToggle, IconButton, Text } from "@/components/ui";
import { placeIdOfKey, useOwnBusiness } from "@/components/place/PlacePage";
import { goBackOr } from "@/lib/navigation";

// One md IconButton (40): the right side has one more button than the left.
const CAPTION_BALANCE = 40;

export function PageTopBar({
  caption,
  shareMessage,
  savedKey,
  onBack,
}: {
  /** Back closes the page where it is open in place (Sveip's details); the
   *  routes go back in the history. */
  onBack?: () => void;
  caption: string;
  shareMessage: string;
  /** markerId of the entity for the shared Saved store. */
  savedKey: string;
}) {
  const insets = useSafeAreaInsets();
  const { isGuest } = useGuestMode();
  const { isSaved, toggle } = useMapSaved();
  const [signIn, setSignIn] = useState(false);
  const saved = isSaved(savedKey);
  // No bookmark of your own place (business review 2026-12-25, B-46).
  const own = useOwnBusiness(placeIdOfKey(savedKey)) != null;
  return (
    <View
      className="flex-row items-center gap-1 border-b border-line bg-background px-2"
      style={{ paddingTop: insets.top, height: insets.top + PAGE_BAR_ROW }}
    >
      <IconButton
        icon={BACK_ICON}
        label="Tilbake"
        onPress={onBack ?? (() => goBackOr("/map"))}
      />
      {/* Balances Del + Lagre on the right so the caption sits on the
          screen's centre line, not left of it. */}
      {own ? null : <View style={{ width: CAPTION_BALANCE }} />}
      <Text
        variant="caption"
        weight="semibold"
        tone="muted"
        className="flex-1 text-center"
        // Two lines before an ellipsis: «Kafé · Grünerløkka» lost its end
        // between the arrow and Del + Lagre (HIG review PHONE-15).
        numberOfLines={2}
      >
        {caption}
      </Text>
      <IconButton
        icon="share-outline"
        label="Del"
        onPress={() =>
          void Share.share({ message: shareMessage }).catch(() => {})
        }
      />
      {/* Save is the bookmark everywhere (controls review 2026-12-24, item 43;
          the heart is Sveip's like), and says so when it saves (item 47). */}
      {own ? null : (
        <HeartToggle
          kind="bookmark"
          selected={saved}
          variant="ghost"
          onToggle={() => {
            if (isGuest) return setSignIn(true);
            toggle(savedKey);
            showToast(
              saved
                ? { title: "Fjernet fra Lagret", icon: "bookmark-outline" }
                : {
                    ...confirmToast.saved,
                    action: {
                      label: "Vis lagrede",
                      onPress: () => router.push("/saved" as Href),
                    },
                  },
            );
          }}
        />
      )}
      <SignInPrompt
        visible={signIn}
        onClose={() => setSignIn(false)}
        action="lagre"
      />
    </View>
  );
}
