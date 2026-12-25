// A row's quick actions behind a swipe to the left (HIG review CREATE-19,
// 0561): the Chat tab's chats and Varsler's rows share one look (design
// audit 2026-12-25: two styles had grown apart): rounded tiles 72 wide, 8
// apart, an icon over a short word, a destructive one on red. One row open
// at a time through `onOpen`. The tiles are hidden from screen readers: the
// row's own button offers the same actions ("Flere valg", "Slett").
import { useRef, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";

import { Icon, Text, type IconName } from "@/components/ui";
import { gutterPx } from "@/theme";

const ACTION_W = 72;
// Plain styles: NativeWind drops a negative gutter margin (-mx-gutter).
const BLEED = { marginHorizontal: -gutterPx };
const INSET = { paddingHorizontal: gutterPx };

export type SwipeAction = {
  /** What a screen reader says ("Fest øverst"). */
  label: string;
  /** The word under the icon ("Fest"). */
  short: string;
  icon: IconName;
  onPress: () => void;
  /** Takes something away: a red tile. */
  danger?: boolean;
  /** Leave the row open (a menu that closes it when it is done). */
  keepOpen?: boolean;
};

export function SwipeActionsRow({
  actions,
  onOpen,
  bleed = false,
  children,
}: {
  actions: readonly SwipeAction[];
  onOpen: (row: SwipeableMethods) => void;
  /** Inside a gutter-padded list: the swipe area runs to the screen edges
   *  and the row keeps the gutter inside it, so the row slides out past the
   *  left edge and the tiles end at the right one, not clipped at the
   *  gutter (design audit 2026-12-25, Varsler). */
  bleed?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<SwipeableMethods>(null);
  return (
    <ReanimatedSwipeable
      ref={ref}
      containerStyle={bleed ? BLEED : undefined}
      friction={1.5}
      rightThreshold={ACTION_W / 2}
      overshootRight={false}
      onSwipeableWillOpen={() => {
        if (ref.current) onOpen(ref.current);
      }}
      renderRightActions={() => (
        <View
          className={bleed ? "flex-row gap-2 px-2" : "flex-row gap-2 pl-2"}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {actions.map((a) => (
            <Pressable
              key={a.label}
              accessibilityRole="button"
              accessibilityLabel={a.label}
              onPress={() => {
                if (!a.keepOpen) ref.current?.close();
                a.onPress();
              }}
              className={`items-center justify-center gap-1 rounded-md ${
                a.danger ? "bg-danger" : "bg-surfaceMuted"
              }`}
              style={{ width: ACTION_W }}
            >
              <Icon
                name={a.icon}
                size="md"
                tone={a.danger ? "onEmber" : "ink"}
              />
              <Text
                variant="caption"
                weight="semibold"
                tone={a.danger ? "onEmber" : undefined}
                numberOfLines={1}
              >
                {a.short}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    >
      <View className="bg-background" style={bleed ? INSET : undefined}>
        {children}
      </View>
    </ReanimatedSwipeable>
  );
}
