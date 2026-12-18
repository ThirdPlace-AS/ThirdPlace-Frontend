import { router, type Href } from "expo-router";

// Session-boundary navigation (logout, login, finishing onboarding). A plain
// router.replace only swaps the top screen, so hardware back could return to a
// signed-in screen underneath. Pop the root stack first, then replace.
export function resetTo(href: Href) {
  if (router.canDismiss()) router.dismissAll();
  router.replace(href);
}

/** Like resetTo, but a spot that is not the map gets the map under it, so
 *  back from it goes to the map instead of closing the app (0582). Used to
 *  land where a guest asked to sign in, as the invite link does. */
export function resetToOverMap(href: Href) {
  const path = String(href).split("?")[0];
  if (path === "/" || path === "/map") {
    resetTo(href);
    return;
  }
  resetTo("/map");
  router.push(href);
}

/** Back when there is history; a page opened by a cold deep link has none,
 *  so it goes to `fallback` instead of doing nothing. */
export function goBackOr(fallback: Href = "/map") {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

type NavState = { routes?: { name: string; state?: unknown }[] } | undefined;

/** Whether a route name is anywhere in a navigation state (expo-router nests
 *  the app under "__root", so every level is checked). */
export function hasRoute(state: unknown, name: string): boolean {
  const routes = (state as NavState)?.routes ?? [];
  return routes.some((r) => r.name === name || hasRoute(r.state, name));
}
