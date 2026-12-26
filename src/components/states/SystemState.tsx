// One system page (review 2026-11-18 PR-05): offline, error, maintenance,
// update and "Fant ikke siden" share one layout and one voice. A back arrow
// (to the map when there is no history), the illustration from the set (or an
// icon disc), an h1, one line on what still works, one ink action and an
// optional text action. No screen promises a time or a cause (CLAUDE.md
// governance). The crash screen copies this layout by hand: it replaces the
// root layout, so it has none of these providers.
import { ScrollView, View } from "react-native";

import {
  Illustration,
  type IllustrationName,
} from "@/components/illustrations/Illustration";
import {
  BACK_ICON,
  Button,
  Icon,
  IconButton,
  IconDisc,
  Screen,
  Text,
  type IconName,
} from "@/components/ui";
import { goBackOr } from "@/lib/navigation";

export type SystemAction = {
  label: string;
  onPress: () => void;
  loading?: boolean;
};

export function SystemState({
  art,
  icon = "help-circle-outline",
  title,
  body,
  action,
  secondary,
  back,
}: {
  /** The illustration (offline, error, maintenance, update); else `icon`. */
  art?: IllustrationName;
  icon?: IconName;
  title: string;
  /** One line: what still works, or what to do. */
  body: string;
  action?: SystemAction;
  /** A quieter way out, drawn as a text button. */
  secondary?: SystemAction;
  /** Show the back arrow (default true; it goes to the map with no history). */
  back?: boolean;
}) {
  // Always on unless asked off: router.canGoBack() read during the first
  // render of a deep-linked page said false although system back went to the
  // map (phone check 0521). goBackOr() covers a cold link.
  const showBack = back ?? true;
  return (
    <Screen edges={["top", "bottom"]}>
      <View className="h-12 flex-row items-center px-2">
        {showBack ? (
          <IconButton
            icon={BACK_ICON}
            label="Tilbake"
            onPress={() => goBackOr()}
          />
        ) : null}
      </View>
      <ScrollView contentContainerClassName="flex-grow items-center justify-center gap-6 px-gutter pb-12">
        {art ? (
          <Illustration name={art} width={240} />
        ) : (
          <IconDisc size="xl">
            <Icon name={icon} size="2xl" tone="ink" />
          </IconDisc>
        )}
        <View className="max-w-sm items-center gap-2">
          <Text variant="h1" className="text-center" accessibilityRole="header">
            {title}
          </Text>
          <Text variant="body" tone="muted" className="text-center">
            {body}
          </Text>
        </View>
        {action || secondary ? (
          // Full width inside the gutter, as the suspended page and the
          // crash screen (design audit 2026-12-25: max-w-sm left ~37 px
          // sides here, 16 there).
          <View className="w-full gap-2">
            {action ? (
              <Button
                label={action.label}
                variant="ink"
                fullWidth
                loading={action.loading}
                onPress={action.onPress}
              />
            ) : null}
            {secondary ? (
              <Button
                label={secondary.label}
                variant="ghost"
                fullWidth
                loading={secondary.loading}
                onPress={secondary.onPress}
              />
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
