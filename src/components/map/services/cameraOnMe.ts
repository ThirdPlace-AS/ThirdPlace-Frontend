// Whether the map's camera rests on the person (controls review 2026-12-24,
// item 35): Posisjon's icon is filled only then, as in Google and Apple Maps,
// and goes back to the outline once the map is moved away. Pure; the screen
// asks each time the camera comes to rest (MapboxMap onCameraIdle).
import { distanceMeters } from "@/lib/distance";

/** How far the camera's centre may sit from the fix and still count as on
 *  the person: GPS wanders a few metres, and the fly lands on the fix it
 *  had when Posisjon was pressed. */
export const ON_ME_M = 40;

export function isCameraOnMe(
  center: [number, number],
  fixes: readonly ([number, number] | null)[],
  tolerance = ON_ME_M,
): boolean {
  return fixes.some(
    (f) => f !== null && distanceMeters(center, f) <= tolerance,
  );
}
