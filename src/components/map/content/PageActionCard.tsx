// The page sheet's floating action card: an experience's join card (PDF p6,
// the reference video). A place's chat card went (founder 2026-12-25: the
// chat shows once, in the page's Samtalen section). It shows only when the page is
// full screen (user 2026-11-09: "should only show when the screen is full"):
// it fades in once the sheet is at the top snap and fades out as soon as it
// leaves it (0461: a card tied to the drag covered the rows while the page
// rose), and takes touches and screen-reader focus only there. The card
// tracks the snap itself: gorhom renders footerComponent as a
// component type, so a new render callback would remount it (and close a
// pay or sign-in sheet opened from it).
import { useCallback, useEffect, useRef, useState } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import {
  duration,
  easing,
  useElevation,
  gutterPx,
  useRaisedEdge,
} from "@/theme";

import { useMapAcceptInvite } from "@/lib/inviteParam";

import { atPageTop } from "../pageTarget";

import { ExperienceJoinBar } from "./ExperienceJoinBar";

/** dp the card rises while it fades in (none with reduced motion). */
const RISE = 12;
const ENTER = Easing.bezier(...easing.enter);
const EXIT = Easing.bezier(...easing.exit);

export function PageActionCard({
  id,
  animatedIndex,
  bottomPad,
  compact,
  onManage,
}: {
  /** The experience the page shows. */
  id: string;
  /** The sheet's gorhom animatedIndex. */
  animatedIndex: SharedValue<number>;
  /** Room for the gesture bar under the card. */
  bottomPad: number;
  /** Short phones: a tighter card. */
  compact: boolean;
  /** Opens the host view (the viewer hosts this experience, 0464). */
  onManage?: () => void;
}) {
  // A Godta link opened on the map (/map?focus=…&join=1): the card answers it.
  const acceptInvite = useMapAcceptInvite(id);
  const elev = useElevation();
  const reduce = useReducedMotion();
  const edge = useRaisedEdge();
  // Starts where the sheet is: hidden at the peek or mid snap, shown when it
  // mounts on a page already at the top (a pick on Søk opens straight there).
  // Walk 4 (2026-12-25): started hidden, the reaction's first run showed it
  // through the UI thread before its view was mounted, and the card stayed
  // invisible for 4–6 s; the first render now draws it shown.
  const [mountedAtTop] = useState(() => atPageTop(animatedIndex.value));
  const [atTop, setAtTop] = useState(mountedAtTop);
  // Its touch and TalkBack state follow once the sheet has stopped (0572):
  // set as a slow drag left the top, the render dropped frames. The fade
  // below still runs at once on the UI thread.
  const atTopNow = useRef(mountedAtTop);
  const poll = useRef<ReturnType<typeof setInterval> | null>(null);
  const report = useCallback(
    (now: boolean) => {
      atTopNow.current = now;
      if (poll.current) return;
      let last = animatedIndex.value;
      poll.current = setInterval(() => {
        const v = animatedIndex.value;
        if (Math.abs(v - last) < 0.002) {
          if (poll.current) clearInterval(poll.current);
          poll.current = null;
          setAtTop(atTopNow.current);
        }
        last = v;
      }, 120);
    },
    [animatedIndex],
  );
  useEffect(
    () => () => {
      if (poll.current) clearInterval(poll.current);
    },
    [],
  );
  // 0 hidden · 1 shown; timed, not tied to the drag.
  const shown = useSharedValue(mountedAtTop ? 1 : 0);
  useAnimatedReaction(
    () => atPageTop(animatedIndex.value),
    (now, prev) => {
      if (now === prev) return;
      const to = now ? 1 : 0;
      // The first run (a remount) and reduced motion jump straight there.
      if (prev === null || reduce) shown.value = to;
      else
        shown.value = now
          ? withTiming(1, { duration: duration.base, easing: ENTER })
          : withTiming(0, { duration: duration.fast, easing: EXIT });
      runOnJS(report)(now);
    },
    [reduce, report],
  );
  const rise = reduce ? 0 : RISE;
  const reveal = useAnimatedStyle(() => {
    const t = shown.value;
    return { opacity: t, transform: [{ translateY: (1 - t) * rise }] };
  }, [rise]);

  return (
    <Animated.View
      testID="page-action-card"
      renderToHardwareTextureAndroid
      pointerEvents={atTop ? "box-none" : "none"}
      accessibilityElementsHidden={!atTop}
      importantForAccessibility={atTop ? "auto" : "no-hide-descendants"}
      style={[
        { paddingHorizontal: gutterPx, paddingBottom: bottomPad },
        reveal,
      ]}
    >
      <View
        className={`rounded-md ${edge} bg-surface px-4 ${
          compact ? "py-2" : "py-3"
        }`}
        style={elev.e2}
      >
        <ExperienceJoinBar
          id={id}
          onManage={onManage}
          acceptInvite={acceptInvite}
        />
      </View>
    </Animated.View>
  );
}
