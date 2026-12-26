// Photo with the loading rule (DESIGN_SYSTEM §4): a pulsing skeleton behind
// the image until it has loaded; if that takes more than 2 s, a spinner
// instead. Drop-in for expo-image's <Image> where a photo can arrive late.
// If it fails, the loading ends and a muted «image off» glyph takes its place
// (state audit 2026-12-26: the spinner never ended on a failed load).
// Bundled photos paint their blurred 16 px preview at once, stay in memory
// once decoded, and `thumb` swaps in the ≤480 px file for small slots.
import { Image, type ImageProps } from "expo-image";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { imagePreview, smallImage } from "@/fixtures/images";
import { useLoadPhase } from "@/hooks/useLoadPhase";
import { useThemeColors } from "@/theme";

import { Icon } from "./Icon";
import { Skeleton } from "./Skeleton";

export function LoadingImage({
  style,
  onLoad,
  onError,
  thumb = false,
  ...props
}: ImageProps & {
  /** Small slot (rail card, thumbnail, row): load the ≤480 px file. */
  thumb?: boolean;
}) {
  const c = useThemeColors();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [source, setSource] = useState(props.source);
  // A new source starts loading again.
  if (props.source !== source) {
    setSource(props.source);
    setLoaded(false);
    setFailed(false);
  }
  // A bundled photo's blurred preview covers the whole frame from the first
  // paint, so a skeleton or spinner under it is never seen: skip both, with
  // their pulse loop, timer and the re-render on load (speed pass 0349).
  const preview = imagePreview(props.source);
  const phase = useLoadPhase(!loaded && !failed && !preview);
  return (
    <View style={[{ overflow: "hidden" }, style]}>
      {phase === "skeleton" ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Skeleton height={9999} rounded="sm" />
        </View>
      ) : phase === "loader" ? (
        <View
          style={StyleSheet.absoluteFill}
          className="items-center justify-center bg-surfaceMuted"
          pointerEvents="none"
          accessibilityLabel="Laster bilde"
        >
          <ActivityIndicator color={c.muted} />
        </View>
      ) : null}
      <Image
        cachePolicy="memory-disk"
        placeholder={preview}
        placeholderContentFit="cover"
        {...props}
        source={thumb ? smallImage(props.source) : props.source}
        style={StyleSheet.absoluteFill}
        onLoad={(e) => {
          if (!preview) setLoaded(true);
          onLoad?.(e);
        }}
        onError={(e) => {
          setFailed(true);
          onError?.(e);
        }}
      />
      {/* Above the image: a failed one may still paint its preview. */}
      {failed ? (
        <View
          style={StyleSheet.absoluteFill}
          className="items-center justify-center bg-surfaceMuted"
          accessible
          accessibilityRole="image"
          accessibilityLabel="Bildet kunne ikke vises"
        >
          <Icon name="image-outline" size="lg" tone="muted" />
        </View>
      ) : null}
    </View>
  );
}
