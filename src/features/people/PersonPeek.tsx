// The floating profile card a long press on a person opens (see
// profilePeek.ts): their cover, photo, name, handle and part of town, the
// counts, the bio's first lines and up to three experiences they host,
// then Følg + Melding and Se profil. It grows out of the press point over
// a dimmed screen; a tap beside it, Android back or any action closes it.
// expo-blur is not installed, so the screen dims instead of blurring (a
// blur would need a native rebuild).
import { router, usePathname, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";

import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { SignInPrompt } from "@/components/SignInPrompt";
import {
  Avatar,
  Button,
  FollowButton,
  LoadingImage,
  Overlay,
  Pressable,
  Text,
} from "@/components/ui";
import { experiencesHostedBy, personById, type MockPerson } from "@/fixtures";
import { directChatFor } from "@/fixtures/created";
import { libImage } from "@/fixtures/images";
import { toggleFollow, useFollowing, usePersonCounts } from "@/lib/following";
import { viewer } from "@/lib/newAccount";
import { media } from "@/theme/media";

import { closePersonPeek, usePersonPeekId } from "./profilePeek";

const CARD_MAX = 400;
const COVER_H = 96;
const TILE_GAP = 4;
const SIGN_IN_DELAY_MS = 250;

export function PersonPeekHost() {
  const id = usePersonPeekId();
  // Keep the last person while the card shrinks away.
  const [shown, setShown] = useState(id);
  if (id && id !== shown) setShown(id);
  const [signIn, setSignIn] = useState<string | null>(null);
  const person = personById(shown ?? undefined);
  // A page opened under it (a deep link, a notification) closes the card:
  // it belongs to the screen it was opened on.
  const pathname = usePathname();
  useEffect(() => {
    closePersonPeek();
  }, [pathname]);
  const askSignIn = (what: string) => {
    closePersonPeek();
    // One Modal closes before the next opens (CLAUDE.md "Sheets").
    setTimeout(() => setSignIn(what), SIGN_IN_DELAY_MS);
  };
  return (
    <>
      <Overlay
        visible={id != null}
        onClose={closePersonPeek}
        enter="zoom"
        backdrop={media.scrim}
        accessibilityLabel={person ? `Profilen til ${person.name}` : undefined}
      >
        <View className="flex-1 items-center justify-center px-6">
          {/* The tap-to-close area is a sibling behind the card, never
              around it (no button inside a button). */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Lukk"
            onPress={closePersonPeek}
            feedback="none"
            style={StyleSheet.absoluteFill}
          />
          {person ? <PeekCard person={person} onSignIn={askSignIn} /> : null}
        </View>
      </Overlay>
      <SignInPrompt
        visible={signIn != null}
        action={signIn ?? ""}
        onClose={() => setSignIn(null)}
      />
    </>
  );
}

function PeekCard({
  person,
  onSignIn,
}: {
  person: MockPerson;
  onSignIn: (what: string) => void;
}) {
  const { width } = useWindowDimensions();
  const cardW = Math.min(width - 48, CARD_MAX);
  const { isGuest } = useGuestMode();
  const following = useFollowing().has(person.id);
  const counts = usePersonCounts(person.id);
  const hosted = experiencesHostedBy(person.id).slice(0, 3);
  const tile = Math.floor((cardW - 32 - 2 * TILE_GAP) / 3);
  const go = (href: string) => {
    closePersonPeek();
    router.push(href as Href);
  };
  return (
    <View
      testID="person-peek"
      className="overflow-hidden rounded-lg bg-surface"
      style={{ width: cardW }}
    >
      <View style={{ height: COVER_H }} className="bg-ember/10">
        {person.cover ? (
          <LoadingImage
            source={libImage(person.cover)}
            contentFit="cover"
            style={StyleSheet.absoluteFill}
          />
        ) : null}
      </View>
      <View className="gap-3 px-4 pb-4">
        <View className="flex-row items-end gap-3" style={AVATAR_PULL}>
          <View className="rounded-full border-4 border-surface">
            <Avatar
              name={person.name}
              source={libImage(person.avatar)}
              size="xl"
              decorative
            />
          </View>
          <Text
            variant="caption"
            tone="muted"
            className="flex-1 pb-2"
            numberOfLines={1}
          >
            {`${counts.followers} følgere · ${counts.following} følger`}
          </Text>
        </View>
        <View className="gap-1">
          <Text variant="h2" weight="bold" accessibilityRole="header">
            {person.name}
          </Text>
          <Text variant="label" weight="regular" tone="muted" numberOfLines={1}>
            {`${person.handle} · ${person.area}`}
          </Text>
        </View>
        {person.bio ? (
          <Text variant="body" numberOfLines={3}>
            {person.bio}
          </Text>
        ) : null}
        {hosted.length > 0 ? (
          <View className="flex-row" style={{ gap: TILE_GAP }}>
            {hosted.map((e) => (
              <Pressable
                key={e.id}
                accessibilityRole="button"
                accessibilityLabel={e.title}
                onPress={() => go(`/experience/${e.id}`)}
                pressedScale={0.97}
                contentClassName="overflow-hidden rounded-xs bg-surfaceMuted"
                contentStyle={{ width: tile, height: tile }}
              >
                <LoadingImage
                  thumb
                  source={e.photos[0]}
                  contentFit="cover"
                  style={StyleSheet.absoluteFill}
                />
              </Pressable>
            ))}
          </View>
        ) : null}
        {/* A guest gets the sign-in sheet in their place, as on the page. */}
        <View className="flex-row gap-2">
          <View className="flex-1">
            <FollowButton
              following={following}
              onPress={() =>
                isGuest ? onSignIn("følge folk") : toggleFollow(person.id)
              }
              followLabel={
                viewer().followerIds.includes(person.id)
                  ? "Følg tilbake"
                  : "Følg"
              }
              name={person.name}
              size="md"
              fullWidth
            />
          </View>
          <View className="flex-1">
            <Button
              label="Melding"
              variant="secondary"
              size="sm"
              onPress={() =>
                isGuest
                  ? onSignIn("sende meldinger")
                  : go(`/chat/${directChatFor(person)}`)
              }
            />
          </View>
        </View>
        <Button
          label="Se profil"
          variant="outline"
          size="sm"
          onPress={() => go(`/people/${person.id}`)}
        />
      </View>
    </View>
  );
}

// The photo reaches half up into the cover.
const AVATAR_PULL = { marginTop: -44 } as const;
