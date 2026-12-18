// Back from Logg inn / Opprett konto opened by a guest's SignInPrompt
// (0582). The prompt resets the stack (resetTo) so no Modal covers the auth
// screen, which left nothing to go back to: system back closed the app.
// While the sign-in screen is the only one in the stack and a spot is kept,
// back gives up signing in and lands on that spot (the map under it), still
// as a guest. Opened from the welcome screen, back works as before.
import { router, useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { BackHandler } from "react-native";

import { resetToOverMap } from "@/lib/navigation";
import { hasSignInReturn, takeSignInReturn } from "@/lib/signInReturn";

export function useBackToSignInSpot() {
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (router.canGoBack() || !hasSignInReturn()) return false;
        resetToOverMap(takeSignInReturn());
        return true;
      });
      return () => sub.remove();
    }, []),
  );
}
