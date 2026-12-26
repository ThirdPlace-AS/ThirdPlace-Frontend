// Avatar (docs/design/DESIGN_SYSTEM.md §4) — photo or initials in a circle,
// token sizes only. `name` gives the accessible label and the initials fallback.
import { Image, type ImageProps } from "expo-image";
import { useState } from "react";

import { imagePreview, smallImage } from "@/fixtures/images";
import { View } from "react-native";

import { Icon, type IconName } from "./Icon";
import { Text, TextScaleCap } from "./Text";
import {
  avatarClass,
  avatarIcon,
  avatarPx,
  avatarText,
  type AvatarSize,
} from "./base/avatar";

export type { AvatarSize };

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

export function Avatar({
  name,
  initials,
  source,
  icon,
  size = "md",
  decorative = false,
}: {
  /** Person/place name: accessible label + initials fallback. */
  name?: string;
  /** Explicit initials (overrides the ones derived from `name`). */
  initials?: string;
  source?: ImageProps["source"];
  /** Glyph instead of initials (a place or experience chat), same size. */
  icon?: IconName;
  size?: AvatarSize;
  /** Hide from screen readers when the name is already read next to it. */
  decorative?: boolean;
}) {
  const px = avatarPx[size];
  // A photo that fails falls back to the initials or glyph (state audit
  // 2026-12-26: a failed load left an empty circle); a new source tries again.
  const [failedSource, setFailedSource] = useState<unknown>(null);
  const showPhoto = !!source && failedSource !== source;
  const a11y = decorative
    ? {
        accessible: false,
        importantForAccessibility: "no-hide-descendants" as const,
      }
    : {
        accessible: true,
        accessibilityRole: "image" as const,
        accessibilityLabel: name,
      };
  return (
    <View {...a11y} className={avatarClass} style={{ width: px, height: px }}>
      {showPhoto ? (
        <Image
          // Avatars are small: the ≤256 px portrait file, blurred preview first.
          source={smallImage(source)}
          placeholder={imagePreview(source)}
          placeholderContentFit="cover"
          cachePolicy="memory-disk"
          contentFit="cover"
          // Faces sit in the upper part of portrait photos; a centred crop
          // of a full-body shot shrank the face to a dot.
          contentPosition="top"
          transition={150}
          style={{ width: px, height: px }}
          onError={() => setFailedSource(source)}
        />
      ) : icon ? (
        <Icon name={icon} size={avatarIcon[size]} tone="ink" />
      ) : (
        // The circle keeps its size at any text size, so its initials do
        // too: at the phone's font size 1.3 the tab bar's «TW» broke onto
        // two lines and out of the circle (phone walk 2026-12-20). The name
        // is read beside the photo or as its label.
        <TextScaleCap.Provider value={1}>
          <Text variant={avatarText[size]} weight="semibold" numberOfLines={1}>
            {initials ?? (name ? initialsOf(name) : "")}
          </Text>
        </TextScaleCap.Provider>
      )}
    </View>
  );
}
