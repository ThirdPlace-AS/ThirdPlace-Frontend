import { TitleBlock } from "@/components/ui/Header";

// Large title + subtitle with an optional back button — the design-system
// <TitleBlock>. Kept for existing call sites (auth screens).
export function ScreenHeader({
  title,
  subtitle,
  showBack = false,
  onBack,
}: {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
}) {
  return (
    <TitleBlock
      title={title}
      subtitle={subtitle}
      back={showBack}
      {...(onBack ? { onBack } : {})}
    />
  );
}
