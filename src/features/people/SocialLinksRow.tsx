import { Linking } from "react-native";

import { IconButton, type IconButtonVariant } from "@/components/ui";
import { socialEntries, type SocialLinks } from "@/lib/socialLinks";

// Someone's other profiles (user 2026-12-18, 0870): small round buttons with
// only the network's logo, over the cover's bottom right (0871: «only show
// the icons, smaller, bottom right of the background cover»). One tap opens
// the profile in its app or the browser; the screen reader says the network
// and the @username. Nothing shows when there are none.
export function SocialLinksRow({
  links,
  variant = "media",
}: {
  links?: SocialLinks;
  /** `media` over a cover photo, `floating` over the plain band. */
  variant?: Extract<IconButtonVariant, "media" | "floating">;
}) {
  const items = socialEntries(links);
  if (items.length === 0) return null;
  return (
    <>
      {items.map((s) => (
        <IconButton
          key={s.key}
          icon={s.icon}
          label={`${s.label}: @${s.handle}`}
          variant={variant}
          // 28 px (user 2026-12-19: «Make the socials links smaller»); the
          // tap margin still reaches 48.
          size="xs"
          onPress={() => void Linking.openURL(s.href).catch(() => {})}
        />
      ))}
    </>
  );
}
