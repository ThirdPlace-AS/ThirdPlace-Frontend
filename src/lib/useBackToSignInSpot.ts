// Back from Logg inn / Opprett konto opened by a guest's SignInPrompt
// (0582). The prompt resets the stack (resetTo) so no Modal covers the auth
// screen, which left nothing to go back to: system back closed the app.
// While the sign-in screen is the only one in the stack and a spot is kept,
// back gives up signing in and lands on that spot (the map under it), still
// as a guest. Opened from the welcome screen, back works as before.
import { type Href, router, useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { BackHandler } from "react-native";

import { resetTo, resetToOverMap } from "@/lib/navigation";
import { hasSignInReturn, takeSignInReturn } from "@/lib/signInReturn";

/** The visible ← on Logg inn and Opprett konto (HIG review NAV-01/02,
 *  0834): iOS has no system back, so a guest sent here by the sign-in prompt
 *  had no way out. Back if there is a page behind, else the kept spot, else
 *  the welcome screen (a cold link). */
export function leaveSignIn() {
  if (router.canGoBack()) router.back();
  else if (hasSignInReturn()) resetToOverMap(takeSignInReturn());
  else resetTo("/welcome" as Href);
}

export function useBackToSignInSpot() {
  useFocusEffect(
    useCallback(() => {
      // Nothing behind the page (Registrer deg replaces Logg inn, or a
      // cold link): system back does what Tilbake does, instead of closing
      // the app (apple-design pass walk 2026-12-20).
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (router.canGoBack()) return false;
        leaveSignIn();
        return true;
      });
      return () => sub.remove();
    }, []),
  );
}
