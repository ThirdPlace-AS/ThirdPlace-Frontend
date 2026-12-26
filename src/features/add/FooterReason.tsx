// The one line under a footer's button that says why it can't go on yet
// (design audit 2026-12-25: the Add wizard, business onboarding and the
// collab forms drew it three ways). DESIGN_SYSTEM.md §4 "Disabled": a
// one-line reason under the button. Muted while it is only a hint, danger
// (and read out) once the person has tried.
import { Text } from "@/components/ui";

export function FooterReason({
  text,
  error = false,
}: {
  text: string;
  /** After a press that could not go on: danger, announced politely. */
  error?: boolean;
}) {
  return (
    <Text
      variant="caption"
      tone={error ? "danger" : "muted"}
      className="text-center"
      accessibilityLiveRegion={error ? "polite" : undefined}
    >
      {text}
    </Text>
  );
}
