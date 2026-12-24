import { Image } from "expo-image";
import { type Href, router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Avatar,
  BACK_ICON,
  Button,
  Card,
  Chip,
  Icon,
  IconButton,
  Input,
  KeyboardAvoider,
  ListRow,
  pageBody,
  Pressable as UIPressable,
  Screen,
  ScrollRow,
  Sheet,
  StatusBarStyle,
  StickyFooter,
  Text,
} from "@/components/ui";
import { showToast } from "@/components/Toast";
import { SignInPrompt } from "@/components/SignInPrompt";
import { EmptyState } from "@/components/states/StateView";
import { Illustration } from "@/components/illustrations/Illustration";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { useMapSaved } from "@/components/map/hooks/useMapSaved";
import { SwipeDeck, type GroupDeck } from "@/components/swipe/SwipeDeck";
import { HEAD_BAND_H } from "@/components/swipe/SwipeCard";
import {
  experienceToDeckItem,
  type DeckItem,
} from "@/components/swipe/deckItems";
import {
  chatForExperience,
  experienceById,
  experiences,
  people,
  type MockExperience,
  type MockPerson,
} from "@/fixtures";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useFollowing } from "@/lib/following";
import { photoSource, useMyProfile } from "@/lib/myProfile";
import { viewer } from "@/lib/newAccount";
import { useStepBack } from "@/lib/useStepBack";
import { libImage, libThumb } from "@/fixtures/images";
import { useOrigin } from "@/lib/origin";

import {
  GROUP_FILTERS,
  GROUP_TIMES,
  groupDeckExperiences,
} from "./groupFilters";
import { media, motion, useThemeColors } from "@/theme";

type Phase = "setup" | "lobby" | "swipe";

const FILTERS = GROUP_FILTERS;
const TIMES = GROUP_TIMES;
// The demo's friends "agree" on this card, so a like on it produces a match.
const AGREED_ID = "e3";
const LOBBY_STEP_MS = 500;
// The faces in the deck's header; the rest are «+N».
const HEADER_FACES = 4;
// The simulated friends' swipes on the card in view land one by one.
const VOTE_STEP_MS = 600;

// Gruppe-sveip, per the design (PDF p8–p9): Start gruppe-sveip
// lobby (who is ready) → shared deck ("Hvem har sveipet?") → "Dere matcher!".
// The deck is Sveip's own (user 2026-12-24: «fits better with the swipe
// page»): the same full-bleed cards, gestures and action row, with the
// session's name and the friends' faces in place of the tabs. The match
// opens over the deck, as Tinder's does, so «Fortsett å sveipe» goes on
// from the next card.
// BLOCKED_CONTRACT_GAP: there is no group-swipe session, invite or matching
// contract. Friends are fixture people and their readiness and votes are
// simulated — the screens say so plainly.
export default function GroupSwipeScreen() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [name, setName] = useState("");
  // Nobody until picked: u1 and u2 were not in the network list (review
  // 2026-12-19, Sveip #6).
  const [invited, setInvited] = useState<string[]>([]);
  const [filters, setFilters] = useState<string[]>([]);
  const [time, setTime] = useState<string | null>(null);
  const [ready, setReady] = useState<string[]>([]);
  // The card everyone liked, shown over the deck.
  const [matched, setMatched] = useState<DeckItem | null>(null);
  // Each start from the lobby deals the deck again from the top.
  const [run, setRun] = useState(0);

  const friends = people.filter((p) => invited.includes(p.id));
  // Invite from your network: people you follow or who follow you (a
  // catalogue host joins it once you follow them).
  const following = useFollowing();
  const network = people.filter(
    (p) => following.has(p.id) || viewer().followerIds.includes(p.id),
  );
  // /group-swipe?from=saved (approved addition, 2026-11-06): the deck is the
  // user's saved experiences, it ends instead of looping, and the simulated
  // friends agree on the first card the user likes.
  const fromSaved = useLocalSearchParams<{ from?: string }>().from === "saved";
  const { savedIds, isSaved, toggle } = useMapSaved();
  const { isGuest } = useGuestMode();
  const [signInOpen, setSignInOpen] = useState(false);
  const savedDeck = useMemo(
    () =>
      savedIds
        .filter((k) => k.startsWith("experience:"))
        .map((k) => experienceById(k.slice("experience:".length)))
        .filter((e): e is MockExperience => !!e),
    [savedIds],
  );
  // The saved deck is taken when the swipe starts: «Lagre» on the match
  // page shrank it under the card (Sveip #3).
  const [frozen, setFrozen] = useState<MockExperience[] | null>(null);
  // The lobby's chips and time pick the deck (controls review 2026-12-24
  // item 5), through the map's own filters. Taken when the swipe starts.
  const origin = useOrigin();
  const filteredDeck = useMemo(
    () => groupDeckExperiences(experiences, filters, time, origin),
    [filters, time, origin],
  );
  const [frozenAll, setFrozenAll] = useState<MockExperience[] | null>(null);
  const allDeck = frozenAll ?? filteredDeck;
  const emptyFiltered = !fromSaved && filteredDeck.length === 0;
  // Back in a running session asks first (item 48): the deck and votes go.
  const [leaveOpen, setLeaveOpen] = useState(false);
  const deck = fromSaved ? (frozen ?? savedDeck) : allDeck;
  const deckItems = useMemo(() => deck.map(experienceToDeckItem), [deck]);
  const emptySaved = fromSaved && deck.length === 0;
  // The example chat pinned to the matched experience, if one exists.
  const matchChat = matched ? chatForExperience(matched.id) : undefined;
  const title = name.trim() || "Gruppe-sveip";
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const me = useMyProfile();

  // Lobby: simulated friends become ready one by one (labelled as a
  // simulation). Paced at 500 ms: enough to read, not a wait for nothing.
  useEffect(() => {
    if (phase !== "lobby" || ready.length >= friends.length) return;
    const t = setTimeout(
      () => setReady((r) => [...r, friends[r.length]?.id ?? ""]),
      LOBBY_STEP_MS,
    );
    return () => clearTimeout(t);
  }, [phase, ready, friends]);

  // Each step's back returns to the step before it: the match closes to the
  // deck, deck → lobby, lobby → setup (0582). System back takes the same
  // steps; on setup it leaves the screen.
  const back = () => {
    if (phase === "setup") router.back();
    else if (phase === "lobby") setPhase("setup");
    else if (matched) setMatched(null);
    else setLeaveOpen(true);
  };
  useStepBack(phase !== "setup", back);

  if (phase === "swipe") {
    const agreedInDeck = deck.some((e) => e.id === AGREED_ID);
    const groupDeck: GroupDeck = {
      items: deckItems,
      deckKey: String(run),
      // The simulated friends agree on AGREED_ID, or on the first saved
      // card the person likes.
      // When the lobby's filters leave AGREED_ID out, they agree on the
      // first card liked, as on the saved deck.
      onLike: (item) => {
        if (fromSaved || item.id === AGREED_ID || !agreedInDeck)
          setMatched(item);
      },
      header: ({ onLight, current }) => (
        <GroupDeckHeader
          title={title}
          friends={friends}
          onLight={onLight}
          onBack={back}
          currentId={current?.id ?? null}
        />
      ),
      end: ({ restart }) => (
        <>
          <StatusBarStyle style="auto" />
          <EmptyState
            icon="albums-outline"
            illustration={<Illustration name="emptyDeck" />}
            title="Ingen match denne gangen"
            message={
              fromSaved
                ? "Dere har sveipet gjennom alle de lagrede opplevelsene."
                : "Dere har sveipet gjennom alle kortene."
            }
            actionLabel="Sveip igjen"
            onAction={restart}
            secondaryLabel={fromSaved ? "Tilbake til Lagret" : "Avslutt"}
            onSecondary={() =>
              router.canGoBack()
                ? router.back()
                : router.replace(fromSaved ? "/saved" : "/swipe")
            }
          />
        </>
      ),
    };
    const savedKey = matched ? `experience:${matched.id}` : "";
    return (
      <View
        className="flex-1"
        style={{ backgroundColor: media.deck, paddingBottom: insets.bottom }}
      >
        <StatusBarStyle style="light" />
        <SwipeDeck group={groupDeck} />
        {matched ? (
          <MatchOverlay
            item={matched}
            friends={friends}
            me={{ name: me.name, source: photoSource(me.avatar) }}
            saved={isSaved(savedKey)}
            reduced={reduced}
            onChat={() =>
              matchChat
                ? router.push(`/chat/${matchChat.id}` as Href)
                : router.navigate("/chat")
            }
            onSave={() => {
              if (isGuest) return setSignInOpen(true);
              const was = isSaved(savedKey);
              toggle(savedKey);
              showToast({
                title: was ? "Fjernet fra Lagret" : "Lagret",
                body: matched.title,
                icon: was ? "bookmark-outline" : "bookmark",
              });
            }}
            onContinue={() => setMatched(null)}
          />
        ) : null}
        <SignInPrompt
          visible={signInOpen}
          onClose={() => setSignInOpen(false)}
          action="lagre"
        />
        <Sheet
          visible={leaveOpen}
          onClose={() => setLeaveOpen(false)}
          title="Avslutte økten?"
        >
          {(close) => (
            <View className="gap-3">
              <Text variant="caption" tone="muted">
                Kortene og stemmene i denne økten forsvinner.
              </Text>
              <Button
                label="Avslutt"
                variant="danger"
                onPress={() => {
                  close();
                  setPhase("lobby");
                }}
              />
              <Button
                label="Fortsett å sveipe"
                variant="secondary"
                onPress={close}
              />
            </View>
          )}
        </Sheet>
      </View>
    );
  }

  return (
    <Screen>
      <View className="min-h-target flex-row items-center justify-between px-gutter">
        <IconButton icon={BACK_ICON} label="Tilbake" onPress={back} />
        <View className="w-10" />
      </View>

      {phase === "setup" ? (
        <KeyboardAvoider>
          <ScrollView
            contentContainerClassName={pageBody.blocks}
            keyboardShouldPersistTaps="handled"
          >
            <View className="gap-1">
              <Text variant="display">Start gruppe-sveip</Text>
              <Text variant="caption" tone="muted">
                Sveip sammen med venner og finn noe alle har lyst til.
              </Text>
            </View>
            <Input
              label="Navn på økten"
              clearable
              placeholder="F.eks. «Lørdagsplanlegging»"
              value={name}
              onChangeText={setName}
              maxLength={40}
            />
            <View className="gap-2">
              <Text variant="label">
                Inviter venner
                {invited.length ? ` · ${invited.length} valgt` : ""}
              </Text>
              {network.length === 0 ? (
                // Nobody to invite yet (item 57): say why and where to find people.
                <View className="items-start gap-2 rounded-md bg-surfaceMuted p-3">
                  <Text variant="label" weight="regular">
                    Du kan invitere folk du følger eller som følger deg.
                  </Text>
                  <Button
                    label="Oppdag folk"
                    variant="secondary"
                    size="sm"
                    onPress={() => router.push("/people" as Href)}
                  />
                </View>
              ) : null}
              <ScrollRow gap="gap-3">
                {network.map((p) => {
                  const on = invited.includes(p.id);
                  return (
                    <UIPressable
                      key={p.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      accessibilityLabel={p.name}
                      onPress={() =>
                        setInvited((s) =>
                          on ? s.filter((x) => x !== p.id) : [...s, p.id],
                        )
                      }
                      contentClassName="items-center gap-1"
                    >
                      <View
                        className={`rounded-full border-2 p-1 ${on ? "border-ink" : "border-transparent"}`}
                      >
                        <Image
                          source={libThumb(p.avatar)}
                          style={{ height: 48, width: 48, borderRadius: 24 }}
                        />
                        {on ? (
                          // A filled check makes the choice readable at a glance.
                          <View className="absolute -bottom-0.5 -right-0.5 h-5 w-5 items-center justify-center rounded-full border-2 border-background bg-ink">
                            <Icon name="checkmark" size="sm" tone="onInk" />
                          </View>
                        ) : null}
                      </View>
                      <Text
                        variant="caption"
                        weight={on ? "semibold" : "regular"}
                      >
                        {p.name.split(" ")[0]}
                      </Text>
                    </UIPressable>
                  );
                })}
              </ScrollRow>
            </View>
            {fromSaved ? (
              <Card className="gap-1" padding="compact">
                <Text variant="label">Kortstokk: Lagret ({deck.length})</Text>
                <Text variant="caption" tone="muted">
                  Dere sveiper på opplevelsene du har lagret.
                </Text>
              </Card>
            ) : (
              <>
                <View className="gap-2">
                  <Text variant="label">Filtre for gruppen</Text>
                  <ScrollRow>
                    {FILTERS.map((f) => (
                      <Chip
                        key={f}
                        label={f}
                        selected={filters.includes(f)}
                        onPress={() =>
                          setFilters((s) =>
                            s.includes(f)
                              ? s.filter((x) => x !== f)
                              : [...s, f],
                          )
                        }
                      />
                    ))}
                  </ScrollRow>
                </View>
                <View className="gap-2">
                  <Text variant="label">Tid tilgjengelig</Text>
                  <ScrollRow radio>
                    {TIMES.map((t) => (
                      <Chip
                        key={t}
                        role="radio"
                        label={t}
                        selected={time === t}
                        // A second tap clears it (item 5): no time limit.
                        onPress={() => setTime((cur) => (cur === t ? null : t))}
                      />
                    ))}
                  </ScrollRow>
                </View>
              </>
            )}
            <View className="rounded-md bg-surfaceMuted p-3">
              <Text variant="label" weight="regular">
                Alle ser de samme kortene. Det blir match når alle sveiper til
                høyre.
              </Text>
            </View>
          </ScrollView>
          <StickyFooter>
            <Button
              label="Start gruppe-sveip"
              variant="ink"
              disabled={invited.length === 0 || emptySaved || emptyFiltered}
              onPress={() => {
                setReady([]);
                setPhase("lobby");
              }}
            />
            {emptySaved ? (
              <Text variant="caption" tone="muted" className="text-center">
                Lagre minst én opplevelse først.
              </Text>
            ) : emptyFiltered ? (
              <Text variant="caption" tone="muted" className="text-center">
                Ingen opplevelser passer valgene. Fjern et filter.
              </Text>
            ) : invited.length === 0 ? (
              <Text variant="caption" tone="muted" className="text-center">
                Velg minst én venn.
              </Text>
            ) : null}
          </StickyFooter>
        </KeyboardAvoider>
      ) : null}
      {phase === "lobby" ? (
        <ScrollView contentContainerClassName={pageBody.blocks}>
          <Text variant="display" accessibilityRole="text">
            {title}
          </Text>
          <Text variant="caption" tone="muted">
            {friends.every((f) => ready.includes(f.id))
              ? "Alle er klare"
              : "Venter på at alle blir med …"}
          </Text>
          {friends.map((f) => (
            <MemberRow key={f.id} person={f} ready={ready.includes(f.id)} />
          ))}
          {filters.length || time ? (
            <Card className="gap-2">
              <Text variant="title" accessibilityRole="header">
                Økt-innstillinger
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {[...filters, ...(time ? [time] : [])].map((f) => (
                  <View
                    key={f}
                    className="rounded-full bg-surfaceMuted px-3 py-1"
                  >
                    <Text variant="caption" weight="medium">
                      {f}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          ) : null}
          <Text variant="caption" tone="muted" className="text-center">
            {ready.length} av {friends.length} klare
          </Text>
          <Text variant="caption" tone="muted" className="text-center">
            Ingen ser hva du stemte før dere har en match.
          </Text>
          <Button
            label="Start når alle er klare"
            variant="ink"
            disabled={ready.length < friends.length}
            onPress={() => {
              if (fromSaved) setFrozen(savedDeck);
              else setFrozenAll(filteredDeck);
              setMatched(null);
              setRun((r) => r + 1);
              setPhase("swipe");
            }}
          />
        </ScrollView>
      ) : null}
    </Screen>
  );
}

// The deck's top row, where Sveip has its tabs: back, the session's name,
// and who has swiped on the card in view (PDF p9 «Hvem har sveipet?»; the
// friends' swipes are simulated and land one by one on each card).
function GroupDeckHeader({
  title,
  friends,
  onLight,
  onBack,
  currentId,
}: {
  title: string;
  friends: MockPerson[];
  onLight: boolean;
  onBack: () => void;
  /** The card in view: its simulated swipes start again from none. */
  currentId: string | null;
}) {
  const tone = onLight ? "ink" : "onMedia";
  const c = useThemeColors();
  const shown = friends.slice(0, HEADER_FACES);
  const more = friends.length - shown.length;
  // A face gets its tick once that friend's (simulated) swipe on this card
  // has landed, one after another (controls review 2026-12-24, item 58: every
  // face had a tick from the start).
  const [swiped, setSwiped] = useState({ id: currentId, n: 0 });
  if (swiped.id !== currentId) setSwiped({ id: currentId, n: 0 });
  useEffect(() => {
    if (currentId === null || swiped.n >= friends.length) return;
    const t = setTimeout(
      () => setSwiped((s) => (s.id === currentId ? { ...s, n: s.n + 1 } : s)),
      VOTE_STEP_MS,
    );
    return () => clearTimeout(t);
  }, [currentId, swiped.n, friends.length]);
  const done = friends.slice(0, swiped.n);
  const names = done.map((f) => f.name.split(" ")[0]).join(", ");
  const ring = onLight ? c.background : media.white;
  return (
    <View
      pointerEvents="box-none"
      className="flex-row items-center gap-2 px-2"
      style={{ minHeight: HEAD_BAND_H - 4 }}
    >
      <IconButton
        icon={BACK_ICON}
        label="Tilbake"
        size="sm"
        tone={tone}
        onPress={onBack}
      />
      <View className="flex-1" pointerEvents="none">
        <Text variant="label" tone={tone} numberOfLines={1}>
          {title}
        </Text>
        <Text
          variant="caption"
          tone={onLight ? "muted" : "onMedia"}
          numberOfLines={1}
        >
          Stemmene vises når dere matcher
        </Text>
      </View>
      <View
        accessible
        accessibilityLabel={
          done.length ? `Har sveipet: ${names}` : "Ingen har sveipet ennå"
        }
        pointerEvents="none"
        className="flex-row items-center pr-2"
      >
        {/* Drawn right to left so each face sits over the next one and its
            tick stays in view (Android draws later siblings on top). */}
        <View style={{ flexDirection: "row-reverse", alignItems: "center" }}>
          {[...shown].reverse().map((f, i) => (
            <View
              key={f.id}
              style={{ marginLeft: i < shown.length - 1 ? -8 : 0 }}
            >
              <Image
                source={libThumb(f.avatar)}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  borderWidth: 2,
                  borderColor: ring,
                }}
              />
              {friends.indexOf(f) < swiped.n ? (
                <View
                  style={{
                    position: "absolute",
                    right: -2,
                    bottom: -2,
                    width: 14,
                    height: 14,
                    borderRadius: 7,
                    borderWidth: 2,
                    borderColor: ring,
                    backgroundColor: c.success,
                  }}
                />
              ) : null}
            </View>
          ))}
        </View>
        {more > 0 ? (
          <Text
            variant="caption"
            weight="semibold"
            tone={tone}
            className="pl-1"
          >
            +{more}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

// «Dere matcher!» over the deck, as Tinder's match: the card's photo
// blurred behind, the card itself with everyone's faces under it, then
// the chat, Lagre and back to the deck.
function MatchOverlay({
  item,
  friends,
  me,
  saved,
  reduced,
  onChat,
  onSave,
  onContinue,
}: {
  item: DeckItem;
  friends: MockPerson[];
  me: { name: string; source: ReturnType<typeof photoSource> };
  saved: boolean;
  reduced: boolean;
  onChat: () => void;
  onSave: () => void;
  onContinue: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cardW = Math.round(Math.min(240, width * 0.58));
  const faces = [
    { key: "me", name: me.name, source: me.source },
    ...friends.map((f) => ({
      key: f.id,
      name: f.name,
      source: libImage(f.avatar),
    })),
  ];
  return (
    <Animated.View
      entering={reduced ? undefined : FadeIn.duration(motion.duration.base)}
      style={[
        StyleSheet.absoluteFill,
        { zIndex: 40, elevation: 40, backgroundColor: media.deck },
      ]}
    >
      <Image
        source={item.photos[0]}
        contentFit="cover"
        blurRadius={24}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: media.scrimStrong },
        ]}
      />
      <ScrollView
        contentContainerClassName="gap-6 px-gutter"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          paddingTop: insets.top + 24,
          paddingBottom: insets.bottom + 16,
        }}
      >
        <View className="items-center gap-2">
          <Text
            variant="display"
            tone="onMedia"
            className="text-center"
            accessibilityRole="header"
          >
            Dere matcher!
          </Text>
          <Text variant="body" tone="onMedia" className="text-center">
            Alle sveipet høyre på {item.title}.
          </Text>
        </View>
        <Animated.View
          entering={reduced ? undefined : ZoomIn.springify().damping(14)}
          style={{ alignSelf: "center", alignItems: "center" }}
        >
          <View
            style={{
              width: cardW,
              height: Math.round(cardW * 1.25),
              borderRadius: 20,
              borderWidth: 4,
              borderColor: media.white,
              overflow: "hidden",
              backgroundColor: media.base,
              transform: [{ rotate: "-3deg" }],
            }}
          >
            <Image
              source={item.photos[0]}
              contentFit="cover"
              style={{ width: "100%", height: "100%" }}
            />
          </View>
          {/* Right to left so your face, first, sits on top (Android draws
              later siblings over earlier ones). */}
          <View style={{ flexDirection: "row-reverse", marginTop: -24 }}>
            {[...faces].reverse().map((f, i) => (
              <View
                key={f.key}
                className="rounded-full"
                style={{
                  marginLeft: i < faces.length - 1 ? -12 : 0,
                  borderWidth: 3,
                  borderColor: media.white,
                }}
              >
                <Avatar name={f.name} source={f.source} size="md" decorative />
              </View>
            ))}
          </View>
        </Animated.View>
        <View className="flex-row items-center gap-2 self-center rounded-full bg-success px-3 py-1">
          {/* White in both themes: onInk turns dark in the dark theme. */}
          <Icon name="checkmark" size="sm" tone="onMedia" />
          <Text variant="caption" weight="semibold" tone="onMedia">
            Alle er enige
          </Text>
        </View>
        <View className="gap-3">
          <Button
            // The experience's own chat, not one for this group (D4,
            // review 2026-11-18): the label says whose chat opens.
            label="Åpne opplevelsens chat"
            variant="ember"
            onPress={onChat}
          />
          <Button
            label={saved ? "Lagret" : "Lagre til senere"}
            icon={saved ? "bookmark" : "bookmark-outline"}
            variant="secondary"
            onPress={onSave}
          />
          <UIPressable
            accessibilityRole="button"
            accessibilityLabel="Fortsett å sveipe"
            onPress={onContinue}
            contentClassName="min-h-target items-center justify-center"
          >
            <Text variant="body" weight="medium" tone="onMedia">
              Fortsett å sveipe
            </Text>
          </UIPressable>
        </View>
      </ScrollView>
    </Animated.View>
  );
}

function MemberRow({ person, ready }: { person: MockPerson; ready: boolean }) {
  return (
    <ListRow
      variant="card"
      title={person.name}
      subtitle={ready ? "Klar ✓" : "Venter …"}
      subtitleTone={ready ? "success" : "muted"}
      leading={
        <Avatar
          name={person.name}
          source={libImage(person.avatar)}
          size="md"
          decorative
        />
      }
    />
  );
}
