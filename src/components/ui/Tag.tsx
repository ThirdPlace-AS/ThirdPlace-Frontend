// Tag (docs/design/DESIGN_SYSTEM.md §4): a small read-only label in a row
// of facts about a place or a listing ("Kafé", "Gamle Oslo", "Uteservering",
// "✓ Verifisert"). Not pressable and not a status: a tappable choice is a
// `Chip`, a state ("Ventende", "Live") a `Badge`. The place page's chip look
// (0614): a grey tile with radius sm and caption text, so it never reads as
// a button (fix-all 2026-12-25: listing and place tags had two looks).
// Put tags in a `flex-row flex-wrap gap-2` row; the row, not each tag,
// gives a screen reader the list when it should be read as one.
import { View } from "react-native";

import { Icon, type IconName } from "./Icon";
import { Text } from "./Text";

export type TagTone = "neutral" | "success";

// Literal class names so Tailwind generates them.
const SHELL: Record<TagTone, string> = {
  neutral: "bg-surfaceMuted",
  success: "bg-success/15",
};

export function Tag({
  label,
  icon,
  tone = "neutral",
}: {
  label: string;
  /** A small glyph before the label (the verified mark's check). */
  icon?: IconName;
  /** "success" for a confirmed fact (Verifisert). */
  tone?: TagTone;
}) {
  const success = tone === "success";
  return (
    <View
      className={`flex-row items-center gap-1 rounded-sm px-2 py-1 ${SHELL[tone]}`}
    >
      {icon ? (
        <Icon
          name={icon}
          size="sm"
          tone={success ? "success" : "muted"}
          followText
        />
      ) : null}
      <Text
        variant="caption"
        weight={success ? "semibold" : "medium"}
        tone={success ? "success" : "muted"}
      >
        {label}
      </Text>
    </View>
  );
}
