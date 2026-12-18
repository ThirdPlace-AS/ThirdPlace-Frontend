import { router, type Href } from "expo-router";
import { useMemo } from "react";
import { ScrollView, View } from "react-native";

import { Text } from "@/components/ui";
import { personById } from "@/fixtures";
import { libThumb } from "@/fixtures/images";
import { useFollowing } from "@/lib/following";
import { photoSource, useMyProfile } from "@/lib/myProfile";
import {
  highlightsOf,
  liveStoriesAt,
  liveStoriesOf,
  ME,
  ringOf,
  storiesOfHighlight,
  storyRowPeople,
  useStoriesState,
  type Story,
  type StoryTag,
} from "@/lib/stories";
import { gutterPx } from "@/theme";

import { StoryCircle } from "./StoryRing";

/** Opens the viewer on a key (a person, `place:<id>`, `highlight:<id>`…). */
export function openStories(
  key: string,
  opts: { queue?: readonly string[]; start?: string } = {},
) {
  const q = new URLSearchParams();
  if (opts.queue && opts.queue.length > 1) q.set("queue", opts.queue.join(","));
  if (opts.start) q.set("start", opts.start);
  const rest = q.toString();
  router.push(
    `/stories/${encodeURIComponent(key)}${rest ? `?${rest}` : ""}` as Href,
  );
}

export function openComposer() {
  router.push("/stories/new" as Href);
}

const ROW = { gap: 4, paddingHorizontal: gutterPx - 4 } as const;

function firstName(name: string) {
  return name.split(" ")[0] ?? name;
}

/** A story's photo for a circle (a video has none to show). */
function storyThumb(s: Story | undefined) {
  return s?.media.kind === "photo" ? s.media.source : undefined;
}

// Øverst i Chat (user 2026-12-18: «Row on top of Chat tab», as Instagram's
// inbox and Snapchat's Stories): your own circle first, with a + to post,
// then the people you follow who have a story up, the ones you have not
// seen first. Their circles play one after another, as Instagram does.
export function ChatStoryRow() {
  const state = useStoriesState();
  const following = useFollowing();
  const me = useMyProfile();
  const rows = useMemo(
    () => storyRowPeople(state, following),
    [state, following],
  );
  const mine = useMemo(() => liveStoriesOf(state, ME), [state]);
  const queue = rows.map((r) => r.person.id);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={ROW}
      accessibilityLabel="Historier"
    >
      <StoryCircle
        name={me.name}
        source={photoSource(me.avatar)}
        ring={ringOf(mine, state.seen)}
        label="Din historie"
        hint={mine.length > 0 ? undefined : "Lag en ny historie"}
        onPress={() => (mine.length > 0 ? openStories(ME) : openComposer())}
        add
        onAdd={openComposer}
      />
      {rows.map(({ person, ring }) => (
        <StoryCircle
          key={person.id}
          name={person.name}
          source={libThumb(person.avatar)}
          ring={ring}
          label={firstName(person.name)}
          onPress={() => openStories(person.id, { queue })}
        />
      ))}
    </ScrollView>
  );
}

// Høydepunkter under a person's bio (user 2026-12-18: «24 h, highlights
// keep»): the stories they pinned, one circle per highlight, as on
// Instagram. Nothing shows when there are none.
export function HighlightsRow({
  ownerId,
  preview,
}: {
  ownerId: string;
  /** Circles without links (Rediger profil's Forhåndsvis). */
  preview?: boolean;
}) {
  const state = useStoriesState();
  const list = highlightsOf(state, ownerId);
  if (list.length === 0) return null;
  return (
    <View className="gap-2">
      <Text
        variant="label"
        weight="semibold"
        accessibilityRole="header"
        className="px-gutter"
      >
        Høydepunkter
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={ROW}
      >
        {list.map((h) => (
          <StoryCircle
            key={h.id}
            name={h.title}
            source={storyThumb(storiesOfHighlight(state, h.id)[0])}
            ring="seen"
            label={h.title}
            onPress={
              preview ? () => {} : () => openStories(`highlight:${h.id}`)
            }
          />
        ))}
      </ScrollView>
    </View>
  );
}

// Øyeblikk herfra (user 2026-12-18: «On places and experiences»): the
// stories people posted with this place or experience tagged, one circle
// per person, while they are up. Nothing shows without any.
export function MomentsRow({ tag }: { tag: StoryTag }) {
  const state = useStoriesState();
  const me = useMyProfile();
  const key = `${tag.kind}:${tag.id}`;
  const stories = liveStoriesAt(state, tag);
  if (stories.length === 0) return null;
  const owners = [...new Set(stories.map((s) => s.ownerId))];
  // Inside the page's own padding, as its other sections.
  return (
    <>
      <View className="h-px bg-line" />
      <View className="gap-3">
        <Text variant="h1" accessibilityRole="header">
          Øyeblikk herfra
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 4 }}
        >
          {owners.map((owner) => {
            const theirs = stories
              .filter((s) => s.ownerId === owner)
              .sort((a, b) => a.postedAt - b.postedAt);
            const person = owner === ME ? undefined : personById(owner);
            const name = owner === ME ? me.name : (person?.name ?? "");
            return (
              <StoryCircle
                key={owner}
                name={name}
                source={
                  owner === ME
                    ? photoSource(me.avatar)
                    : person
                      ? libThumb(person.avatar)
                      : undefined
                }
                ring={ringOf(theirs, state.seen)}
                label={owner === ME ? "Din historie" : firstName(name)}
                onPress={() => openStories(key, { start: theirs[0]?.id })}
              />
            );
          })}
        </ScrollView>
      </View>
    </>
  );
}

/** What a person page's body needs for stories: the photo's ring, the
 *  press that plays them and the highlights row. */
export function useProfileStories(ownerId: string, preview = false) {
  const state = useStoriesState();
  const live = liveStoriesOf(state, ownerId);
  const ring = preview ? "none" : ringOf(live, state.seen);
  return {
    ring,
    onAvatarPress: live.length > 0 ? () => openStories(ownerId) : undefined,
    highlights: <HighlightsRow ownerId={ownerId} preview={preview} />,
  } as const;
}
