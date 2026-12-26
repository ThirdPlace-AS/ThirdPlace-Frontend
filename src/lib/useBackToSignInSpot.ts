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
import { getSignupProgress } from "@/lib/signupProgress";

/** The visible ← on Logg inn and Opprett konto (HIG review NAV-01/02,
 *  0834): iOS has no system back, so a guest sent here by the sign-in prompt
 *  had no way out. Back if there is a page behind, else the kept spot, else
 *  the welcome screen (a cold link). */
export function leaveSignIn() {
  if (router.canGoBack()) router.back();
  else if (hasSignInReturn()) resetToOverMap(takeSignInReturn());
  else resetTo("/welcome" as Href);
}

/** In the middle of sign-up (the questions answered, no account yet),
 *  Logg inn was opened from Lag kontoen din, which it replaced: back returns
 *  to that page rather than to the last question (phone walk 2026-12-20). */
function midSignup() {
  const p = getSignupProgress();
  return p.onboarded && !p.accountCreated;
}

/** Tilbake on Logg inn: Lag kontoen din again during sign-up, else as
 *  leaveSignIn. */
export function leaveLogin() {
  if (midSignup()) router.replace("/register" as Href);
  else leaveSignIn();
}

export function useBackToSignInSpot(opts?: { toAccountMidSignup?: boolean }) {
  const toAccount = opts?.toAccountMidSignup ?? false;
  useFocusEffect(
    useCallback(() => {
      // Nothing behind the page (Registrer deg replaces Logg inn, or a
      // cold link): system back does what Tilbake does, instead of closing
      // the app (apple-design pass walk 2026-12-20).
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (toAccount && midSignup()) {
          router.replace("/register" as Href);
          return true;
        }
        if (router.canGoBack()) return false;
        leaveSignIn();
        return true;
      });
      return () => sub.remove();
    }, [toAccount]),
  );
}
