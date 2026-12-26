// Onboarding's one answer card (the prototype's .opt): a title, an optional
// muted line, the radio or square check on the right; picked = an ink frame
// (PickedRing) that does not move the content. Bruk's neighbours (Forbruk,
// Alkohol) and the profile questions (Mat, Tilrettelegging, Kjønn, Om deg)
// drew it twice with different heights and presses (design audit
// 2026-12-25); this is the profile pages' look, the more common one.
import type { ReactNode } from "react";
import { View } from "react-native";

import { cardClass, Pressable, Text } from "@/components/ui";
import { cn } from "@/lib/utils";

import { OnbMark, PickedRing } from "./marks";

export function OptRow({
  title,
  line,
  checked,
  multi = false,
  pill = false,
  onPress,
  children,
}: {
  title: string;
  line?: string;
  checked: boolean;
  /** A square check (several answers) in place of the radio. */
  multi?: boolean;
  /** Kjønn's pill with the title centred. */
  pill?: boolean;
  onPress: () => void;
  /** Extra content before the mark (Forbruk's «kr kr»). */
  children?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole={multi ? "checkbox" : "radio"}
      accessibilityState={{ checked }}
      accessibilityLabel={line ? `${title}. ${line}` : title}
      onPress={onPress}
      press="card"
      contentClassName={cn(
        cardClass,
        "flex-row items-center gap-4 px-4 py-3",
        pill && "rounded-full",
        checked && "border-ink",
      )}
      contentStyle={{ minHeight: pill ? 56 : 60 }}
    >
      <View className={cn("flex-1 gap-1", pill && "items-center")}>
        <Text variant={pill ? "body" : "title"} weight="semibold">
          {title}
        </Text>
        {line ? (
          <Text variant="label" weight="medium" tone="muted">
            {line}
          </Text>
        ) : null}
      </View>
      {children}
      <OnbMark checked={checked} square={multi} />
      <PickedRing on={checked} pill={pill} />
    </Pressable>
  );
}
