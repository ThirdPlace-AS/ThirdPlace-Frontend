import { OTPInput, REGEXP_ONLY_DIGITS, type SlotProps } from "input-otp-native";
import { useCallback } from "react";
import { View } from "react-native";

import { Text } from "@/components/ui";

// Six-box one-time-code entry (PDF p2: "Sjekk innboksen", "Bekreft
// identiteten"). input-otp-native (DESIGN_SYSTEM.md §4, P5) drives the boxes
// from one hidden TextInput, so paste, SMS/one-time-code autofill and
// backspace behave natively; the boxes are ours.
//
// `value` seeds the field once (the library keeps its own state); every
// change goes out through `onChange`.
export function CodeInput({
  value,
  onChange,
  length = 6,
  marked = null,
}: {
  value: string;
  onChange: (v: string) => void;
  length?: number;
  /** A `danger` edge: on the empty boxes (digits missing) or on all. */
  marked?: "empty" | "all" | null;
}) {
  // Pasted or autofilled text keeps only its digits, so "123 456" from an
  // SMS still fills all six boxes.
  const paste = useCallback(
    (t: string) => t.replace(/\D/g, "").slice(0, length),
    [length],
  );
  return (
    <OTPInput
      maxLength={length}
      defaultValue={value}
      onChange={onChange}
      pattern={REGEXP_ONLY_DIGITS}
      pasteTransformer={paste}
      // A tap focuses the field; it does not wipe what was typed.
      clearTextOnFocus={false}
      keyboardType="number-pad"
      // The hidden field lies over the boxes. The library's own absolute
      // fill did not reach Android (the field sat ~40 pt under the boxes and
      // pushed the error away from them, audit F14), so it is given here.
      style={HIDDEN_FIELD}
      autoFocus
      accessibilityLabel={`Kode, ${length} siffer`}
      // The library gives the field the "text" role, which Android presents
      // as a TextView: TalkBack read the label with no edit box (walk 0996).
      // Unset, the field keeps its own EditText role.
      accessibilityRole={undefined}
      render={({ slots }) => (
        // The field reads the code; the boxes are its picture, not read a
        // second time (whole-app review 2026-12-19, a11y #15).
        <View
          className="flex-row gap-2"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {slots.map((slot, i) => (
            <Slot
              key={i}
              {...slot}
              danger={marked === "all" || (marked === "empty" && !slot.char)}
            />
          ))}
        </View>
      )}
    />
  );
}

const HIDDEN_FIELD = {
  position: "absolute",
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  // Not 0: Android leaves a fully transparent view out of the screen
  // reader's tree, and TalkBack could not reach the field (walk 0996). The
  // library's own 0.02 draws nothing you can see.
  opacity: 0.02,
} as const;

function Slot({ char, isActive, danger }: SlotProps & { danger: boolean }) {
  return (
    <View
      // The box being typed in is dark; filled and empty boxes keep the
      // hairline (prototype .codes span / .cur / .bad, audit F14).
      className={`flex-1 items-center justify-center rounded-sm bg-surface ${
        danger
          ? // dangerText: salmon in dark, as Input's error edge (0692).
            "border-2 border-dangerText"
          : isActive
            ? "border-2 border-ink"
            : "border border-edge"
      }`}
      // 56 px boxes (design system); a style, since h-14 is 49 under rem 14.
      style={{ height: 56 }}
    >
      <Text variant="h2">{char ?? ""}</Text>
    </View>
  );
}
