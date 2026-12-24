import { View } from "react-native";

import { Icon, Text, Button, Sheet, SheetActions } from "@/components/ui";
import { resetTo } from "@/lib/navigation";
import { rememberSignInReturn } from "@/lib/signInReturn";

// Respectful sign-in prompt shown when a guest tries an account-only action
// (save / join / follow / chat / create). It is a modal over the current screen,
// so the discovery context (area, mode, filters, selection) is preserved. Login
// itself is a DEMO — no real auth exists yet (CONTRACT-BLOCKED).
export function SignInPrompt({
  visible,
  onClose,
  action = "fortsette",
  returnTo,
}: {
  visible: boolean;
  onClose: () => void;
  // What the user was trying to do, e.g. "lagre" / "bli med".
  action?: string;
  /** Where sign-in lands; by default the screen in front (and the map's
   *  open detail), src/lib/signInReturn.ts. */
  returnTo?: string;
}) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Logg inn">
      <View className="flex-row items-center gap-2">
        <Icon name="lock-closed-outline" size="md" tone="muted" />
        <Text variant="body" tone="muted" className="flex-1">
          Du må ha en konto for å {action}. Utforsking er åpent for alle.
        </Text>
      </View>

      {/* Route to the (demo) auth screens — login clears guest mode; the
          register flow continues into onboarding. Either lands back on this
          spot when it ends (founder 2026-11-19 Q1, startSession). resetTo (not push): the
          prompt is often open on top of another Modal (map detail sheet,
          swipe detail), which would otherwise cover the pushed auth screen. */}
      <SheetActions>
        <Button
          label="Logg inn"
          variant="ink"
          onPress={() => {
            rememberSignInReturn(returnTo);
            onClose();
            resetTo("/login");
          }}
        />
        <Button
          label="Opprett konto"
          variant="secondary"
          onPress={() => {
            rememberSignInReturn(returnTo);
            onClose();
            resetTo("/register");
          }}
        />
      </SheetActions>
    </Sheet>
  );
}
