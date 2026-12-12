// One onboarding page's frame (prototype v69 qStep): the part's eyebrow, the
// title (the page's h2), the line under it, the drawing, the answers, and the
// Filtre pre-set line. The header and the footer belong to the shell.
import { LinearGradient } from "expo-linear-gradient";
import { useState, type ReactNode, type RefObject } from "react";
import {
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";

import { Icon, Text } from "@/components/ui";
import { useThemeColors } from "@/theme";

type Props = {
  eyebrow?: string | null;
  title: string;
  sub?: string | null;
  /** The drawing (usually an OnbStage); hidden by the page itself where the
   *  prototype hides it (Større tekst). It stays while the keyboard is up
   *  (user 2026-12-10). */
  art?: ReactNode;
  /** The line naming the Filtre section an answer pre-sets [F]. */
  preset?: string | null;
  /** Scroll the page (default); a page that lays out its own list says no. */
  scroll?: boolean;
  /** The page's ScrollView, for a page that scrolls something into view. */
  scrollRef?: RefObject<ScrollView | null>;
  children?: ReactNode;
};

/** Every onboarding page body: 16 at the sides, 16 under the bar, 24 at the
 *  foot, 24 between its sections (0696). */
export const ONB_BODY = "gap-6 px-4 pb-6 pt-4";

/** A page's title block: the part's eyebrow, the title, the line under it. */
export function OnbTitle({
  eyebrow,
  title,
  sub,
}: {
  eyebrow?: string | null;
  title: string;
  sub?: string | null;
}) {
  return (
    <View className="gap-2">
      {eyebrow ? (
        // The part's name: uppercase, tracked, semibold (prototype
        // .eyebrow; audit 0684), the same on question and reveal pages.
        <Text
          variant="caption"
          weight="semibold"
          tone="muted"
          className="uppercase tracking-wider"
        >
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
  );
}

export function OnbPage({
  eyebrow,
  title,
  sub,
  art,
  preset,
  scroll = true,
  scrollRef,
  children,
}: Props) {
  // Content starts at the top and runs down: title block, drawing, answers,
  // 24 between them (DESIGN_SYSTEM "Spacing": between sections). The answers
  // used to sit low with an open gap above them (0684); the user found the
  // spacing off (2026-12-10), so the leftover room now falls below.
  const body = (
    <View className={`${ONB_BODY}${scroll ? " grow" : ""}`}>
      <OnbTitle eyebrow={eyebrow} title={title} sub={sub} />
      {art ? (
        <View importantForAccessibility="no-hide-descendants">{art}</View>
      ) : null}
      {children || preset ? (
        <View className="gap-4">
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
      ) : null}
    </View>
  );
  if (!scroll) return <View className="flex-1">{body}</View>;
  return <ScrollingBody scrollRef={scrollRef}>{body}</ScrollingBody>;
}

/** How far from the end the fade still shows, and its height. */
const END_SLACK = 8;
const FADE_H = 32;

/** The page's scroll view, with a fade at its foot while more lies below:
 *  a grid or list cut by the footer read as the end of the page (walk
 *  2026-12-12 N5 Steder, N6 Tilrettelegging). */
function ScrollingBody({
  scrollRef,
  children,
}: {
  scrollRef?: RefObject<ScrollView | null>;
  children: ReactNode;
}) {
  const c = useThemeColors();
  const [box, setBox] = useState(0);
  const [content, setContent] = useState(0);
  const [y, setY] = useState(0);
  const more = content - box - y > END_SLACK;
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const atEnd = content - box - e.nativeEvent.contentOffset.y <= END_SLACK;
    // Re-render only when the fade's state flips, not on every frame.
    if (atEnd === !more) return;
    setY(e.nativeEvent.contentOffset.y);
  };
  return (
    <View className="flex-1">
      <ScrollView
        ref={scrollRef}
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onLayout={(e) => setBox(e.nativeEvent.layout.height)}
        onContentSizeChange={(_, h) => setContent(h)}
        onScroll={onScroll}
        scrollEventThrottle={64}
      >
        {children}
      </ScrollView>
      {more && box > 0 && c.background ? (
        <LinearGradient
          pointerEvents="none"
          colors={[`${c.background}00`, c.background] as const}
          style={[StyleSheet.absoluteFill, { top: undefined, height: FADE_H }]}
        />
      ) : null}
    </View>
  );
}
