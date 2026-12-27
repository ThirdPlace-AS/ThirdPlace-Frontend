import { router, useIsFocused, useSegments } from "expo-router";

import { Tabs, type BottomTabBarButtonProps } from "expo-router/js-tabs";
import { useEffect, useRef, useState } from "react";
import {
  type ColorValue,
  Keyboard,
  Pressable,
  useWindowDimensions,
} from "react-native";

import { AddTabIcon } from "@/components/AddTabIcon";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { Icon, type IconName } from "@/components/ui";
import { useUnreadChatCount } from "@/lib/chatReads";
import {
  openAccountSheet,
  useActiveBusinessAccount,
} from "@/components/AccountSwitcher";
import { markHintSeen } from "@/lib/hints";
import { TabFade } from "@/components/TabFade";
import { useAddFlowOpen } from "@/lib/addFlow";
import { usePageCovers, useSearchCovers } from "@/lib/pageCover";
import { ProfileTabIcon } from "@/components/ProfileTabIcon";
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

// Made once (user 2026-12-25, «optimize the bottom navs components»): the
// navigator draws every icon twice (open and closed, cross-faded), and the
// layout renders again on each keyboard, unread count or route change.
const MapIcon = icon("map-outline", "map");
const SwipeIcon = icon("albums-outline", "albums");
const ChatIcon = icon("chatbubbles-outline", "chatbubbles");
// TikTok's stacked button in our colours (founder 2026-11-08), the same open
// or not; on Sveip's black bar it takes the dark theme's look (white face).
const AddIcon = () => <AddTabIcon />;
const AddIconOnBlack = () => (
  <SchemeScope scheme="dark">
    <AddTabIcon />
  </SchemeScope>
);
// Its own component, so its hooks (guest mode, your photo, the active
// business) stay out of the navigator's icon slot, which calls it as a plain
// function.
const ProfileIcon = (p: { color: ColorValue; focused: boolean }) => (
  <ProfileTabIcon color={p.color} focused={p.focused} />
);

// The unread badge: 18 dp with a 2 dp ring in the bar's colour, so it reads
// as a mark on the icon's corner rather than a disc over it (Instagram's).
const BADGE = 18;
const BADGE_RING = 2;

const TAB_CENTRE = { justifyContent: "center" } as const;

type TabButtonProps = BottomTabBarButtonProps & {
  /** Out of the screen reader's tree (under the map's page or Søk). */
  covered: boolean;
  /** What the tab's long press does, as an accessibility action. */
  longPressLabel?: string;
};

// No grey press ripple on the tab icons (user 2026-11-26): the default
// button draws Android's borderless ripple; a core Pressable without it
// keeps the press, long press and accessibility props.
function TabButton({
  android_ripple: _ripple,
  pressOpacity: _opacity,
  hoverEffect: _hover,
  href: _href,
  ref: _ref,
  covered,
  longPressLabel,
  ...props
}: TabButtonProps) {
  const onLongPress = props.onLongPress;
  return (
    <Pressable
      {...props}
      // The navigator lays a tab out from its top, room left for the label
      // under the icon; with the labels gone the icons sat high and uneven
      // (user 2026-12-19, «The bottom navigation need realigning»). Centred,
      // every icon shares the bar's middle line.
      style={[props.style, TAB_CENTRE]}
      importantForAccessibility={
        covered ? "no-hide-descendants" : props.importantForAccessibility
      }
      accessibilityElementsHidden={covered || props.accessibilityElementsHidden}
      accessibilityActions={
        longPressLabel && onLongPress
          ? [{ name: "longpress", label: longPressLabel }]
          : props.accessibilityActions
      }
      onAccessibilityAction={
        longPressLabel && onLongPress
          ? (e) => {
              if (e.nativeEvent.actionName === "longpress")
                onLongPress(e as never);
            }
          : props.onAccessibilityAction
      }
    />
  );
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
  // Legg til's steps fill the screen without the bar, as Instagram's and
  // TikTok's create screens do (src/lib/addFlow.ts).
  const addFlowOpen = useAddFlowOpen();
  const barGone = addFlowOpen && segments.includes("add");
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
  // The business account Profil shows while it is active (B-08).
  const activeBusiness = useActiveBusinessAccount();
  // The tab badge is a fixed-size mark (react-navigation scales its text
  // with the phone but not its circle): divide the phone's scale back out.
  const { fontScale } = useWindowDimensions();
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
        // Instagram's bar (user 2026-12-19, «The bottom navigation need
        // updated», picked «Instagram style»): every icon in ink, the open
        // tab's glyph filled and the others outlined, so the shape, not a
        // colour, says which tab is open. Was Airbnb pink for the open tab
        // and grey for the rest (founder 2026-11-06).
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.ink,
        // Icons only (user 2026-12-18, 0870), as Instagram's bar: each tab's
        // title stays its screen-reader name. This also ends the labels that
        // grew with Android's font size (0844).
        tabBarShowLabel: false,
        // No grey press ripple on the tab icons (user 2026-11-26): the default
        // button draws Android's borderless ripple; a core Pressable without
        // it keeps the press, long press and accessibility props.
        tabBarButton: (props) => <TabButton {...props} covered={covered} />,
        tabBarStyle: {
          backgroundColor: onSwipe ? media.black : colors.surface,
          borderTopColor: onSwipe ? media.black : colors.line,
          opacity: barHidden ? 0 : 1,
          display: barGone ? "none" : "flex",
        },
      }}
    >
      <Tabs.Screen
        name="map"
        options={{
          title: "Kart",
          // Android names a tab only from its visible label, and the labels
          // are hidden (0870): every tab names itself for TalkBack (0938).
          tabBarAccessibilityLabel: "Kart",
          tabBarIcon: MapIcon,
        }}
      />
      <Tabs.Screen
        name="swipe"
        options={{
          title: "Sveip",
          tabBarAccessibilityLabel: "Sveip",
          // Ionicons' stacked cards, drawn like the other tabs' icons (user
          // 2026-11-26: the tilted custom glyph did not match them).
          tabBarIcon: SwipeIcon,
          // The page's black behind it, so it fades in from black, not from
          // the theme's background (0586).
          sceneStyle: { backgroundColor: media.black },
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: "Legg til",
          tabBarAccessibilityLabel: "Legg til",
          tabBarIcon: onSwipe ? AddIconOnBlack : AddIcon,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: "Chat",
          tabBarIcon: ChatIcon,
          tabBarBadge: unreadChats > 0 ? unreadChats : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.emberStrong,
            color: colors.onEmber,
            fontFamily: fontFamilyFor("semibold"),
            fontSize: 11 / Math.max(1, fontScale),
            height: BADGE,
            minWidth: BADGE,
            borderRadius: BADGE / 2,
            borderWidth: BADGE_RING,
            borderColor: onSwipe ? media.black : colors.surface,
            lineHeight: BADGE - BADGE_RING * 2,
            paddingHorizontal: 3,
            top: -5,
            end: -7,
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
          // The account the tab shows (B-08): its photo is the business's
          // while one is active, so its name is read with the tab's.
          tabBarAccessibilityLabel: activeBusiness
            ? `Profil, ${activeBusiness.title}`
            : "Profil",
          // The long press, named for the screen reader (controls review
          // 2026-12-24, item 125): TalkBack reads «dobbelttrykk og hold for å
          // Bytt konto», VoiceOver lists it under Handlinger.
          tabBarButton: (props) => (
            <TabButton
              {...props}
              covered={covered}
              longPressLabel="Bytt konto"
            />
          ),
          // Your own photo (user 2026-12-18, 0870); a guest's person glyph.
          tabBarIcon: ProfileIcon,
        }}
      />
    </Tabs>
  );
}
