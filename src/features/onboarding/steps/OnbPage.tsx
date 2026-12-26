// One onboarding page's frame (prototype v69 qStep): the part's eyebrow, the
// title (the page's h2), the line under it, the drawing, the answers, and the
// Filtre pre-set line. The header and the footer belong to the shell.
import { LinearGradient } from "expo-linear-gradient";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
  type ComponentRef,
} from "react";
import {
  Keyboard,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
  type HostInstance,
} from "react-native";

import { Icon, Text } from "@/components/ui";
import { useFocusOnMount } from "@/hooks/useFocusOnMount";
import { useKeyboardUp } from "@/hooks/useKeyboardUp";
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
  scrollRef?: RefObject<ScrollViewInstance | null>;
  /** While the keyboard is up, keep the page scrolled to its end: for a
   *  page that ends with its field and that field's error line (Navn,
   *  Fødselsdag), so neither sits under the footer (parity audit
   *  2026-12-13 M1). */
  keyboardEnd?: boolean;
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
  // A new step reads its title first (HIG review NAV-07, 0841).
  const focusRef = useFocusOnMount();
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
      <Text variant="display" accessibilityRole="header" ref={focusRef}>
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
  keyboardEnd = false,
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
  return (
    <ScrollingBody scrollRef={scrollRef} keyboardEnd={keyboardEnd}>
      {body}
    </ScrollingBody>
  );
}

/** Scrolls `sv` so `child` sits 8 below its top. Measured against the
 *  scroll content's host view (`getInnerViewRef`): the old
 *  `getInnerViewNode` gives a number, and under the new architecture
 *  `measureLayout` wants a view, so it warned on every search and did not
 *  scroll (onboarding walk 2026-12-21: Område, Nasjonalitet, Interesser). */
export function scrollChildToTop(sv: ScrollViewInstance, child: HostInstance) {
  const inner = (
    sv as unknown as { getInnerViewRef?: () => HostInstance | null }
  ).getInnerViewRef?.();
  if (!inner) return;
  child.measureLayout(inner, (_x, y) =>
    sv.scrollTo({ y: Math.max(0, y - 8), animated: true }),
  );
}

/** While the keyboard is up and `active` (a search typed), the page scrolls
 *  `target` (the search field) to the top of the view, so the hits under it
 *  sit above the keyboard (prototype v69: the field with its hits under it;
 *  parity audit 2026-12-13 M5). The drawing stays in the page, above. */
export function useScrollToWhileTyping(
  scrollRef: RefObject<ScrollViewInstance | null>,
  target: RefObject<ComponentRef<typeof View> | null>,
  active: boolean,
) {
  const kb = useKeyboardUp();
  useEffect(() => {
    if (!kb || !active) return;
    const sv = scrollRef.current;
    const field = target.current;
    if (sv && field) scrollChildToTop(sv, field);
  }, [kb, active, scrollRef, target]);
}

/** Whether the shell's footer shows its message line. The line makes the
 *  footer taller; the page then scrolls by as much, so its last answer stays
 *  where it was instead of half behind the footer (parity audit 2026-12-13
 *  M3, Forbruk's «Raus»). */
export const FooterMsgContext = createContext(false);

/** How far from the end the fade still shows, and its height. */
const END_SLACK = 8;
const FADE_H = 32;
const TOP_FADE_H = 20;

/** The page's scroll view, with a fade at its foot while more lies below:
 *  a grid or list cut by the footer read as the end of the page (walk
 *  2026-12-12 N5 Steder, N6 Tilrettelegging). */
function ScrollingBody({
  scrollRef,
  keyboardEnd,
  children,
}: {
  scrollRef?: RefObject<ScrollViewInstance | null>;
  keyboardEnd: boolean;
  children: ReactNode;
}) {
  const c = useThemeColors();
  const own = useRef<ScrollViewInstance | null>(null);
  const ref = scrollRef ?? own;
  const [box, setBox] = useState(0);
  const [content, setContent] = useState(0);
  const yNow = useRef(0);
  const footerMsg = useContext(FooterMsgContext);
  const msgShown = useRef(footerMsg);
  const boxBefore = useRef(0);
  // The view shrinks with the keyboard frame by frame and grows when an
  // error line appears; each time, the end (field + error) comes back into
  // view. A focused field's own scroll-into-view stops at the field.
  useEffect(() => {
    if (!keyboardEnd || !Keyboard.isVisible()) return;
    // A frame later: right away the native view could still hold the old
    // size, stopping short of the end (phone check 2026-12-14).
    const id = requestAnimationFrame(() =>
      ref.current?.scrollToEnd({ animated: false }),
    );
    return () => cancelAnimationFrame(id);
  }, [keyboardEnd, ref, box, content]);
  useEffect(() => {
    if (!keyboardEnd) return;
    const sub = Keyboard.addListener("keyboardDidShow", () =>
      ref.current?.scrollToEnd({ animated: false }),
    );
    return () => sub.remove();
  }, [keyboardEnd, ref]);
  // While such a page holds the keyboard up it sits at its end, so no fade:
  // the scroll event alone left the fade stale on the phone, fading the
  // error line out (phone check 2026-12-14).
  const kbUp = useKeyboardUp();
  const pinned = keyboardEnd && kbUp;
  const [y, setY] = useState(0);
  const more = !pinned && content - box - y > END_SLACK;
  // Scrolled down: the top fades under the progress bar, so the title is
  // not cut by a hard edge (phone walk 2026-12-26, Fødselsdag and Mat).
  const [below, setBelow] = useState(false);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const off = e.nativeEvent.contentOffset.y;
    yNow.current = off;
    // Re-render only when a fade's state flips, not on every frame.
    if (off > END_SLACK !== below) setBelow(off > END_SLACK);
    const atEnd = content - box - off <= END_SLACK;
    if (atEnd === !more) return;
    setY(off);
  };
  return (
    <View className="flex-1">
      <ScrollView
        ref={ref}
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          // The footer's message line just appeared: scroll by the room it
          // took. Only then: keyboard frames shrink the view too.
          if (footerMsg && !msgShown.current && boxBefore.current > h) {
            ref.current?.scrollTo({
              y: yNow.current + (boxBefore.current - h),
              animated: false,
            });
          }
          msgShown.current = footerMsg;
          boxBefore.current = h;
          setBox(h);
        }}
        onContentSizeChange={(_, h) => setContent(h)}
        onScroll={onScroll}
        scrollEventThrottle={64}
      >
        {children}
      </ScrollView>
      {below && c.background ? (
        <LinearGradient
          pointerEvents="none"
          colors={[c.background, `${c.background}00`] as const}
          style={[
            StyleSheet.absoluteFill,
            { bottom: undefined, height: TOP_FADE_H },
          ]}
        />
      ) : null}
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
