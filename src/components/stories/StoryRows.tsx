import { router, type Href } from "expo-router";
import { useMemo } from "react";
import { ScrollView, View } from "react-native";

import { Divider, Section } from "@/components/ui";
import { libThumb } from "@/fixtures/images";
import { useFollowing } from "@/lib/following";
import { useMyGroupIds } from "@/lib/groupMembership";
import { useCanPostAs } from "@/lib/storyAccounts";
import { photoSource, useMyProfile } from "@/lib/myProfile";
import {
  highlightsOf,
  liveStoriesAt,
  liveStoriesOf,
  ME,
  ringOf,
  storiesOfHighlight,
  storyOwner,
  storyRowGroups,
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

/** Ny historie; `as` starts «Del som» on a page you run. */
export function openComposer(as?: string) {
  router.push(
    (as ? `/stories/new?as=${encodeURIComponent(as)}` : "/stories/new") as Href,
  );
}

const ROW = { gap: 4, paddingHorizontal: gutterPx - 4 } as const;
const EDGE = { marginHorizontal: -gutterPx } as const;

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
// Then the groups you are in (2026-12-19: groups post stories too).
export function ChatStoryRow() {
  const state = useStoriesState();
  const following = useFollowing();
  const groupIds = useMyGroupIds();
  const me = useMyProfile();
  const rows = useMemo(
    () => storyRowPeople(state, following),
    [state, following],
  );
  const groupRows = useMemo(
    () => storyRowGroups(state, groupIds),
    [state, groupIds],
  );
  const mine = useMemo(() => liveStoriesOf(state, ME), [state]);
  const queue = [
    ...rows.map((r) => r.person.id),
    ...groupRows.map((r) => r.ownerId),
  ];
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
        onAdd={() => openComposer()}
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
      {groupRows.map(({ ownerId, ring }) => {
        const owner = storyOwner(ownerId);
        return owner ? (
          <StoryCircle
            key={ownerId}
            name={owner.name}
            source={owner.photo}
            ring={ring}
            label={owner.name}
            onPress={() => openStories(ownerId, { queue })}
          />
        ) : null;
      })}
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
    // 12 under the heading, as Arrangerer below it (DESIGN_SYSTEM.md
    // "Spacing": a heading and its block).
    // The rail bleeds to the screen edges under the gutter.
    <View className="px-gutter">
      <Section title="Høydepunkter">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={EDGE}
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
      </Section>
    </View>
  );
}

// Øyeblikk herfra (user 2026-12-18: «On places and experiences»): the
// stories people posted with this place or experience tagged, one circle
// per person, while they are up. A business or an organisation posts as
// its place, and a group as itself (2026-12-19): `ownerId` puts their own
// circle first, playing all their stories, tagged here or not. Nothing
// shows without any.
export function MomentsRow({
  tag,
  ownerId,
  title = "Øyeblikk herfra",
  divider = true,
  size = "large",
}: {
  tag?: StoryTag;
  /** The page's own stories (`placeOwner` / `groupOwner`). */
  ownerId?: string;
  title?: string;
  /** A line above, as the place and experience pages' sections. */
  divider?: boolean;
  /** The page's section size (the group page: "medium"). */
  size?: "medium" | "large";
}) {
  const state = useStoriesState();
  const me = useMyProfile();
  const key = tag ? `${tag.kind}:${tag.id}` : undefined;
  // The page's own + circle for whoever runs it (2026-12-19), shown even
  // before there is a story.
  const canPost = useCanPostAs(ownerId);
  const own = ownerId ? liveStoriesOf(state, ownerId) : [];
  const tagged = tag ? liveStoriesAt(state, tag) : [];
  const stories = [...own, ...tagged.filter((s) => s.ownerId !== ownerId)];
  if (stories.length === 0 && !canPost) return null;
  const ownInfo = canPost && ownerId ? storyOwner(ownerId) : undefined;
  const owners = [...new Set(stories.map((s) => s.ownerId))];
  // Inside the page's own padding, as its other sections.
  return (
    <>
      {divider ? <Divider /> : null}
      <Section size={size} title={title}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 4 }}
        >
          {ownInfo && ownerId && own.length === 0 ? (
            <StoryCircle
              name={ownInfo.name}
              source={ownInfo.photo}
              ring="none"
              label={ownInfo.name}
              hint="Lag en ny historie"
              onPress={() => openComposer(ownerId)}
              add
            />
          ) : null}
          {owners.map((owner) => {
            const theirs = stories
              .filter((s) => s.ownerId === owner)
              .sort((a, b) => a.postedAt - b.postedAt);
            const info = owner === ME ? undefined : storyOwner(owner);
            const name = owner === ME ? me.name : (info?.name ?? "");
            return (
              <StoryCircle
                key={owner}
                name={name}
                source={owner === ME ? photoSource(me.avatar) : info?.photo}
                ring={ringOf(theirs, state.seen)}
                label={
                  owner === ME
                    ? "Din historie"
                    : info?.kind === "person"
                      ? firstName(name)
                      : name
                }
                onPress={() =>
                  owner === ownerId || !key
                    ? openStories(owner)
                    : openStories(key, { start: theirs[0]?.id })
                }
                add={canPost && owner === ownerId}
                onAdd={
                  canPost && owner === ownerId
                    ? () => openComposer(owner)
                    : undefined
                }
              />
            );
          })}
        </ScrollView>
      </Section>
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
