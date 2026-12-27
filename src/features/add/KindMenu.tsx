import { router } from "expo-router";
import { type ReactNode, useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  Button,
  Card,
  Header,
  Icon,
  IconButton,
  Pressable as UIPressable,
  Sheet,
  SheetActions,
  Text,
  TextLink,
  useLargeText,
} from "@/components/ui";
import { SceneView } from "@/features/onboarding/art/SceneView";
import type { SceneName } from "@/features/onboarding/art/scenes.generated";

import { type AddDraft, type AddKind, advanceHint, stepsFor } from "./types";
import { clearAddDraft, useAddDraft } from "./draftStore";
import { presentation } from "@/theme";

// Each kind's drawing, from the approved onboarding set (A2 plan
// 2026-12-16): a shopfront with our pin for a place, a room set up with
// bunting and tables for an experience, the big shared picnic for a group.
// The menu's cards and each flow's first step show it.
const KIND_ART: Record<
  AddKind,
  { scene: SceneName; on: Record<string, boolean> }
> = {
  place: { scene: "welcome", on: {} },
  experience: { scene: "room", on: { Ekstrovert: true } },
  group: { scene: "picnic", on: { l: true } },
};

// A saved draft opens where it still needs something: the first step whose
// «Neste» would ask for more, or Se over when nothing is missing.
export function firstOpenStep(d: AddDraft): number {
  const steps = stepsFor(d.kind);
  const open = steps.findIndex((s) => s !== "review" && advanceHint(s, d));
  return open >= 0 ? open : Math.max(0, steps.indexOf("review"));
}

const KIND_LABEL: Record<AddKind, string> = {
  place: "Sted",
  experience: "Opplevelse",
  group: "Gruppe",
};

export function SaveDraftSheet({
  visible,
  onSave,
  onDiscard,
  onStay,
}: {
  visible: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onStay: () => void;
}) {
  const kept = useAddDraft() !== null;
  return (
    <Sheet
      visible={visible}
      onClose={onStay}
      title="Lagre som utkast?"
      description={
        kept
          ? "Det erstatter utkastet du har fra før. Du finner det igjen under Legg til så lenge appen er åpen."
          : "Du finner det igjen under Legg til så lenge appen er åpen."
      }
    >
      {/* Forkast last, apart from the save (sheets review 2026-12-24). */}
      <SheetActions>
        <Button label="Lagre utkast" variant="ink" onPress={onSave} />
        <Button
          label="Fortsett å redigere"
          variant="secondary"
          onPress={onStay}
        />
        <Button label="Forkast" variant="danger" onPress={onDiscard} />
      </SheetActions>
    </Sheet>
  );
}

// «Fortsett på utkastet» at the top of the menu, with its kind and name,
// and a way to delete it (asked first).
function DraftCard({
  draft,
  onResume,
}: {
  draft: AddDraft;
  onResume: () => void;
}) {
  const [askDelete, setAskDelete] = useState(false);
  if (!draft.kind) return null;
  const name = draft.title.trim() || "Uten navn";
  const line = `${KIND_LABEL[draft.kind]} · ${name}`;
  return (
    <>
      <Card className="flex-row items-center gap-3">
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={`Fortsett på utkastet. ${line}`}
          onPress={onResume}
          className="flex-1"
          contentClassName="flex-row items-center gap-3"
        >
          <Icon name="document-text-outline" size="md" tone="ink" />
          <View className="flex-1">
            <Text variant="label">Fortsett på utkastet</Text>
            <Text
              variant="label"
              weight="regular"
              tone="muted"
              numberOfLines={1}
            >
              {line}
            </Text>
          </View>
        </UIPressable>
        <IconButton
          icon="trash-outline"
          label="Slett utkastet"
          onPress={() => setAskDelete(true)}
        />
      </Card>
      <Sheet
        visible={askDelete}
        onClose={() => setAskDelete(false)}
        title="Slette utkastet?"
        description="Det kan ikke hentes tilbake."
      >
        <SheetActions>
          <Button
            label="Slett"
            variant="danger"
            onPress={() => {
              setAskDelete(false);
              setTimeout(clearAddDraft, presentation.afterExit);
            }}
          />
          <Button
            label="Avbryt"
            variant="secondary"
            onPress={() => setAskDelete(false)}
          />
        </SheetActions>
      </Sheet>
    </>
  );
}

export function KindMenu({
  onPick,
  onResume,
}: {
  onPick: (k: AddKind) => void;
  onResume: () => void;
}) {
  const insets = useSafeAreaInsets();
  const saved = useAddDraft();
  // At large text each card stacks: its words over the full width, the
  // drawing under them, and the page scrolls (HIG review PHONE-01, 0837:
  // «Opplevelse» broke mid-word and the arrow was cut off).
  const large = useLargeText();
  // Each kind is a tall card with its drawing (user 2026-12-16: "use more
  // of the whole screen, more interesting"; A2: "fitting illustrations").
  const rows: {
    kind: AddKind;
    label: string;
    hint: string;
  }[] = [
    {
      kind: "place",
      label: "Sted",
      // A place is suggested, not owned (spec §8 «Users can suggest real
      // places»; ownership is a separate claim): critique 2026-12-16, slice 6.
      hint: "Foreslå en kafé, en park eller et utsiktspunkt",
    },
    {
      kind: "experience",
      label: "Opplevelse",
      hint: "Arranger noe, stort eller lite",
    },
    {
      kind: "group",
      label: "Gruppe",
      hint: "Samle folk rundt noe dere liker",
    },
  ];
  return (
    // Starts at the top like every page (it sat at the bottom, leaving
    // half the screen empty above it).
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <KindMenuBody scroll={large}>
        {/* A tab root's large title, as Chat and Profil (design audit
            2026-12-25); the cards' names sit one step below it (`title`). */}
        <Header title="Hva vil du legge til?" size="large" inset={false} />
        {saved ? <DraftCard draft={saved} onResume={onResume} /> : null}
        {rows.map((r) => (
          <UIPressable
            key={r.kind}
            accessibilityRole="button"
            accessibilityLabel={`${r.label}. ${r.hint}`}
            // Every kind opens its steps (user 2026-12-17: an experience
            // is step pages, not the short page).
            onPress={() => onPick(r.kind)}
            className={large ? undefined : "flex-1"}
            fill={!large}
            contentClassName={`${
              large ? "" : "flex-1 flex-row "
            }overflow-hidden rounded-md border border-line bg-surfaceMuted`}
            press="card"
          >
            <View
              className={
                large ? "z-10 gap-3 p-4" : "z-10 flex-1 justify-between p-4"
              }
            >
              {/* No arrow disc (design audit 2026-12-25): rulebook §1, no
                  arrows on buttons; the whole card is the press. */}
              <View className="gap-1">
                <Text variant="title">{r.label}</Text>
                <Text variant="label" weight="regular" tone="muted">
                  {r.hint}
                </Text>
              </View>
            </View>
            <View
              className={large ? "items-end" : "w-1/2 items-end justify-end"}
            >
              <SceneView
                name={KIND_ART[r.kind].scene}
                on={KIND_ART[r.kind].on}
                style={large ? LARGE_KIND_ART : KIND_ART_BOX}
              />
            </View>
          </UIPressable>
        ))}
        {/* Under the three kinds, with what it does (Add review
            2026-12-15: a lone link above them read as unrelated). */}
        <View className="gap-1 pt-2">
          <Text variant="label" weight="regular" tone="muted">
            Har du det allerede på en annen side?
          </Text>
          <TextLink
            accessibilityRole="button"
            onPress={() => router.push("/import")}
            className="self-start"
            contentClassName="flex-row items-center gap-2"
          >
            <Icon name="link-outline" size="sm" tone="ember" />
            <Text variant="label" tone="ember">
              Importer fra lenke
            </Text>
          </TextLink>
        </View>
      </KindMenuBody>
    </View>
  );
}

/** One 3:2 box for every kind's drawing, so the square Sted scene is no
 *  taller than the other two (phone walk 2026-12-24); it sits centred. */
const KIND_ART_BOX = { width: "100%", aspectRatio: 3 / 2 } as const;
/** A stacked card's drawing: as tall as a card's words, from the right. */
const LARGE_KIND_ART = { height: 140, aspectRatio: 3 / 2 } as const;

/** The kinds fill the screen at normal size; at large text they scroll. */
function KindMenuBody({
  scroll,
  children,
}: {
  scroll: boolean;
  children: ReactNode;
}) {
  return scroll ? (
    <ScrollView
      className="flex-1"
      contentContainerClassName="gap-3 px-gutter pb-6 pt-4"
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  ) : (
    <View className="flex-1 gap-3 px-gutter pb-6 pt-4">{children}</View>
  );
}
