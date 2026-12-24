// Rows (docs/design/DESIGN_SYSTEM.md §4).
//
//   <MetaRow>  icon + one line of meta text (address, time, capacity).
//   <ListRow>  leading (icon/avatar) · title/subtitle · trailing (value,
//              chevron or custom). Pressable when `onPress` is set. "card"
//              is a bordered surface; "plain" sits in a grouped list.
import type { ReactNode } from "react";
import { View } from "react-native";

import { haptics } from "@/lib/haptics";

import { Icon, type IconName } from "./Icon";
import { Pressable } from "./Pressable";
import { Text, useTitleWrap, type TextTone } from "./Text";

export function MetaRow({
  icon,
  text,
  tone = "default",
  numberOfLines,
}: {
  icon: IconName;
  text: string;
  /** "media" = light text over photos. */
  tone?: "default" | "media";
  numberOfLines?: number;
}) {
  const media = tone === "media";
  return (
    <View className="flex-row items-center gap-2">
      <Icon
        name={icon}
        size="sm"
        tone={media ? "onMedia" : "muted"}
        followText
      />
      <Text
        variant={media ? "label" : "caption"}
        weight={media ? "medium" : undefined}
        tone={media ? "onMedia" : "ink"}
        numberOfLines={numberOfLines}
        className="flex-1"
      >
        {text}
      </Text>
    </View>
  );
}

export type ListRowVariant = "plain" | "card";

export function ListRow({
  title,
  subtitle,
  subtitleTone = "muted",
  leading,
  icon,
  value,
  trailing,
  chevron,
  onPress,
  onLongPress,
  longPressLabel = "Flere valg",
  variant = "plain",
  danger = false,
  accessibilityLabel,
  accessibilityHint,
}: {
  title: string;
  subtitle?: string;
  subtitleTone?: TextTone;
  /** Custom leading node, e.g. <Avatar />. */
  leading?: ReactNode;
  /** Shorthand leading icon. */
  icon?: IconName;
  /** Short trailing value ("På", "Norsk"). */
  value?: string;
  /** Custom trailing node (button, switch …). */
  trailing?: ReactNode;
  /** Show a chevron (defaults to on when the row is pressable). */
  chevron?: boolean;
  onPress?: () => void;
  /** Quick actions (Phase 18). Also offered to screen readers as the
   *  "Flere valg" action, since a long press is hard to find there. */
  onLongPress?: () => void;
  /** The screen reader's name for the long press: "Flere valg" for a menu,
   *  "Forhåndsvis profilen" for a person's peek (2026-12-19). */
  longPressLabel?: string;
  variant?: ListRowVariant;
  /** Destructive row (e.g. "Slett konto"). */
  danger?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}) {
  const showChevron = chevron ?? !!onPress;
  const titleWrap = useTitleWrap();
  const shell =
    variant === "card"
      ? "flex-row items-center gap-3 rounded-md border border-line bg-surface p-3"
      : "flex-row items-center gap-3 px-gutter py-3";
  const body = (
    <>
      {leading ??
        (icon ? (
          <Icon
            name={icon}
            size="md"
            tone={danger ? "danger" : "ink"}
            followText
          />
        ) : null)}
      <View className="flex-1 gap-1">
        <Text
          variant="body"
          weight={variant === "card" ? "semibold" : "regular"}
          // Destructive rows read as danger, not as the brand's pink (review
          // 2026-11-18 CMP-09).
          tone={danger ? "danger" : "ink"}
          {...titleWrap}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone={subtitleTone} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="label" weight="regular" tone="muted">
          {value}
        </Text>
      ) : null}
      {trailing}
      {showChevron ? (
        <Icon name="chevron-forward" size="md" tone="muted" />
      ) : null}
    </>
  );
  if (!onPress) return <View className={shell}>{body}</View>;
  return (
    <Pressable
      onPress={onPress}
      // A long press opens the row's menu with the platform's long-press
      // tick (user 2026-11-09); a screen reader's "Flere valg" stays silent.
      onLongPress={
        onLongPress
          ? () => {
              haptics.longPress();
              onLongPress();
            }
          : undefined
      }
      delayLongPress={320}
      accessibilityRole="button"
      // The label replaces the row's own text for a screen reader, so it
      // carries the subtitle and value too (TalkBack walk 2026-12-24: the
      // title alone left «Kontoinformasjon», «Når plass åpner seg» unsaid).
      accessibilityLabel={
        accessibilityLabel ??
        [title, subtitle, value].filter(Boolean).join(", ")
      }
      accessibilityHint={accessibilityHint}
      accessibilityActions={
        onLongPress ? [{ name: "longpress", label: longPressLabel }] : undefined
      }
      onAccessibilityAction={
        onLongPress
          ? (e) => {
              if (e.nativeEvent.actionName === "longpress") onLongPress();
            }
          : undefined
      }
      // A full-width row pressed to 99 % moved a few pixels: it tints
      // instead; a card still scales (HIG review DS-18).
      feedback={variant === "card" ? "scale" : "fill"}
      press="card"
      contentClassName={shell}
    >
      {body}
    </Pressable>
  );
}
