import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import {
  router,
  useIsFocused,
  useLocalSearchParams,
  type Href,
} from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Reanimated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  BlockSheet,
  ItemActionsSheet,
  ReportSheet,
  type ItemAction,
} from "@/components/actions/ActionSheets";
import { StoryVideo } from "@/components/stories/StoryVideo";
import { showToast, showToastAfterSheet } from "@/components/Toast";
import {
  Avatar,
  Icon,
  IconButton,
  LINK_TARGET,
  Pressable,
  StatusBarStyle,
  Text,
} from "@/components/ui";
import { confirmToast } from "@/copy/confirm";
import { routeFor } from "@/lib/entityRoutes";
import { photoSource, publicName, useMyProfile } from "@/lib/myProfile";
import { goBackOr } from "@/lib/navigation";
import { useCanDeleteStory } from "@/lib/storyAccounts";
import { canPlayVideo } from "@/lib/photoPicker";
import { useScreenReader } from "@/hooks/useScreenReader";
import {
  deleteStory,
  getStoriesState,
  isPinned,
  unpinFromHighlights,
  markSeen,
  ME,
  postedAgo,
  startIndex,
  storiesForKey,
  storyOwner,
  tagLabel,
  timeLeft,
  useStoriesState,
  type Story,
} from "@/lib/stories";
import { media } from "@/theme/media";
import { motion } from "@/theme/motion";

import { HighlightSheet } from "./HighlightSheet";

/** How long a photo story shows. */
const PHOTO_MS = 5000;
/** Drag (dp) or downward speed (dp/s) that closes the viewer (as the photo
 *  viewer's). */
const CLOSE_DRAG = 120;
const CLOSE_FLICK = 900;
// A sideways swipe to the next or previous person: this far or this fast.
const SIDE_DRAG = 80;
const SIDE_FLICK = 700;
const HEAD = media.statusFadeNight;
const FOOT = [media.statusFadeNight[1], media.statusFadeNight[0]] as const;

// The story viewer (user 2026-12-18, as Instagram and Snapchat play them):
// full screen, a bar per story at the top that fills while it shows, a tap
// on the right goes on and on the left goes back, holding pauses (and the
// pause button does the same, so the gesture is never the only way), and ×
// closes, as does a swipe down (walk 2026-12-24: a swipe down counted as a
// tap and went on). A story's line sits over the photo; its place or experience is a
// chip that opens that page. Your own story says how long it still shows
// and can be pinned to a highlight or deleted. Opened from the Chat tab's
// row it carries on to the next person's stories (`queue`).
export default function StoryViewerScreen() {
  const params = useLocalSearchParams<{
    id: string;
    queue?: string;
    start?: string;
  }>();
  const queue = useMemo(
    () => (params.queue ? params.queue.split(",").filter(Boolean) : []),
    [params.queue],
  );
  const [key, setKey] = useState(params.id);
  // Back from someone's first story opens the person before at their last.
  const [atLast, setAtLast] = useState(false);

  const nextOwner = useCallback(() => {
    const state = getStoriesState();
    const from = queue.indexOf(key);
    const next = queue
      .slice(from + 1)
      .find((k) => storiesForKey(state, k).length > 0);
    if (from >= 0 && next) {
      setAtLast(false);
      setKey(next);
    } else goBackOr("/chat" as Href);
  }, [key, queue]);

  // The person before or after in the row (controls review 2026-12-24,
  // item 53): a sideways swipe, or a tap back on someone's first story.
  // Returns whether there was one to go to.
  const stepOwner = useCallback(
    (d: 1 | -1) => {
      const state = getStoriesState();
      const from = queue.indexOf(key);
      if (from < 0) return false;
      const rest =
        d > 0 ? queue.slice(from + 1) : queue.slice(0, from).reverse();
      const to = rest.find((k) => storiesForKey(state, k).length > 0);
      if (!to) return false;
      setAtLast(false);
      setKey(to);
      return true;
    },
    [key, queue],
  );
  const prevOwner = useCallback(() => {
    const went = stepOwner(-1);
    if (went) setAtLast(true);
    return went;
  }, [stepOwner]);
  const sideways = useCallback(
    (d: 1 | -1) => {
      stepOwner(d);
    },
    [stepOwner],
  );

  // Swipe down to close: the story follows the finger (a little smaller as
  // it goes); past CLOSE_DRAG or a quick flick it closes, otherwise it
  // springs back. Once the drag takes over, the taps underneath are
  // cancelled, so it never also goes to the next story.
  const { height } = useWindowDimensions();
  const drag = useSharedValue(0);
  const close = useCallback(() => goBackOr("/chat" as Href), []);
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY(16)
        .failOffsetX([-16, 16])
        .onUpdate((e) => {
          drag.set(Math.max(0, e.translationY));
        })
        .onEnd((e) => {
          if (e.translationY > CLOSE_DRAG || e.velocityY > CLOSE_FLICK) {
            runOnJS(close)();
          } else {
            drag.set(withTiming(0, { duration: motion.duration.fast }));
          }
        }),
    [close, drag],
  );
  // Sideways: the next person to the left, the one before to the right.
  const swipe = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-24, 24])
        .failOffsetY([-16, 16])
        .onEnd((e) => {
          if (e.translationX < -SIDE_DRAG || e.velocityX < -SIDE_FLICK)
            runOnJS(sideways)(1);
          else if (e.translationX > SIDE_DRAG || e.velocityX > SIDE_FLICK)
            runOnJS(sideways)(-1);
        }),
    [sideways],
  );
  const gestures = useMemo(() => Gesture.Race(pan, swipe), [pan, swipe]);
  const dragStyle = useAnimatedStyle(() => {
    const v = drag.get();
    return {
      flex: 1,
      transform: [
        { translateY: v },
        { scale: 1 - Math.min(v / height, 1) * 0.25 },
      ],
    };
  });

  return (
    <View className="flex-1 bg-scrim">
      <StatusBarStyle style="light" />
      <GestureDetector gesture={gestures}>
        <Reanimated.View style={dragStyle}>
          <Player
            key={key}
            ownerKey={key}
            start={key === params.id ? params.start : undefined}
            atLast={atLast}
            onDone={nextOwner}
            onBackFromFirst={prevOwner}
          />
        </Reanimated.View>
      </GestureDetector>
    </View>
  );
}

function Player({
  ownerKey,
  start,
  onDone,
  onBackFromFirst,
  atLast = false,
}: {
  /** Opens at the last story (back from the next person's first). */
  atLast?: boolean;
  /** Back on the first story: the person before, if any (else it starts
   *  over). */
  onBackFromFirst: () => boolean;
  ownerKey: string;
  /** A story to start at (a place's row opens at that person's first). */
  start?: string;
  onDone: () => void;
}) {
  const insets = useSafeAreaInsets();
  const state = useStoriesState();
  const focused = useIsFocused();
  const me = useMyProfile();
  // The list as it was when the viewer opened: marking stories seen or one
  // running out of time does not reshuffle it; a deleted one drops out.
  const [stories, setStories] = useState<Story[]>(() =>
    storiesForKey(getStoriesState(), ownerKey),
  );
  const [index, setIndex] = useState(() => {
    if (atLast && stories.length > 0) return stories.length - 1;
    const at = start ? stories.findIndex((s) => s.id === start) : -1;
    return at >= 0 ? at : startIndex(stories, getStoriesState().seen, ownerKey);
  });
  const [held, setHeld] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  // With TalkBack or VoiceOver on, stories wait to be played: five seconds
  // is too short to hear one (review 2026-12-19, Chat #8). Once, when it
  // turns on; the Pause button plays from there.
  const screenReader = useScreenReader();
  const [readerSeen, setReaderSeen] = useState(false);
  if (screenReader && !readerSeen) {
    setReaderSeen(true);
    setUserPaused(true);
  }
  const [sheet, setSheet] = useState<
    null | "menu" | "delete" | "pin" | "report" | "block"
  >(null);
  const story = stories[index];
  const paused = held || userPaused || sheet !== null || !focused;

  // ── Timing ────────────────────────────────────────────────────────────
  const [progress] = useState(() => new Animated.Value(0));
  // A video's bar waits for its length; a build without the player shows
  // the frame for a photo's time.
  const [videoMs, setVideoMs] = useState<{ id: string; ms: number } | null>(
    null,
  );
  const waitsForVideo = story?.media.kind === "video" && canPlayVideo();
  const duration = !waitsForVideo
    ? PHOTO_MS
    : videoMs && videoMs.id === story?.id
      ? videoMs.ms
      : null;
  // Bumped when the first story starts over, to run its bar again.
  const [restart, setRestart] = useState(0);
  // Each story moves on once, whether its bar or its video ends first.
  const doneFor = useRef<string | null>(null);

  const next = useCallback(() => {
    if (!story || doneFor.current === story.id) return;
    doneFor.current = story.id;
    if (index < stories.length - 1) setIndex(index + 1);
    else onDone();
  }, [index, onDone, stories.length, story]);

  const prev = useCallback(() => {
    if (index > 0) setIndex(index - 1);
    else if (!onBackFromFirst()) {
      // The first story of the first person starts over.
      doneFor.current = null;
      progress.setValue(0);
      setRestart((n) => n + 1);
    }
  }, [index, onBackFromFirst, progress]);

  useEffect(() => {
    if (!story) return;
    markSeen(story.id);
    doneFor.current = null;
    progress.setValue(0);
  }, [progress, story]);

  useEffect(() => {
    if (duration === null || paused) {
      progress.stopAnimation();
      return;
    }
    let anim: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    progress.stopAnimation((value) => {
      if (cancelled) return;
      anim = Animated.timing(progress, {
        toValue: 1,
        duration: Math.max(0, duration * (1 - value)),
        easing: Easing.linear,
        useNativeDriver: true,
      });
      anim.start(({ finished }) => {
        if (finished) next();
      });
    });
    return () => {
      cancelled = true;
      anim?.stop();
    };
  }, [duration, next, paused, progress, restart]);

  // A page story you may delete (2026-12-19: one you posted, or any of a
  // business you run or a group you made): you see its time left and Mer;
  // highlights stay personal.
  const runs = useCanDeleteStory(story);

  if (!story) {
    // Nothing (left) to show: every story ran out or was deleted.
    return <Empty onClose={onDone} top={insets.top} />;
  }

  // ── Who posted it ─────────────────────────────────────────────────────
  const pinned = isPinned(state, story.id);
  // A person, a business's or an organisation's place, or a group.
  const mine = story.ownerId === ME;
  const owner = mine ? undefined : storyOwner(story.ownerId);
  const ownerName = mine ? publicName(me) : (owner?.name ?? "");
  const ownerPhoto = mine ? photoSource(me.avatar) : owner?.photo;
  const tag = story.tag ? tagLabel(story.tag) : null;
  const tagHref = story.tag ? routeFor(story.tag) : null;
  // Mer (controls review 2026-12-24, items 26 and 59): your own stories pin
  // or unpin and delete; a page's you run delete; anyone else's report, and
  // a person's also block.
  const menuActions: ItemAction[] = [
    ...(mine
      ? [
          pinned
            ? {
                label: "Fjern fra høydepunkt",
                icon: "bookmark" as const,
                onPress: () => {
                  unpinFromHighlights(story.id);
                  showToastAfterSheet({
                    title: "Fjernet fra høydepunktet",
                    icon: "bookmark-outline",
                  });
                },
              }
            : {
                label: "Fest til høydepunkt",
                icon: "bookmark-outline" as const,
                afterClose: true,
                onPress: () => setSheet("pin"),
              },
        ]
      : []),
    ...(runs
      ? [
          {
            label: "Slett historien",
            icon: "trash-outline" as const,
            destructive: true,
            afterClose: true,
            onPress: () => setSheet("delete"),
          },
        ]
      : [
          {
            label: "Rapporter",
            icon: "flag-outline" as const,
            afterClose: true,
            onPress: () => setSheet("report"),
          },
          ...(owner?.kind === "person"
            ? [
                {
                  label: `Blokker ${ownerName}`,
                  icon: "ban-outline" as const,
                  destructive: true,
                  afterClose: true,
                  onPress: () => setSheet("block"),
                },
              ]
            : []),
        ]),
  ];

  return (
    <View className="flex-1">
      {/* The photo or video, edge to edge. */}
      {story.media.kind === "photo" ? (
        <Image
          source={story.media.source}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={0}
          accessible={false}
        />
      ) : (
        <StoryVideo
          key={story.id}
          uri={story.media.uri}
          paused={paused}
          onDuration={(s) => setVideoMs({ id: story.id, ms: s * 1000 })}
          onEnd={next}
        />
      )}
      <LinearGradient
        colors={HEAD}
        style={[styles.band, { top: 0, height: insets.top + 120 }]}
        pointerEvents="none"
      />
      <LinearGradient
        colors={FOOT}
        style={[styles.band, { bottom: 0, height: insets.bottom + 200 }]}
        pointerEvents="none"
      />

      {/* Tap left = back, right = on, hold = pause. Two plain buttons for a
          screen reader, which cannot hold. */}
      <View style={StyleSheet.absoluteFill} className="flex-row">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Forrige historie"
          onPress={prev}
          onLongPress={() => setHeld(true)}
          onPressOut={() => setHeld(false)}
          delayLongPress={180}
          feedback="none"
          className="w-1/3"
          contentClassName="flex-1"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Neste historie"
          onPress={next}
          onLongPress={() => setHeld(true)}
          onPressOut={() => setHeld(false)}
          delayLongPress={180}
          feedback="none"
          className="flex-1"
          contentClassName="flex-1"
        />
      </View>

      {/* Bars, owner and the buttons; hidden while held, as Instagram does. */}
      <View
        pointerEvents="box-none"
        className="gap-3 px-3"
        style={{ paddingTop: insets.top + 8, opacity: held ? 0 : 1 }}
      >
        <View
          className="flex-row gap-1"
          accessible
          accessibilityLabel={`Historie ${index + 1} av ${stories.length}`}
        >
          {stories.map((s, i) => (
            <View
              key={s.id}
              className="h-1 flex-1 overflow-hidden rounded-full bg-onMedia/40"
            >
              {i < index ? (
                <View className="h-1 w-full bg-onMedia" />
              ) : i === index ? (
                <Animated.View
                  style={[styles.fill, { transform: [{ scaleX: progress }] }]}
                />
              ) : null}
            </View>
          ))}
        </View>

        <View className="flex-row items-center gap-2">
          {/* Who posted it; someone else's opens their page (a person, a
              place or a group), as Instagram's header does. */}
          <Pressable
            accessibilityRole={owner ? "link" : undefined}
            accessibilityLabel={
              owner ? `${ownerName}, ${postedAgo(story.postedAt)}` : undefined
            }
            disabled={!owner}
            onPress={owner ? () => router.push(owner.href as Href) : undefined}
            feedback="none"
            className="flex-1"
            contentStyle={LINK_TARGET}
            contentClassName="flex-row items-center gap-2"
          >
            <Avatar
              name={mine ? me.name : ownerName}
              source={ownerPhoto}
              size="sm"
              decorative
            />
            <View className="flex-1 flex-row items-baseline gap-2">
              <Text
                variant="label"
                tone="onMedia"
                numberOfLines={1}
                className="shrink"
              >
                {mine ? "Din historie" : ownerName}
              </Text>
              <Text variant="caption" tone="onMedia">
                {postedAgo(story.postedAt)}
              </Text>
            </View>
          </Pressable>
          <IconButton
            icon={userPaused ? "play" : "pause"}
            label={userPaused ? "Spill av" : "Pause"}
            variant="media"
            onPress={() => setUserPaused((p) => !p)}
          />
          {/* Always there (item 26): your own and your pages' stories pin and
              delete; someone else's can be reported, a person blocked. */}
          <IconButton
            icon="ellipsis-horizontal"
            label="Mer"
            variant="media"
            onPress={() => setSheet("menu")}
          />
          <IconButton
            icon="close"
            label="Lukk"
            variant="media"
            onPress={() => goBackOr("/chat" as Href)}
          />
        </View>
      </View>

      {/* The line and the place, over the photo's lower part. */}
      <View
        pointerEvents="box-none"
        className="absolute inset-x-0 items-center gap-4 px-6"
        style={{ bottom: insets.bottom + 32, opacity: held ? 0 : 1 }}
      >
        {story.text ? (
          <View className="rounded-sm bg-scrim/45 px-3 py-2">
            <Text variant="title" tone="onMedia" className="text-center">
              {story.text}
            </Text>
          </View>
        ) : null}
        {tag && tagHref ? (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`${tag}, åpne siden`}
            onPress={() => router.push(tagHref)}
            // Dark glass over the photo, the same in light and dark mode
            // (a white chip took the theme's light ink in dark mode).
            contentClassName="min-h-target flex-row items-center gap-2 rounded-full border border-onMedia/25 bg-scrim/40 px-4 py-2"
          >
            <Icon
              name={story.tag?.kind === "place" ? "location" : "tp-experience"}
              size="sm"
              tone="onMedia"
            />
            <Text variant="label" tone="onMedia" numberOfLines={1}>
              {tag}
            </Text>
          </Pressable>
        ) : null}
        {runs ? (
          <View className="flex-row items-center gap-1">
            <Icon name="time-outline" size="sm" tone="onMedia" />
            <Text variant="caption" tone="onMedia">
              {isPinned(state, story.id)
                ? "Festet til et høydepunkt"
                : timeLeft(story.postedAt)}
            </Text>
          </View>
        ) : null}
      </View>

      {sheet === "menu" ? (
        <ItemActionsSheet
          title={mine ? "Din historie" : ownerName}
          onClose={() => setSheet(null)}
          actions={menuActions}
        />
      ) : null}
      {sheet === "delete" ? (
        <ItemActionsSheet
          title="Slette historien?"
          subtitle={
            mine ? "Den forsvinner også fra høydepunktene dine." : undefined
          }
          onClose={() => setSheet(null)}
          actions={[
            {
              label: "Slett historien",
              icon: "trash-outline",
              destructive: true,
              onPress: () => {
                deleteStory(story.id);
                showToast(confirmToast.storyDeleted);
                const rest = stories.filter((s) => s.id !== story.id);
                if (rest.length === 0) {
                  onDone();
                  return;
                }
                setStories(rest);
                setIndex(Math.min(index, rest.length - 1));
              },
            },
          ]}
        />
      ) : null}
      {sheet === "pin" ? (
        <HighlightSheet storyId={story.id} onClose={() => setSheet(null)} />
      ) : null}
      {sheet === "report" ? (
        <ReportSheet
          target={`historien fra ${ownerName}`}
          onClose={() => setSheet(null)}
        />
      ) : null}
      {sheet === "block" && owner?.kind === "person" ? (
        <BlockSheet
          name={ownerName}
          personId={owner.id}
          onClose={() => setSheet(null)}
        />
      ) : null}
    </View>
  );
}

function Empty({ onClose, top }: { onClose: () => void; top: number }) {
  return (
    <View
      className="flex-1 items-center justify-center gap-4 px-6"
      style={{ paddingTop: top }}
    >
      <Text variant="title" tone="onMedia" className="text-center">
        Ingen historier å vise nå
      </Text>
      <IconButton icon="close" label="Lukk" variant="media" onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  band: { position: "absolute", left: 0, right: 0 },
  fill: {
    height: 4,
    width: "100%",
    backgroundColor: media.onMedia,
    transformOrigin: "left",
  },
});
