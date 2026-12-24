// Switching between the five tabs (user 2026-11-28, 0586: "switching between
// the main pages must have a smooth transition"). The tab you open fades in
// and settles from a slightly smaller size, Material's "fade through" for
// bottom navigation; the tab bar switches at once as before.
//
// Why on the page and not as the navigator's scene transition: the tab
// navigator's own fade/shift (`transitionSpec`) was tried in five variants on
// the emulator (0586) and every one showed blank white frames. A tab
// attached or drawn late (first visit, Sveip's deck, the map) appeared after
// the native animation had already faded the old page out, and Mapbox's
// Android SurfaceView does not draw under a parent's opacity at all, so the
// map went white for the whole fade. Here the navigator still switches in one
// commit (nothing blank in between), and only the opened page's content
// animates, on the native driver.
//
// The fade starts in the same commit that shows the page, never from a JS
// timer: a page that renders slowly (Sveip's first open) only shortens the
// visible part of the fade, so at worst the switch is as instant as before.
// The opacity curve is gentle at the start for the same reason.
//
// The map tab does not fade (its SurfaceView would go white): it appears at
// once, as before. A tab opened for the first time also shows at once (it
// mounts then); every later visit fades. Under reduced motion nothing
// animates.
import { useIsFocused } from "expo-router";
import { useLayoutEffect, useRef, useState, type ReactElement } from "react";
import { Animated, Easing, View } from "react-native";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { duration, easing } from "@/theme";

/** The scale a tab starts from as it fades in. */
export const TAB_FADE_FROM_SCALE = 0.98;

/** The tab whose page never fades (Mapbox's SurfaceView). */
export const STILL_TAB = "map";

/** How long the opened page takes to fade in (duration.slow, 320 ms). */
export const TAB_FADE_MS = duration.slow;

// Slow start, soft landing: the first frames change little, so a fade that
// starts before the page is on screen loses nothing you would see.
const CURVE = Easing.bezier(...easing.fadeIn);

/** Whether a tab's page fades in when it is opened. */
export function tabFades(tab: string, reduced: boolean): boolean {
  return !reduced && tab !== STILL_TAB;
}

/** Wraps one tab's page (the tab navigator's `screenLayout`). */
export function TabFade({
  tab,
  children,
}: {
  tab: string;
  children: ReactElement;
}) {
  const reduced = useReducedMotion();
  const fades = tabFades(tab, reduced);
  const focused = useIsFocused();
  const [progress] = useState(() => new Animated.Value(1));
  // A tab opened for the first time shows at once: it mounts then, its
  // first render is the slowest (Sveip's deck), and a fade started then
  // finished behind a blank page (emulator, 0586). The first focus counts,
  // not the first render: a tab mounts unfocused and is focused right after.
  const seenFocus = useRef(false);

  useLayoutEffect(() => {
    if (!focused) return;
    if (!seenFocus.current) {
      seenFocus.current = true;
      return;
    }
    if (!fades) return;
    // The page you leave is never touched: it stays as it is until the
    // switch reaches the screen.
    progress.setValue(0);
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: TAB_FADE_MS,
      easing: CURVE,
      useNativeDriver: true,
    });
    anim.start();
    return () => {
      anim.stop();
      progress.setValue(1);
    };
  }, [focused, fades, progress]);

  // The wrapper stays under reduced motion (it only stops animating), so
  // turning that setting on or off never remounts an open tab.
  if (tab === STILL_TAB) return children;
  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: progress,
        transform: [
          {
            scale: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [TAB_FADE_FROM_SCALE, 1],
            }),
          },
        ],
      }}
    >
      <View className="flex-1">{children}</View>
    </Animated.View>
  );
}
