import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";

import { canPlayVideo } from "@/lib/photoPicker";

// A story's video (user 2026-12-18): full screen, no controls, sound on,
// played once; the viewer's bar follows its length. expo-video is loaded
// lazily and guarded like the photo picker: a dev client built before it
// has no native side, and then the story shows a dark frame (the viewer
// moves on after the photo time) instead of crashing.
type VideoModule = typeof import("expo-video");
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
  onDuration,
  onEnd,
}: {
  m: VideoModule;
  uri: string;
  paused: boolean;
  onDuration: (seconds: number) => void;
  onEnd: () => void;
}) {
  const player = m.useVideoPlayer(uri, (p) => {
    p.loop = false;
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
    return () => {
      load.remove();
      end.remove();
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
