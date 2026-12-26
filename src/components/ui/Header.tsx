// Headers (docs/design/DESIGN_SYSTEM.md §4) — one back style everywhere
// (a plain ghost IconButton with the ← the map's page sheet uses, no circle,
// BACK_ICON, user 2026-11-09), titles from the type scale.
//
//   <Header>       pushed route screens: back · title · trailing actions
//   <TitleBlock>   large title + subtitle (auth, tab roots), optional back above
//   <StepHeader>   wizards: back, then the onboarding's progress bar
//   <StepContent>  wizard step body: large title + subtitle + content
import type { ReactNode } from "react";
import { View } from "react-native";

import { goBackOr } from "@/lib/navigation";

import { BACK_ICON, IconButton } from "./IconButton";
import { ProgressBar } from "./ProgressBar";
import { Text, useTitleWrap } from "./Text";

// A page opened cold from a deep link has no history: back goes to the map.
const goBack = () => goBackOr("/map");

export function Header({
  title,
  onBack = goBack,
  back,
  trailing,
  border,
  size = "default",
  inset = true,
}: {
  title: string;
  /** Defaults to back (or the map when opened from a deep link). */
  onBack?: () => void;
  /** Show the back button (default: on for "default", off for "large"). */
  back?: boolean;
  /** Right-aligned actions, usually IconButtons. */
  trailing?: ReactNode;
  /** Hairline under the header (default: on for "default", off for "large"). */
  border?: boolean;
  /** "large" = tab-root title (h1), e.g. Chat, Profil. "page" = a pushed
   *  hub page: back button row, then the title large on its own line. */
  size?: "default" | "large" | "page";
  /** Apply the screen gutter (off when the parent is already padded). */
  inset?: boolean;
}) {
  const large = size === "large";
  const titleWrap = useTitleWrap();
  if (size === "page" && back === false) {
    // A hub that is a tab root (the business hub in Profil, B-08): no back
    // row, so the large title and its actions share one line, like a tab's
    // large title (phone check 2026-12-25: the actions sat alone above it).
    return (
      <View
        className={`min-h-12 flex-row items-center gap-3 pb-2 ${inset ? "px-gutter" : ""}`}
      >
        <Text
          variant="h1"
          accessibilityRole="header"
          numberOfLines={2}
          className="flex-1"
        >
          {title}
        </Text>
        {trailing ? (
          <View className="flex-row items-center gap-1">{trailing}</View>
        ) : null}
      </View>
    );
  }
  if (size === "page") {
    return (
      <View className={`gap-4 pb-2 ${inset ? "px-gutter" : ""}`}>
        <View className="min-h-12 flex-row items-center justify-between">
          <IconButton icon={BACK_ICON} label="Tilbake" onPress={onBack} />
          {trailing ? (
            <View className="flex-row items-center gap-1">{trailing}</View>
          ) : null}
        </View>
        <Text variant="h1" accessibilityRole="header" numberOfLines={2}>
          {title}
        </Text>
      </View>
    );
  }
  const showBack = back ?? !large;
  const showBorder = border ?? !large;
  return (
    <View
      className={`min-h-12 flex-row items-center gap-3 ${inset ? "px-gutter" : ""} ${
        showBorder ? "border-b border-line pb-3" : ""
      }`}
    >
      {showBack ? (
        <IconButton icon={BACK_ICON} label="Tilbake" onPress={onBack} />
      ) : null}
      <Text variant={large ? "h1" : "h2"} {...titleWrap} className="flex-1">
        {title}
      </Text>
      {trailing ? (
        <View className="flex-row items-center gap-1">{trailing}</View>
      ) : null}
    </View>
  );
}

export function TitleBlock({
  title,
  subtitle,
  back = false,
  onBack = goBack,
  size = "h1",
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  onBack?: () => void;
  size?: "display" | "h1";
}) {
  return (
    <View className="gap-4">
      {back ? (
        <IconButton icon={BACK_ICON} label="Tilbake" onPress={onBack} />
      ) : null}
      <View className="gap-1">
        <Text variant={size}>{title}</Text>
        {subtitle ? (
          <Text variant="body" tone="muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export function StepHeader({
  current,
  total,
  onBack,
  label,
  showProgress = true,
  trailing,
}: {
  /** 0-based index of the current step. */
  current: number;
  total: number;
  onBack: () => void;
  /** What assistive tech reads; defaults to "<n> av <total>". */
  label?: string;
  showProgress?: boolean;
  /** Right of the back button: one ghost action such as «Hopp over» or
   *  «Lagre og lukk». */
  trailing?: ReactNode;
}) {
  const text = label ?? `${current + 1} av ${total}`;
  // The onboarding's bar (user 2026-12-17): one ember fill on a grey track,
  // no counter on screen; the count is what TalkBack reads.
  return (
    <View className="gap-3 px-gutter pb-2 pt-1">
      <View className="flex-row items-center justify-between">
        <IconButton icon={BACK_ICON} label="Tilbake" onPress={onBack} />
        {trailing}
      </View>
      {showProgress ? (
        <ProgressBar
          fill={total > 0 ? (current + 1) / total : 0}
          label={text}
          valueText={null}
          inset={0}
        />
      ) : null}
    </View>
  );
}

export function StepContent({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <View className="gap-gutter">
      <TitleBlock title={title} subtitle={subtitle} size="display" />
      {children}
    </View>
  );
}
