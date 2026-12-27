import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo } from "react";
import { View } from "react-native";
import type { EntryExitAnimationFunction } from "react-native-reanimated";
import { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { Toaster, toast } from "sonner-native";

import { LINK_TARGET, Icon, Pressable, Text } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useScreenReader } from "@/hooks/useScreenReader";
import { duration, useElevation, gutterPx, presentation } from "@/theme";

const CARD_INSET = { marginHorizontal: gutterPx };
// sonner's positioner has no height of its own (the toast inside is
// absolute), and Android then leaves the toast out of the accessibility tree:
// TalkBack could not reach it. A min height above the card's keeps it in; the
// positioner passes touches through (box-none).
const POSITIONER = { minHeight: 120 };

// Flytende varsler (PDF p27): a floating banner at the top of the screen —
// icon, bold title, one-line body. `showToast(...)` from any screen; the queue,
// timers and swipe-to-dismiss are sonner-native's (DESIGN_SYSTEM.md §4, P4),
// the card is ours. <ToastHost /> is mounted once in the root layout. Toasts
// are local UI feedback only — they never claim a backend success.
//
// Limitation: the host renders in the root layer, so RN Modal-based Sheets
// draw over it on Android (sonner's full-window overlay is iOS only) — close
// the sheet first, then call showToastAfterSheet().
export type ToastInput = {
  title: string;
  body?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  /** What kind of news (state audit 2026-12-26: every toast looked the
   *  same): «success» a green disc with a tick, «error» a red one with an
   *  alert, «info» (default) the neutral bell. `icon` still wins. */
  tone?: "info" | "success" | "error";
  /** One action on the right (PDF p27 draws "Meld på" / "Bli med"), e.g.
   * "Angre" after removing something. The toast then stays 10 s, or until it
   * is closed while a screen reader is on (toastDuration). */
  action?: { label: string; onPress: () => void };
  /** Extra space above the card, for a screen whose own controls sit at the
   *  top: Sveip's tab row was covered by the like toast, so a tap meant for a
   *  tab opened the chat (phone walk 2026-12-20). */
  topOffset?: number;
};

// TalkBack or VoiceOver, as ToastHost last heard: showToast is a plain
// function, so the host keeps this current.
let screenReaderOn = false;

/** How long a toast stays (ms). One with an action (an «Angre») stays 10 s,
 *  and with a screen reader on until it is closed: a timer must not be the
 *  only way to reach it (HIG review DS-05, ACCOUNT-28, 0840). */
export function toastDuration(hasAction: boolean, reader = screenReaderOn) {
  if (!hasAction) return 3500;
  return reader ? Infinity : 10000;
}

// One toast at a time: a new one replaces the one on screen.
let currentId: string | number | null = null;

export function showToast(t: ToastInput) {
  if (currentId !== null) toast.dismiss(currentId);
  const id = toast.custom(<ToastCard toast={t} onClose={dismissToast} />, {
    duration: toastDuration(!!t.action),
    onAutoClose: (closedId) => {
      if (closedId === currentId) currentId = null;
    },
    onDismiss: (closedId) => {
      if (closedId === currentId) currentId = null;
    },
  });
  currentId = id;
}

// Sheets exit in 200 ms; a toast fired from inside one would draw under the
// Modal. Close the sheet first, then call this: it waits for the exit.
const SHEET_EXIT_MS = presentation.afterExit;
export function showToastAfterSheet(t: ToastInput) {
  setTimeout(() => showToast(t), SHEET_EXIT_MS);
}

export function dismissToast() {
  if (currentId === null) return;
  const id = currentId;
  currentId = null;
  toast.dismiss(id);
}

const TONE = {
  info: { disc: "bg-onInk/10", icon: "notifications-outline" },
  success: { disc: "bg-success", icon: "checkmark" },
  error: { disc: "bg-danger", icon: "alert" },
} as const;

export function ToastCard({
  toast: t,
  onClose,
}: {
  toast: ToastInput;
  onClose: () => void;
}) {
  const elev = useElevation();
  return (
    // Row: tap-to-close body + an optional action as a SIBLING (no button
    // inside a button on web).
    // Side gutters as a style: sonner's wrapper is full width and the
    // mx-gutter class did not reach this view on Android.
    <View
      className="flex-row items-center rounded-md bg-ink"
      style={[
        CARD_INSET,
        t.topOffset ? { marginTop: t.topOffset } : null,
        elev.e3,
      ]}
    >
      <Pressable
        accessibilityRole="alert"
        accessibilityLabel={`${t.tone === "error" ? "Feil: " : ""}${
          t.body ? `${t.title}. ${t.body}` : t.title
        }`}
        accessibilityHint="Trykk for å lukke"
        onPress={onClose}
        press="card"
        className="flex-1"
        contentClassName="flex-row items-center gap-3 px-3 py-3"
      >
        <View
          className={`h-8 w-8 items-center justify-center rounded-full ${TONE[t.tone ?? "info"].disc}`}
        >
          <Icon
            name={t.icon ?? TONE[t.tone ?? "info"].icon}
            size="md"
            tone="onInk"
          />
        </View>
        <View className="flex-1 gap-1">
          <Text variant="label" tone="onInk">
            {t.title}
          </Text>
          {t.body ? (
            <Text
              variant="label"
              weight="regular"
              tone="onInk"
              numberOfLines={2}
            >
              {t.body}
            </Text>
          ) : null}
        </View>
      </Pressable>
      {t.action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.action.label}
          hitSlop={8}
          // 44 tall inside the toast (HIG review, 0836).
          style={LINK_TARGET}
          onPress={() => {
            const run = t.action?.onPress;
            onClose();
            run?.();
          }}
          className="pr-3"
          contentClassName="rounded-full bg-onInk/10 px-3 py-2"
        >
          <Text variant="label" tone="onInk">
            {t.action.label}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// "Reduser bevegelse" (the phone's or Tilgjengelighet's): appear and leave in
// place. sonner only reads the phone's setting, so we pass these ourselves.
const STILL: EntryExitAnimationFunction = () => {
  "worklet";
  return { initialValues: {}, animations: {} };
};
const MOTION = {
  enter: FadeInUp.duration(duration.base),
  exit: FadeOutUp.duration(duration.fast),
};

export function ToastHost() {
  const reduced = useReducedMotion();
  const reader = useScreenReader();
  useEffect(() => {
    screenReaderOn = reader;
  }, [reader]);
  const animation = useMemo(
    () => (reduced ? { enter: STILL, exit: STILL } : MOTION),
    [reduced],
  );
  return (
    <Toaster
      // No `offset`: with one, sonner drops the safe-area inset and the card
      // sits under the status bar. Its default is insets.top + 8.
      position="top-center"
      positionerStyle={POSITIONER}
      visibleToasts={1}
      enableStacking={false}
      swipeToDismissDirection="up"
      animation={animation}
    />
  );
}
