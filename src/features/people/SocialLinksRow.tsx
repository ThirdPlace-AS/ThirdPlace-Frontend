import { Linking, ScrollView, View } from "react-native";

import { Icon, Pressable, Text } from "@/components/ui";
import { socialEntries, type SocialLinks } from "@/lib/socialLinks";
import { gutterPx } from "@/theme";

// Someone's other profiles under their bio (user 2026-12-18, 0870), as
// Instagram's and TikTok's link pills: the network's logo and the @username,
// one tap opening the profile in its app or the browser. Scrolls sideways
// when there are more than fit; nothing shows when there are none.
export function SocialLinksRow({ links }: { links?: SocialLinks }) {
  const items = socialEntries(links);
  if (items.length === 0) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -gutterPx }}
      contentContainerStyle={{ paddingHorizontal: gutterPx, gap: 8 }}
      accessibilityLabel="Andre profiler"
    >
      {items.map((s) => (
        <Pressable
          key={s.key}
          accessibilityRole="link"
          accessibilityLabel={`${s.label}: @${s.handle}`}
          accessibilityHint={`Åpner ${s.label}`}
          onPress={() => void Linking.openURL(s.href).catch(() => {})}
          pressedScale={0.97}
          contentClassName="min-h-11 flex-row items-center gap-2 rounded-full border border-line bg-surface py-2 pl-2 pr-4"
        >
          <View className="h-7 w-7 items-center justify-center rounded-full bg-ink">
            <Icon name={s.icon} size="sm" tone="onInk" />
          </View>
          <Text variant="label" weight="semibold" numberOfLines={1}>
            @{s.handle}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
