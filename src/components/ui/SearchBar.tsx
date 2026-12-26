// SearchBar (docs/design/DESIGN_SYSTEM.md §4) — the one search field. Pill
// shape (PDF p5/p9/p26), leading magnifier, built-in clear button when there
// is text, optional trailing control. Local filtering only — no network search
// (that needs an approved contract).
import { type ReactNode, useEffect, useRef, useState } from "react";
import { TextInput, View, type TextInputInstance } from "react-native";

import { fontFamilyFor } from "@/theme/fonts";
import { useThemeColors } from "@/theme";

import { searchFieldClass, searchShellClass } from "./base/input";
import { Icon } from "./Icon";
import { useCursorColors } from "./Input";
import { ICON_SLOP, Pressable } from "./Pressable";
import { useInAppTextScale } from "./Text";

export function SearchBar({
  placeholder = "Søk",
  value,
  onChangeText,
  left,
  right,
  onFocus,
  onBlur,
  onSubmit,
  autoFocus = false,
  focusAfterMs,
  editable = true,
  size = "md",
  outline = false,
  accessibilityLabel,
  autoCapitalize = "none",
  focusRing = false,
  maxLength,
}: {
  placeholder?: string;
  value?: string;
  onChangeText?: (t: string) => void;
  /** Leading control in place of the magnifier (e.g. Søk's back arrow). */
  left?: ReactNode;
  /** Trailing control inside the field (e.g. a filter button). */
  right?: ReactNode;
  onFocus?: () => void;
  onBlur?: () => void;
  onSubmit?: (t: string) => void;
  autoFocus?: boolean;
  /** Focus this long after mount instead of at mount: inside a Modal sheet,
   *  Android gives the field the cursor but shows no keyboard while the
   *  dialog window is still taking focus (walk 2026-12-23 W6). */
  focusAfterMs?: number;
  editable?: boolean;
  /** "sm" for pickers inside sheets. */
  size?: "sm" | "md";
  /** Border only, the page shows through (Søk, 0601). */
  outline?: boolean;
  accessibilityLabel?: string;
  autoCapitalize?: "none" | "sentences" | "words";
  /** A 2 pt ink ring while the field has focus (onboarding, the prototype's
   *  .search:focus-within). */
  focusRing?: boolean;
  /** Most characters the field takes (a plain UI limit; none by default). */
  maxLength?: number;
}) {
  const c = useThemeColors();
  const cursor = useCursorColors();
  const textScale = useInAppTextScale();
  const [focused, setFocused] = useState(false);
  const ring = focusRing && focused;
  // No «Tøm» on a field that can't be changed (state audit 2026-12-26).
  const hasText =
    !!value && value.length > 0 && !!onChangeText && editable !== false;
  const inputRef = useRef<TextInputInstance>(null);
  useEffect(() => {
    if (focusAfterMs === undefined) return;
    const t = setTimeout(() => inputRef.current?.focus(), focusAfterMs);
    return () => clearTimeout(t);
  }, [focusAfterMs]);
  return (
    <View
      className={
        outline
          ? searchShellClass.replace("bg-surface", "bg-transparent")
          : searchShellClass
      }
      style={[
        // 48 at both sizes: the touch target (design audit 2026-12-25).
        { minHeight: 48 },
        ring
          ? { borderWidth: 2, borderColor: c.ink, paddingHorizontal: 15 }
          : null,
      ]}
    >
      {left ?? (
        <Icon name="search" size={size === "sm" ? "sm" : "md"} tone="muted" />
      )}
      <TextInput
        ref={inputRef}
        className={searchFieldClass}
        style={{
          fontFamily: fontFamilyFor("regular"),
          // Grows with «Større tekst» (HIG review DS-03, 0837).
          fontSize: (size === "sm" ? 15 : 16) * textScale,
          paddingVertical: 10,
          // Android's own 4 dp text inset off, so the text starts one gap
          // after the leading icon, as on the map's search bar (0595).
          paddingHorizontal: 0,
        }}
        {...cursor}
        placeholder={placeholder}
        placeholderTextColor={c.muted}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => {
          setFocused(true);
          onFocus?.();
        }}
        onBlur={() => {
          setFocused(false);
          onBlur?.();
        }}
        autoCapitalize={autoCapitalize}
        // Names, handles and places: no leading capital, no autocorrect
        // (controls review 2026-12-24 item 114, as iOS search fields and Google
        // Maps do).
        autoCorrect={false}
        onSubmitEditing={(e) => onSubmit?.(e.nativeEvent.text)}
        autoFocus={autoFocus && focusAfterMs === undefined}
        editable={editable}
        returnKeyType="search"
        maxLength={maxLength}
        accessibilityLabel={accessibilityLabel ?? placeholder}
      />
      {hasText ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tøm søk"
          hitSlop={ICON_SLOP}
          feedback="dim"
          onPress={() => onChangeText?.("")}
        >
          <Icon name="close-circle" size="md" tone="muted" />
        </Pressable>
      ) : null}
      {right}
    </View>
  );
}
