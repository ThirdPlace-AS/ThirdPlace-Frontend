// One onboarding page's frame (prototype v69 qStep): the part's eyebrow, the
// title (the page's h2), the line under it, the drawing, the answers, and the
// Filtre pre-set line. The header and the footer belong to the shell.
import { type ReactNode } from "react";
import { ScrollView, View } from "react-native";

import { Icon, Text } from "@/components/ui";

type Props = {
  eyebrow?: string | null;
  title: string;
  sub?: string | null;
  /** The drawing (usually an OnbStage); hidden by the page itself where the
   *  prototype hides it (Større tekst, keyboard up). */
  art?: ReactNode;
  /** The line naming the Filtre section an answer pre-sets [F]. */
  preset?: string | null;
  /** Scroll the page (default); a page that lays out its own list says no. */
  scroll?: boolean;
  children?: ReactNode;
};

export function OnbPage({
  eyebrow,
  title,
  sub,
  art,
  preset,
  scroll = true,
  children,
}: Props) {
  const body = (
    <View className="gap-4 px-6 pb-6 pt-2">
      <View className="gap-2">
        {eyebrow ? (
          <Text variant="caption" tone="muted">
            {eyebrow}
          </Text>
        ) : null}
        <Text variant="display" accessibilityRole="header">
          {title}
        </Text>
        {sub ? (
          <Text variant="body" tone="muted">
            {sub}
          </Text>
        ) : null}
      </View>
      {art ? (
        <View importantForAccessibility="no-hide-descendants">{art}</View>
      ) : null}
      {children}
      {preset ? (
        <View className="flex-row items-start gap-2">
          <Icon name="options-outline" size="sm" tone="muted" />
          <Text variant="caption" tone="muted" className="flex-1">
            {preset}
          </Text>
        </View>
      ) : null}
    </View>
  );
  if (!scroll) return <View className="flex-1">{body}</View>;
  return (
    <ScrollView
      className="flex-1"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {body}
    </ScrollView>
  );
}
