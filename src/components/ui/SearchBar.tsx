// SearchBar (docs/design/DESIGN_SYSTEM.md §4) — the one search field. Pill
// shape (PDF p5/p9/p26), leading magnifier, built-in clear button when there
// is text, optional trailing control. Local filtering only — no network search
// (that needs an approved contract).
import { type ReactNode, useState } from "react";
import { Pressable, TextInput, View } from "react-native";

import { fontFamilyFor } from "@/theme/fonts";
import { useThemeColors } from "@/theme";

import { searchFieldClass, searchShellClass } from "./base/input";
import { Icon } from "./Icon";
import { ICON_SLOP } from "./Pressable";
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
  editable = true,
  size = "md",
  outline = false,
  accessibilityLabel,
  autoCapitalize,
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
  const textScale = useInAppTextScale();
  const [focused, setFocused] = useState(false);
  const ring = focusRing && focused;
  const hasText = !!value && value.length > 0 && !!onChangeText;
  return (
    <View
      className={
        outline
          ? searchShellClass.replace("bg-surface", "bg-transparent")
          : searchShellClass
      }
      style={[
        { minHeight: size === "sm" ? 44 : 48 },
        ring
          ? { borderWidth: 2, borderColor: c.ink, paddingHorizontal: 15 }
          : null,
      ]}
    >
      {left ?? (
        <Icon name="search" size={size === "sm" ? "sm" : "md"} tone="muted" />
      )}
      <TextInput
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
        onSubmitEditing={(e) => onSubmit?.(e.nativeEvent.text)}
        autoFocus={autoFocus}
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
          onPress={() => onChangeText?.("")}
        >
          <Icon name="close-circle" size="md" tone="muted" />
        </Pressable>
      ) : null}
      {right}
    </View>
  );
}
