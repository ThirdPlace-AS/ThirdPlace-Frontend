import { setGuestMode } from "@/components/map/hooks/useGuestMode";
import { resetToOverMap } from "@/lib/navigation";
import { takeSignInReturn } from "@/lib/signInReturn";

/**
 * The step that signs the user in (Logg inn, the code, the last onboarding
 * step): leave guest mode and land where the guest was when sign-in was
 * asked for (founder 2026-11-19 Q1), else the map. A session boundary, so
 * back can't return to the sign-in screens (resetTo); a spot off the map
 * has the map under it, so back from it goes there (0582).
 */
export function startSession() {
  setGuestMode(false);
  resetToOverMap(takeSignInReturn());
}
