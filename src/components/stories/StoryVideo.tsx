import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";

import { canPlayVideo } from "@/lib/photoPicker";

// A story's video (user 2026-12-18): full screen, no controls, sound on,
// played once; the viewer's bar follows its length. expo-video is loaded
// lazily and guarded like the photo picker: a dev client built before it
// has no native side, and then the story shows a dark frame (the viewer
// moves on after the photo time) instead of crashing.
type VideoModule = typeof import("expo-video");
/** A photo story's time, for a video that cannot play. */
const FALLBACK_SECONDS = 5;
let mod: VideoModule | null | undefined;

function loadVideo(): VideoModule | null {
  if (mod !== undefined) return mod;
  if (!canPlayVideo()) return (mod = null);
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require("expo-video") as VideoModule;
  } catch {
    mod = null;
  }
  return mod;
}

export function StoryVideo(props: {
  uri: string;
  paused: boolean;
  /** The composer's preview plays without sound (review Chat #12). */
  muted?: boolean;
  /** Called once with the video's length in seconds. */
  onDuration: (seconds: number) => void;
  onEnd: () => void;
}) {
  const m = loadVideo();
  if (!m) return <View className="flex-1 bg-scrim" />;
  return <Player m={m} {...props} />;
}

function Player({
  m,
  uri,
  paused,
  muted = false,
  onDuration,
  onEnd,
}: {
  m: VideoModule;
  uri: string;
  paused: boolean;
  muted?: boolean;
  onDuration: (seconds: number) => void;
  onEnd: () => void;
}) {
  const player = m.useVideoPlayer(uri, (p) => {
    p.loop = false;
    p.muted = muted;
    p.play();
  });
  // The latest callbacks, without re-adding listeners on every render.
  const cb = useRef({ onDuration, onEnd });
  useEffect(() => {
    cb.current = { onDuration, onEnd };
  });

  useEffect(() => {
    const load = player.addListener("sourceLoad", (e) => {
      if (e.duration > 0) cb.current.onDuration(e.duration);
    });
    const end = player.addListener("playToEnd", () => cb.current.onEnd());
    // A video that fails runs a photo's time instead of holding the bar
    // (review 2026-12-19, Chat #6).
    const status = player.addListener("statusChange", (e) => {
      if (e.status === "error") cb.current.onDuration(FALLBACK_SECONDS);
    });
    // The source can load before the listener is added: read it once.
    if (player.duration > 0) cb.current.onDuration(player.duration);
    return () => {
      load.remove();
      end.remove();
      status.remove();
    };
  }, [player]);

  useEffect(() => {
    if (paused) player.pause();
    else player.play();
  }, [paused, player]);

  return (
    <m.VideoView
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      nativeControls={false}
      accessible={false}
    />
  );
}
