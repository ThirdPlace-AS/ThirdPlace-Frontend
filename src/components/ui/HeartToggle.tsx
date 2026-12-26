// HeartToggle (docs/design/DESIGN_SYSTEM.md §5) — the one like/save control.
// Outline → filled ember glyph with a pop and a light toggle tick when it
// turns on (user 2026-11-09: haptics on key taps); turning it off is quiet.
// Saving is a local store action in the demo, so the toggle never claims a
// server result. The tick plays once the press has turned it on: a guest's
// press opens the sign-in prompt and saves nothing, so it stays quiet (review
// of the speed pass).

import { useEffect, useRef } from "react";

import { haptics } from "@/lib/haptics";

import {
  IconButton,
  type IconButtonSize,
  type IconButtonVariant,
} from "./IconButton";

export type HeartKind = "heart" | "bookmark";

export function HeartToggle({
  selected,
  onToggle,
  kind = "heart",
  variant = "floating",
  size = "md",
  label,
  className,
  selectedTone = "ember",
  disabled = false,
}: {
  selected: boolean;
  onToggle: () => void;
  kind?: HeartKind;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  /** Defaults to "Lagre"; the selected state says whether it is saved. */
  label?: string;
  /** Layout-only classes. */
  className?: string;
  /** The glyph's colour when on: ember by default; ink where a page sets
   *  its own (the onboarding's «Her er noen steder», audit b12). */
  selectedTone?: "ember" | "ink";
  /** Can't be saved now: faded, announced as dimmed, no press. */
  disabled?: boolean;
}) {
  // Set by a press, read when `selected` next changes.
  const pressed = useRef(false);
  useEffect(() => {
    if (selected && pressed.current) haptics.toggleOn();
    pressed.current = false;
  }, [selected]);
  return (
    <IconButton
      icon={
        selected
          ? kind
          : kind === "heart"
            ? "heart-outline"
            : "bookmark-outline"
      }
      // One name; the selected state says whether it is on (HIG review
      // DS-16, 0841: the name used to flip to «Fjern fra lagret»).
      label={label ?? "Lagre"}
      tone={selected ? selectedTone : undefined}
      variant={variant}
      size={size}
      selected={selected}
      pop={selected}
      disabled={disabled}
      className={className}
      onPress={() => {
        pressed.current = true;
        onToggle();
      }}
    />
  );
}
