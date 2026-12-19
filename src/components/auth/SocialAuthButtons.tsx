import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";

import { Icon, Text, Pressable as UIPressable } from "@/components/ui";
import { useTextScale } from "@/lib/a11yPrefs";

// "ELLER" divider + Google / Apple buttons (PDF p1), plus Facebook and
// TikTok (user 2026-11-30). `grid`: a 2×2 of short names, the verb only in
// the screen reader's label (onboarding v69 register, .socials; audit 0682);
// one column again with Større tekst. The verb follows the
// screen: "Fortsett med" on register, "Logg inn med" on login. Tapping
// continues the same way as the main button on that screen
// (BLOCKED_CONTRACT_GAP: no identity provider is wired).
// Apple first, and Apple and Google always with the whole phrase
// («Fortsett med Apple»), each on its own row (HIG review NAV-05, 0842:
// Sign in with Apple wants its full title and no less room than the
// others); Facebook and TikTok two to a row in the grid.
// BLOCKED_CONTRACT_GAP (NAV-04): the system's own Apple button and the real
// flow come with the identity provider.
// Two to a row: half the row less half the 12 pt gap.
const HALF = { width: "47%", flexGrow: 1 } as const;
const FULL = { width: "100%" } as const;

export function SocialAuthButtons({
  verb,
  onContinue,
  grid = false,
}: {
  verb: string;
  onContinue: () => void;
  grid?: boolean;
}) {
  const big = useTextScale() > 1;
  const two = grid && !big;
  const providers: {
    name: string;
    icon: keyof typeof Ionicons.glyphMap;
    /** A row of its own with the whole phrase, also in the grid. */
    wide?: boolean;
  }[] = [
    { name: "Apple", icon: "logo-apple", wide: true },
    { name: "Google", icon: "logo-google", wide: true },
    { name: "Facebook", icon: "logo-facebook" },
    { name: "TikTok", icon: "logo-tiktok" },
  ];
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
        {providers.map((p) => (
          <UIPressable
            key={p.name}
            accessibilityRole="button"
            accessibilityLabel={grid ? `${verb} ${p.name}` : undefined}
            onPress={onContinue}
            style={two ? (p.wide ? FULL : HALF) : undefined}
            // The buttons' own radius, as «Logg inn» above them (HIG review
            // PHONE-18: one rectangle and three pills read as two systems).
            contentClassName={`flex-row items-center justify-center gap-2 rounded-sm border border-line bg-surface ${grid ? "min-h-12 px-2 py-3" : "py-4"}`}
            pressedScale={0.99}
          >
            <Icon name={p.icon} size="md" tone="ink" />
            <Text variant="body" weight="medium" numberOfLines={1}>
              {grid && !p.wide ? p.name : `${verb} ${p.name}`}
            </Text>
          </UIPressable>
        ))}
      </View>
    </View>
  );
}
