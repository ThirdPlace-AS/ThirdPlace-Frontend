// Every link the system hands the app (a shared experience, a place, an
// invite) passes here before Expo Router routes it. A link goes around
// Welcome, so before the run's first sign-in it browses as a guest: the page
// opens, and joining or saving asks to sign in first, as Luma and Airbnb do
// (flow review F2, 2026-12-23). The path itself is never changed.
import { guestUntilSignIn } from "@/components/map/hooks/useGuestMode";

export function redirectSystemPath({
  path,
}: {
  path: string;
  initial: boolean;
}) {
  try {
    guestUntilSignIn();
  } catch {
    // Never let a link crash the app; the path still opens.
  }
  return path;
}
