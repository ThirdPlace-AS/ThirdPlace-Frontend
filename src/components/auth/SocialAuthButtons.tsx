import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";

import { Icon, Text, Pressable as UIPressable } from "@/components/ui";
import { useTextScale } from "@/lib/a11yPrefs";

// "ELLER" divider + Google / Apple buttons (PDF p1), plus Facebook and
// TikTok (user 2026-11-30). Four buttons of one size, each the verb and then
// the provider's logo, no name (user 2026-12-24: logo not text, all the
// same size, «logg inn med» then the icon); two to a row, one column with
// Større tekst. The verb follows the screen ("Fortsett med" on register,
// "Logg inn med" on login); the screen-reader label names the provider. This replaces HIG
// review NAV-05 (0842: Apple wide with its whole title). Tapping continues
// the same way as the main button on that screen (BLOCKED_CONTRACT_GAP: no
// identity provider is wired). BLOCKED_CONTRACT_GAP (NAV-04): the system's
// own Apple button and the real flow come with the identity provider.
// Two to a row: half the row less half the 12 pt gap.
const HALF = { width: "47%", flexGrow: 1 } as const;
const PROVIDERS: {
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { name: "Apple", icon: "logo-apple" },
  { name: "Google", icon: "logo-google" },
  { name: "Facebook", icon: "logo-facebook" },
  { name: "TikTok", icon: "logo-tiktok" },
];

export function SocialAuthButtons({
  verb,
  onContinue,
}: {
  verb: string;
  onContinue: () => void;
  /** Kept for the callers; every screen gets the same grid. */
  grid?: boolean;
}) {
  const two = useTextScale() <= 1;
  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-3">
        <View className="h-px flex-1 bg-line" />
        <Text
          variant="caption"
          weight="semibold"
          tone="muted"
          className="tracking-widest"
        >
          ELLER
        </Text>
        <View className="h-px flex-1 bg-line" />
      </View>
      <View className={two ? "flex-row flex-wrap gap-3" : "gap-3"}>
        {PROVIDERS.map((p) => (
          <UIPressable
            key={p.name}
            accessibilityRole="button"
            accessibilityLabel={`${verb} ${p.name}`}
            onPress={onContinue}
            style={two ? HALF : undefined}
            // The buttons' own radius, as «Logg inn» above them (HIG review
            // PHONE-18: one rectangle and three pills read as two systems).
            contentClassName="min-h-target flex-row items-center justify-center gap-2 rounded-sm border border-line bg-surface px-2 py-3"
            press="control"
          >
            <Text variant="body" weight="medium" numberOfLines={1}>
              {verb}
            </Text>
            <Icon name={p.icon} size="md" tone="ink" />
          </UIPressable>
        ))}
      </View>
    </View>
  );
}
