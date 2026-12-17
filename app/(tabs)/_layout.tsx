import { router, useIsFocused, useSegments } from "expo-router";

import { Tabs } from "expo-router/js-tabs";
import { useEffect, useRef, useState } from "react";
import {
  type ColorValue,
  Keyboard,
  Platform,
  Pressable,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddTabIcon } from "@/components/AddTabIcon";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { Icon, type IconName } from "@/components/ui";
import { useUnreadChatCount } from "@/lib/chatReads";
import { openAccountSheet } from "@/components/AccountSwitcher";
import { markHintSeen } from "@/lib/hints";
import { TabFade } from "@/components/TabFade";
import { usePageCovers, useSearchCovers } from "@/lib/pageCover";
import { TAB_BAR_HEIGHT, TAB_LABEL_SIZE, tabBarGrowth } from "@/lib/tabBarSize";
import { media, palette, useThemeColors } from "@/theme";
import { SchemeScope } from "@/theme/ThemeRoot";
import { fontFamilyFor } from "@/theme/fonts";

// Outline when idle, filled when active — the usual iOS/Android tab convention.
function icon(idle: IconName, active: IconName) {
  const Comp = ({
    color,
    size,
    focused,
  }: {
    color: ColorValue;
    size: number;
    focused: boolean;
    // The navigator supplies the colour (ember active / muted idle); size is
    // the lg token (24), which is what the navigator asks for.
  }) => <Icon name={focused ? active : idle} color={String(color)} size="lg" />;
  Comp.displayName = `TabIcon(${idle})`;
  return Comp;
}

// The tab bar is always visible. It used to collapse as the map browse sheet
// reached full extent; that is gone — the sheet tops out within the screen
// scene (above the bar), so the bar simply stays put on every screen.
export default function TabsLayout() {
  const themeColors = useThemeColors();
  // On Sveip the bar is black, part of the dark deck (user 2026-11-25): the
  // page's own black (media.black, behind the deck) with the dark theme's
  // tints, whatever the app theme, so bar and page are one colour.
  const segments = useSegments() as string[];
  const onSwipe = segments.includes("swipe");
  // Under the map's full-screen page the buttons leave the screen reader's
  // tree, or TalkBack read the whole bar before the page (0580).
  const pageCovers = usePageCovers() && segments.includes("map");
  // False while a root-stack page (Søk, a transparent modal) is in front.
  const onTop = useIsFocused();
  // A keyboard that opened while a root-stack page was in front (Søk's) is
  // that page's: the bar does not hide for it. Back from Søk with its
  // keyboard still up, the tabs were on top again first, so the bar hid,
  // the map grew taller (browse sheet and map buttons moved) and all of it
  // jumped back as the keyboard closed (user 2026-11-29, 0604).
  const onTopRef = useRef(onTop);
  useEffect(() => {
    onTopRef.current = onTop;
  }, [onTop]);
  const [foreignKeyboard, setForeignKeyboard] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () =>
      setForeignKeyboard(!onTopRef.current),
    );
    const hide = Keyboard.addListener("keyboardDidHide", () =>
      setForeignKeyboard(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  // Under Søk (a transparent modal, 0590) the tabs stay drawn, and what
  // redrew there (the keyboard closing moved the map's browse sheet and the
  // bar, a tab tint changed) was drawn over the page: Chat, Profil and the
  // weather chip showed at its foot (user 2026-11-28, 0595). The scenes and
  // the bar go see-through once Søk has covered them and are back the
  // moment Søk closes.
  const barHidden = useSearchCovers();
  // Out of the screen reader's tree under the map's page (0580) and once
  // Søk covers the tabs (0617).
  const covered = pageCovers || barHidden;
  const colors = onSwipe ? palette.dark : themeColors;
  // Chats with unread messages (Phase 16, the WhatsApp / Instagram tab badge).
  const demoUnread = useUnreadChatCount();
  // A guest has no chats of their own (IJ2): no count on the tab.
  const { isGuest } = useGuestMode();
  const unreadChats = isGuest ? 0 : demoUnread;
  // Android's labels follow the phone's font size; the bar grows with them
  // or they ran off the screen at 1.3 (phone check, 0844).
  const { fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const growth = tabBarGrowth(Platform.OS, fontScale);
  return (
    <Tabs
      // System back returns to the tab you came from (0454), not to Kart
      // each time; on Kart with no history left it closes the app.
      backBehavior="history"
      // The tab you open fades in (0586, src/components/TabFade.tsx); the
      // navigator itself still switches at once.
      screenLayout={({ route, children }) => (
        <TabFade tab={route.name}>{children}</TabFade>
      )}
      screenOptions={{
        headerShown: false,
        // What shows behind a tab while it fades in: the theme's background,
        // or the navigator's light default flashed white in dark (0586).
        sceneStyle: {
          backgroundColor: themeColors.background,
          opacity: barHidden ? 0 : 1,
        },
        // The bar would ride on top of the keyboard (Add steps, chat search).
        // Only while the tabs are in front: under Søk (a transparent modal,
        // 0590) the bar came back over the page when its keyboard closed,
        // Chat and Profil drawn on top of it (user 2026-11-28, 0595).
        tabBarHideOnKeyboard: onTop && !foreignKeyboard,
        // Active tab icon + label in Airbnb pink #FF385C (founder 2026-11-06);
        // the filled glyph marks the active tab too, so colour isn't alone.
        tabBarActiveTintColor: colors.ember,
        tabBarInactiveTintColor: colors.muted,
        // 11 pt, the smallest label size HIG allows (HIG review NAV-09,
        // 0842; React Navigation's default is 10).
        tabBarLabelStyle: {
          fontFamily: fontFamilyFor("medium"),
          fontSize: TAB_LABEL_SIZE,
        },
        // No grey press ripple on the tab icons (user 2026-11-26): the default
        // button draws Android's borderless ripple; a core Pressable without
        // it keeps the press, long press and accessibility props.
        tabBarButton: ({
          android_ripple: _ripple,
          pressOpacity: _opacity,
          hoverEffect: _hover,
          href: _href,
          ref: _ref,
          ...props
        }) => (
          <Pressable
            {...props}
            importantForAccessibility={
              covered ? "no-hide-descendants" : props.importantForAccessibility
            }
            accessibilityElementsHidden={
              covered || props.accessibilityElementsHidden
            }
          />
        ),
        tabBarStyle: {
          backgroundColor: onSwipe ? media.black : colors.surface,
          borderTopColor: onSwipe ? media.black : colors.line,
          opacity: barHidden ? 0 : 1,
          // A height of its own replaces React Navigation's 49 + inset.
          ...(growth > 0
            ? { height: TAB_BAR_HEIGHT + insets.bottom + growth }
            : null),
        },
      }}
    >
      <Tabs.Screen
        name="map"
        options={{
          title: "Kart",
          tabBarIcon: icon("map-outline", "map"),
        }}
      />
      <Tabs.Screen
        name="swipe"
        options={{
          title: "Sveip",
          // Ionicons' stacked cards, drawn like the other tabs' icons (user
          // 2026-11-26: the tilted custom glyph did not match them).
          tabBarIcon: icon("albums-outline", "albums"),
          // The page's black behind it, so it fades in from black, not from
          // the theme's background (0586).
          sceneStyle: { backgroundColor: media.black },
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: "Legg til",
          // TikTok's stacked button in our colours (founder 2026-11-08); the
          // same look open or not, the label turns ember while open.
          // On Sveip's black bar it takes the dark theme's look (white face).
          tabBarIcon: () =>
            onSwipe ? (
              <SchemeScope scheme="dark">
                <AddTabIcon />
              </SchemeScope>
            ) : (
              <AddTabIcon />
            ),
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: "Chat",
          tabBarIcon: icon("chatbubbles-outline", "chatbubbles"),
          tabBarBadge: unreadChats > 0 ? unreadChats : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.emberStrong,
            color: colors.onEmber,
            fontFamily: fontFamilyFor("bold"),
            fontSize: 11,
          },
          tabBarAccessibilityLabel:
            unreadChats > 0
              ? `Chat, ${unreadChats} ${unreadChats === 1 ? "ulest samtale" : "uleste samtaler"}`
              : "Chat",
        }}
      />
      <Tabs.Screen
        name="profile"
        // PDF p27: a long press on Profil opens the account switcher, the
        // only way in (user 2026-11-26; PR-08's chip is gone). A guest gets
        // the switcher's lock and Logg inn.
        listeners={{
          tabLongPress: () => {
            markHintSeen("profileSwitch");
            if (isGuest) {
              router.push("/account-switch");
              return;
            }
            router.navigate("/profile");
            openAccountSheet();
          },
        }}
        options={{
          title: "Profil",
          tabBarIcon: icon("person-outline", "person"),
        }}
      />
    </Tabs>
  );
}
