// Input (docs/design/DESIGN_SYSTEM.md §4) — labelled text field with focus,
// error and helper states. Inert unless `onChangeText` is passed (Phase 0
// shell: no backend behaviour is implied either way).
import { useId, useState, type ReactNode, type Ref } from "react";
import {
  Platform,
  TextInput,
  View,
  type TextInputProps,
  type TextInputInstance,
} from "react-native";

import { fontFamilyFor } from "@/theme/fonts";
import { useThemeColors } from "@/theme";

import { inputClass } from "./base/input";
import { Icon } from "./Icon";
import { KeyboardDoneBar, needsDoneBar } from "./KeyboardDoneBar";
import { ICON_TARGET, Pressable } from "./Pressable";
import { Text, useInAppTextScale } from "./Text";

/** What the field holds; it picks the keyboard and turns off the capital
 *  letter and autocorrect where they only get in the way (review 2026-11-18
 *  CMP-11, O9: "Https://" and a capitalised e-mail). Explicit props win. */
export type InputType =
  | "text"
  | "email"
  | "url"
  | "phone"
  | "password"
  | "newPassword"
  | "number"
  | "handle";

type TypeDefaults = Pick<
  TextInputProps,
  "keyboardType" | "autoCapitalize" | "autoCorrect" | "autoComplete"
>;

const TYPE_DEFAULTS: Record<InputType, TypeDefaults> = {
  text: {},
  email: {
    keyboardType: "email-address",
    autoCapitalize: "none",
    autoCorrect: false,
    autoComplete: "email",
  },
  url: {
    keyboardType: "url",
    autoCapitalize: "none",
    autoCorrect: false,
    autoComplete: "url",
  },
  phone: {
    keyboardType: "phone-pad",
    autoCapitalize: "none",
    autoCorrect: false,
    autoComplete: "tel",
  },
  password: {
    autoCapitalize: "none",
    autoCorrect: false,
    autoComplete: "password",
  },
  newPassword: {
    autoCapitalize: "none",
    autoCorrect: false,
    autoComplete: "password-new",
  },
  number: { keyboardType: "number-pad", autoCorrect: false },
  handle: { autoCapitalize: "none", autoCorrect: false },
};

export type InputProps = {
  type?: InputType;
  label?: string;
  placeholder?: string;
  value?: string;
  onChangeText?: (text: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: TextInputProps["keyboardType"];
  autoComplete?: TextInputProps["autoComplete"];
  autoCapitalize?: TextInputProps["autoCapitalize"];
  autoCorrect?: boolean;
  multiline?: boolean;
  maxLength?: number;
  /** «12/200» under the field at the right. On by default for a multiline
   *  field with `maxLength`, where a long text meets the limit unseen. */
  counter?: boolean;
  autoFocus?: boolean;
  /** Error message: red border + message under the field. */
  error?: string;
  /** Helper text under the field (hidden while an error shows). */
  helper?: string;
  /** `success` turns the helper green with a tick (a rule now met). */
  helperTone?: "muted" | "success";
  /** The alert mark before the error line. */
  errorIcon?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
  onSubmitEditing?: () => void;
  returnKeyType?: TextInputProps["returnKeyType"];
  editableOverride?: boolean;
  /** Shown but not editable now: muted fill and text, read as dimmed. */
  disabled?: boolean;
  inputRef?: Ref<TextInputInstance>;
  /** Something inside the field at its right edge (e.g. «Vis»). */
  trailing?: ReactNode;
  /** Room kept for `trailing` at the right of the text (default 72). */
  trailingWidth?: number;
  /** A ✕ at the right edge while the field holds text, which empties it
   *  (a long Navn no longer has to be deleted by hand; HIG review
   *  CREATE-03). Single-line fields without `trailing` only. */
  clearable?: boolean;
  /** Muted text inside the field before the value, such as «@» or
   *  «facebook.com/» (business review 2026-12-25 B-52). It sits where the
   *  text starts, does not move on focus and grows with «Større tekst».
   *  Single-line fields only. */
  prefix?: string;
};

/** The text cursor, its handles and the selection in the theme's ink, not
 *  the system accent (teal on the emulator, walk 2026-12-25). Android paints
 *  `selectionColor` as the highlight behind the text, so it gets ink at a
 *  quarter strength there; iOS tints it itself. Spread on every TextInput. */
export function useCursorColors(): Pick<
  TextInputProps,
  "cursorColor" | "selectionHandleColor" | "selectionColor"
> {
  const { ink } = useThemeColors();
  const highlight =
    Platform.OS === "ios" || !/^#[0-9a-f]{6}$/i.test(ink ?? "")
      ? ink
      : `${ink}40`;
  return {
    cursorColor: ink,
    selectionHandleColor: ink,
    selectionColor: highlight,
  };
}

// Room for the built-in «Vis»/«Skjul» and for the ✕.
const REVEAL_WIDTH = 72;
const CLEAR_WIDTH = 48;

export function Input({
  type = "text",
  label,
  placeholder,
  value,
  onChangeText,
  secureTextEntry,
  keyboardType,
  autoComplete,
  autoCapitalize,
  autoCorrect,
  multiline = false,
  maxLength,
  counter,
  autoFocus = false,
  error,
  helper,
  helperTone = "muted",
  errorIcon = false,
  onFocus,
  onBlur,
  onSubmitEditing,
  returnKeyType,
  editableOverride,
  disabled = false,
  inputRef,
  trailing,
  trailingWidth = 72,
  clearable = false,
  prefix,
}: InputProps) {
  const c = useThemeColors();
  const cursor = useCursorColors();
  const textScale = useInAppTextScale();
  // Android TalkBack reads an edit field's hint (the placeholder) before
  // its content description, so the visible label is also linked as the
  // field's label (labelFor).
  const labelId = useId();
  const typed = TYPE_DEFAULTS[type];
  const keyboard = keyboardType ?? typed.keyboardType;
  // «Ferdig» over an iPhone number pad, which has no return key (0838).
  const doneBarId = useId();
  const doneBar = needsDoneBar(keyboard);
  const [focused, setFocused] = useState(false);
  const editable =
    typeof onChangeText === "function" &&
    editableOverride !== false &&
    !disabled;
  // Border colour per state: base/input. The 2 px emphasis border is
  // compensated in padding so the text never shifts on focus/error.
  const emphasized = !disabled && (!!error || focused);
  const state = disabled
    ? "disabled"
    : error
      ? "error"
      : focused
        ? "focused"
        : "idle";
  const bw = emphasized ? 2 : 1;
  const showCount = maxLength != null && (counter ?? multiline);
  const count: Count | null = showCount
    ? { used: (value ?? "").length, max: maxLength }
    : null;
  // A password field shows its own «Vis» / «Skjul», as Lag kontoen din
  // does, unless the screen draws its own (HIG review PHONE-18).
  const [shown, setShown] = useState(false);
  const reveal =
    !trailing &&
    !!secureTextEntry &&
    (type === "password" || type === "newPassword");
  const clear =
    clearable && !trailing && !reveal && !multiline && editable && !!value;
  const end = trailing ? (
    trailing
  ) : reveal ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={shown ? "Skjul passord" : "Vis passord"} // [F]
      onPress={() => setShown((s) => !s)}
      feedback="dim"
      className="h-14 justify-center px-4"
    >
      <Text variant="label">
        {shown ? "Skjul" : "Vis"}
        {/* [F] */}
      </Text>
    </Pressable>
  ) : clear ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Tøm feltet"
      onPress={() => onChangeText?.("")}
      feedback="dim"
      style={ICON_TARGET}
      className="mr-1"
    >
      <Icon name="close-circle" size="md" tone="muted" />
    </Pressable>
  ) : null;
  // The prefix is drawn over the field at the text's start (1 pt border +
  // 16 pt padding, the same at every border width), and the value starts
  // after its measured width.
  const lead = prefix && !multiline ? prefix : null;
  const [leadW, setLeadW] = useState(0);
  const endWidth = trailing
    ? trailingWidth
    : reveal
      ? REVEAL_WIDTH
      : clear
        ? CLEAR_WIDTH
        : 0;
  return (
    <View className="w-full gap-2">
      {label ? (
        <Text variant="label" weight="medium" nativeID={labelId}>
          {label}
        </Text>
      ) : null}
      <View>
        <TextInput
          ref={inputRef}
          className={inputClass({ state })}
          style={[
            {
              fontFamily: fontFamilyFor("regular"),
              // Grows with «Større tekst» like the label above it (HIG
              // review DS-03, 0837); the phone's size applies on top.
              fontSize: 16 * textScale,
              borderWidth: bw,
              paddingHorizontal: 16 - (bw - 1),
              paddingLeft: 16 - (bw - 1) + (lead ? leadW : 0),
              paddingRight: end ? endWidth : 16 - (bw - 1),
              paddingVertical: (multiline ? 12 : 14) - (bw - 1),
            },
            // The design system's 56 px field; multiline grows from 96.
            { minHeight: multiline ? 96 : 56 },
          ]}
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
          onSubmitEditing={onSubmitEditing}
          returnKeyType={returnKeyType}
          submitBehavior={onSubmitEditing ? "submit" : undefined}
          editable={editable}
          secureTextEntry={secureTextEntry && !(reveal && shown)}
          keyboardType={keyboard}
          inputAccessoryViewID={doneBar ? doneBarId : undefined}
          autoComplete={autoComplete ?? typed.autoComplete}
          autoCapitalize={autoCapitalize ?? typed.autoCapitalize}
          autoCorrect={autoCorrect ?? typed.autoCorrect}
          multiline={multiline}
          maxLength={maxLength}
          autoFocus={autoFocus}
          textAlignVertical={multiline ? "top" : "center"}
          accessibilityLabel={label ?? placeholder}
          accessibilityLabelledBy={label ? labelId : undefined}
          accessibilityHint={
            [error ?? helper, count ? `${count.used} av ${count.max} tegn` : ""]
              .filter(Boolean)
              .join(". ") || undefined
          }
          accessibilityState={{ disabled: !editable }}
        />
        {lead ? (
          <View
            pointerEvents="none"
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
            className="absolute bottom-0 top-0 justify-center"
            style={{ left: 17 }}
          >
            <Text
              tone="muted"
              numberOfLines={1}
              onLayout={(e) => setLeadW(Math.ceil(e.nativeEvent.layout.width))}
            >
              {lead}
            </Text>
          </View>
        ) : null}
        {end ? (
          <View className="absolute bottom-0 right-0 top-0 justify-center">
            {end}
          </View>
        ) : null}
        {doneBar ? <KeyboardDoneBar nativeID={doneBarId} /> : null}
      </View>
      {count && !error && !helper ? <CounterLine {...count} /> : null}
      {error ? (
        <View
          className="flex-row items-start gap-2"
          accessibilityLiveRegion="polite"
        >
          {errorIcon ? (
            <Icon
              name="alert-circle-outline"
              size="sm"
              tone="danger"
              followText
            />
          ) : null}
          <Text variant="caption" tone="danger" className="flex-1">
            {error}
          </Text>
          {count ? <CounterText {...count} /> : null}
        </View>
      ) : helper ? (
        <View className="flex-row items-center gap-2">
          {helperTone === "success" ? (
            <Icon name="checkmark" size="sm" tone="success" followText />
          ) : null}
          <Text variant="caption" tone={helperTone} className="flex-1">
            {helper}
          </Text>
          {count ? <CounterText {...count} /> : null}
        </View>
      ) : null}
    </View>
  );
}

type Count = { used: number; max: number };

/** The count alone, at the right: muted, danger once the limit is reached.
 *  The field's hint says it to screen readers, so the text is hidden. */
function CounterText({ used, max }: Count) {
  return (
    <Text
      variant="caption"
      tone={used >= max ? "danger" : "muted"}
      importantForAccessibility="no"
      accessibilityElementsHidden
      style={{ fontVariant: ["tabular-nums"] }}
    >
      {used}/{max}
    </Text>
  );
}

function CounterLine(count: Count) {
  return (
    <View className="flex-row justify-end">
      <CounterText {...count} />
    </View>
  );
}
