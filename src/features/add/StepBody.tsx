import { useRef, useState } from "react";
import { View, type TextInputInstance } from "react-native";

import {
  Field,
  Icon,
  type IconName,
  Pressable as UIPressable,
  Text,
  Button,
  Input,
  LoadingImage,
  Segmented,
} from "@/components/ui";
import { foldText } from "@/components/map/services/mapSearch";
import { showToast } from "@/components/Toast";
import { nextQuarter, TimeSteppers } from "@/components/pickers/TimeSteppers";
import { SteppedSlider } from "@/components/SteppedSlider";
import { useIsNewAccount } from "@/lib/newAccount";
import { InterestPicker } from "@/components/pickers/InterestPicker";
import { PlacePicker } from "@/components/pickers/Pickers";
import {
  ACCESSIBILITY_OPTIONS,
  EXPERIENCE_CATEGORIES,
  AREAS,
  areaNameLabel,
  places,
} from "@/fixtures";
import { createdGroups, hostedExperiences } from "@/fixtures/created";

import {
  type AddDraft,
  canAdvance,
  EMPTY_DRAFT,
  capacityOk,
  startsInPast,
  type StepKey,
} from "./types";
import {
  CategoryTiles,
  ChoiceCards,
  ChoiceTiles,
  CountStepper,
  FieldAnchor,
  IdeaTiles,
  LevelMeter,
  MoreOptions,
  OwnTags,
  StepTimeline,
} from "./controls";
import { PLACE_CATEGORIES, placeKinds } from "./placeKinds";
import {
  ACCESS_CHOICES,
  CANCELLATION,
  CAPACITY_PRESETS,
  type DraftPatch,
  draftPhoto,
  DURATIONS,
  ENERGY,
  FEATURE_ICONS,
  GROUP_IDEAS,
  HOST_PLACES,
  ideaNamed,
  LANGUAGES,
  MAX_STEPS,
  moveStep,
  OTHER_TIME,
  photoPool,
  PLACE_FEATURES,
  PRICE_KINDS,
  type RemovedStep,
  REPEATS,
  restoreStep,
  SEASON_CHOICES,
  START_CHOICES,
  START_TIMES,
  toggle,
  VIBE_ICONS,
  VIBES,
} from "./wizardData";
import {
  AreaField,
  FullStep,
  GroupField,
  InterestField,
  PhotoOrder,
  QuickDate,
  SelectRow,
  Unit,
  whenSummary,
  WherePreview,
} from "./wizardFields";
import {
  copyOf,
  groupCopyOf,
  placeLine,
  StartFromCard,
  StartFromGroupSheet,
  StartFromSheet,
  StepPhotoRow,
} from "./StartFrom";
import { ReviewStep } from "./ReviewSteps";
import { pickGalleryPhotos } from "./galleryPick";

import type { PhotoSource } from "@/fixtures/photoSource";

const ACCESSIBILITY_CHOICES = ACCESSIBILITY_OPTIONS.map((a) => ({ value: a }));

export function StepBody({
  step,
  draft,
  patch,
  onEdit,
  nudged,
}: {
  step: StepKey;
  draft: AddDraft;
  patch: (p: DraftPatch) => void;
  onEdit: (step: StepKey) => void;
  nudged: boolean;
}) {
  const Shell = FullStep;
  const isPlace = draft.kind === "place";
  // The field «Neste» points at, once pressed on an unfinished step.
  const nameError =
    nudged && draft.title.trim().length < 3 ? "Minst 3 tegn." : undefined;
  const isGroup = draft.kind === "group";
  const [picker, setPicker] = useState(false);
  const [startFrom, setStartFrom] = useState(false);
  // «Annet tidspunkt» is open (A2): also for an edited experience whose
  // time is not one of the quick ones.
  const [customTime, setCustomTime] = useState(
    () => !!draft.startTime && !START_TIMES.includes(draft.startTime),
  );
  const [newItem, setNewItem] = useState("");
  const addItem = () => {
    const item = newItem.trim();
    if (item.length < 2) return;
    // Once each: a repeat gave two chips with one key, and Fjern took both
    // (#8).
    if (!draft.included.some((x) => foldText(x) === foldText(item)))
      patch({ included: [...draft.included, item] });
    setNewItem("");
  };
  // The return key says where it goes (HIG review CREATE-01, 0838): from a
  // name to the text under it, from a step to its description; a field
  // with nothing typed after it says «Ferdig» and puts the keyboard away.
  const summaryRef = useRef<TextInputInstance>(null);
  const stepTextRefs = useRef<(TextInputInstance | null)[]>([]);
  const fresh = useIsNewAccount();
  // «Betalt» picked before an amount is typed; a typed amount is paid too.
  const paid = draft.paid;
  const pickedPlace = draft.area
    ? places.find((p) => p.name === draft.area)
    : undefined;
  const pickedArea =
    draft.area && !pickedPlace
      ? AREAS.find((a) => a.name === draft.area)
      : undefined;
  // A place picked through the search (not one of yours, not an area).
  const searchedPlace =
    !!draft.area &&
    !HOST_PLACES.some((p) => p.name === draft.area) &&
    !AREAS.some((a) => a.name === draft.area);
  switch (step) {
    case "about":
      if (isGroup)
        return (
          <Shell
            title="Om gruppen"
            subtitle="Hva heter gruppen, og hva gjør dere?"
          >
            {/* The ideas stay while the name is empty or still an idea's,
                so another one can be picked; typing a name is starting
                from scratch (critique 2026-12-16). */}
            {/* A host starts a new group from one they made (critique
                2026-12-16: duplicate existed only for experiences). */}
            {!draft.title && !draft.summary && createdGroups().length > 0 ? (
              <StartFromCard
                title="Start fra en tidligere gruppe"
                hint="Beskrivelsen, interessene og reglene blir fylt inn. Du gir den et nytt navn."
                onPress={() => setStartFrom(true)}
              />
            ) : null}
            <StartFromGroupSheet
              visible={startFrom}
              onClose={() => setStartFrom(false)}
              onPick={(g) => patch(groupCopyOf(g))}
            />
            {!draft.title || ideaNamed(draft.title) ? (
              <Field label="Start fra en idé">
                <IdeaTiles
                  ideas={GROUP_IDEAS}
                  picked={ideaNamed(draft.title)?.name}
                  onPick={(idea) => {
                    const was = ideaNamed(draft.title)?.interest;
                    patch({
                      title: idea.name,
                      interests: [
                        idea.interest,
                        ...draft.interests.filter(
                          (i) => i !== was && i !== idea.interest,
                        ),
                      ],
                    });
                  }}
                />
              </Field>
            ) : null}
            <FieldAnchor field="title" ownError>
              <Input
                label="Navn"
                clearable
                placeholder="F.eks. «Løpegjengen på Løkka»"
                value={draft.title}
                onChangeText={(t) => patch({ title: t })}
                maxLength={50}
                error={nameError}
                errorIcon
                returnKeyType="next"
                onSubmitEditing={() => summaryRef.current?.focus()}
              />
            </FieldAnchor>
            <Input
              label="Beskrivelse"
              placeholder="Hva gjør dere sammen?"
              inputRef={summaryRef}
              value={draft.summary}
              onChangeText={(t) => patch({ summary: t })}
              helper={`${draft.summary.length}/280`}
              multiline
              maxLength={280}
            />
            {/* Phase 18 (screen benchmark): the group's rules, in the
                creator's words; shown on the group page. With the text it
                belongs to (phone walk 2026-12-16: it sat under Flere valg
                on Se over, the only field there). */}
            <MoreOptions names={["Regler"]} filled={!!draft.groupRules}>
              <Input
                label="Regler for gruppen"
                placeholder="Det som gjelder hos dere"
                value={draft.groupRules}
                onChangeText={(t) => patch({ groupRules: t })}
                helper={`${draft.groupRules.length}/500`}
                multiline
                maxLength={500}
              />
            </MoreOptions>
          </Shell>
        );
      return (
        <Shell
          title={isPlace ? "Fortell om stedet" : "Hva skjer?"}
          subtitle={
            isPlace
              ? "Hva heter det, og hva slags sted er det?"
              : "Grunnleggende om opplevelsen din."
          }
        >
          {/* Phase 16: hosts start from one of their experiences instead of
              typing it again; offered while the step is still empty. */}
          {!isPlace &&
          !draft.title &&
          !draft.summary &&
          hostedExperiences().length > 0 ? (
            <StartFromCard
              title="Start fra en tidligere opplevelse"
              hint="Det du skrev sist blir fylt inn. Du velger ny tid."
              onPress={() => setStartFrom(true)}
            />
          ) : null}
          <StartFromSheet
            visible={startFrom}
            onClose={() => setStartFrom(false)}
            onPick={(e) => {
              patch(copyOf(e));
            }}
          />
          <FieldAnchor field="title" ownError>
            <Input
              label="Navn"
              clearable
              placeholder={
                isPlace
                  ? "F.eks. «Hemmelig takterrasse»"
                  : "F.eks. «Kaffekurs: Latte art for nybegynnere»"
              }
              value={draft.title}
              onChangeText={(t) => patch({ title: t })}
              maxLength={60}
              error={nameError}
              errorIcon
              returnKeyType="next"
              onSubmitEditing={() => summaryRef.current?.focus()}
            />
          </FieldAnchor>
          {/* Kategori as tiles with the category's drawing (user
              2026-12-16), then every other kind or one of your own (A2). */}
          <FieldAnchor field="category">
            <Field label="Kategori">
              <CategoryTiles
                common={isPlace ? PLACE_CATEGORIES : EXPERIENCE_CATEGORIES}
                kinds={isPlace ? placeKinds() : undefined}
                value={draft.category}
                onChange={(c) => patch({ category: c })}
              />
            </Field>
          </FieldAnchor>
          <Input
            label="Beskrivelse"
            placeholder={
              isPlace
                ? "Hva gjør dette stedet spesielt?"
                : "Hva skal dere gjøre, og hva er inkludert?"
            }
            value={draft.summary}
            onChangeText={(t) => patch({ summary: t })}
            helper={`${draft.summary.length}/280`}
            multiline
            maxLength={280}
            inputRef={summaryRef}
          />
          {!isPlace ? (
            <MoreOptions
              names={["Interesse"]}
              filled={draft.interests.length > 0}
            >
              <InterestField
                value={draft.interests[0] ?? null}
                onChange={(i) => patch({ interests: i ? [i] : [] })}
              />
            </MoreOptions>
          ) : null}
          {!isPlace ? (
            <GroupField
              value={draft.groupId}
              onChange={(id) => patch({ groupId: id })}
            />
          ) : null}
        </Shell>
      );

    case "topic":
      return (
        <Shell
          title="Hva samles dere om?"
          subtitle="Velg én eller flere interesser."
        >
          <FieldAnchor field="interests">
            <InterestPicker
              value={draft.interests}
              onToggle={(i) => patch({ interests: toggle(draft.interests, i) })}
            />
          </FieldAnchor>
        </Shell>
      );

    case "where":
      return isPlace || isGroup ? (
        <Shell
          title={isGroup ? "Hvor holder dere til?" : "Hvor er det?"}
          subtitle={
            isGroup
              ? "Velg området gruppen møtes i."
              : "Velg området stedet ligger i."
          }
        >
          {/* Where it will sit, once an area is picked (Add review
              2026-12-15: the design draws a map with a pin here). A drawn
              tile, like business onboarding's: no address search or exact
              spot exists (BLOCKED_CONTRACT_GAP: no geocoding). */}
          {isPlace && draft.area ? (
            <WherePreview
              name={draft.title.trim() || "Stedet ditt"}
              category={draft.category}
              line={placeLine(draft)}
            />
          ) : null}
          {/* One area control in all three flows (critique 2026-12-16:
              the 48 chips took several screens here, one row on
              Opplevelse). */}
          <FieldAnchor field="area" message="Ikke noe område valgt.">
            <AreaField
              label="Område"
              value={draft.area}
              onChange={(name) => patch({ area: name })}
            />
          </FieldAnchor>
          {isPlace ? (
            <Input
              label="Adresse"
              placeholder="F.eks. «Thorvald Meyers gate 12»"
              helper="Valgfritt"
              value={draft.street}
              onChangeText={(t) => patch({ street: t })}
              maxLength={80}
              autoComplete="street-address"
              returnKeyType="done"
            />
          ) : null}
        </Shell>
      ) : (
        <Shell
          title="Hvor skjer det?"
          subtitle="Velg et sted, eller et område."
        >
          {pickedPlace || pickedArea ? (
            <WherePreview
              name={pickedPlace?.name ?? areaNameLabel(pickedArea!.name)}
              category={pickedPlace?.category ?? null}
              line={
                pickedPlace
                  ? pickedPlace.address
                  : `Området ${areaNameLabel(pickedArea!.name)}`
              }
            />
          ) : null}
          {/* One answer, three ways to give it (controls review
              2026-12-24, item 70): your places, a search over every place, or
              an area. They sit under one heading as one group, and each
              pick replaces the last. */}
          <FieldAnchor field="area">
            <Field label="Sted eller område">
              <View
                className="gap-3"
                accessibilityRole="radiogroup"
                accessibilityLabel="Sted eller område"
              >
                {/* Sample venues only for the demo person: a new account
                    has no places of its own (Add review 2026-12-15). */}
                {(fresh ? [] : HOST_PLACES).map((p) => (
                  <SelectRow
                    key={p.id}
                    icon="cafe-outline"
                    title={p.name}
                    hint={p.address}
                    selected={draft.area === p.name}
                    onPress={() => patch({ area: p.name })}
                  />
                ))}
                <UIPressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    searchedPlace
                      ? `Søk etter et sted. Valgt: ${draft.area}`
                      : "Søk etter et sted"
                  }
                  onPress={() => setPicker(true)}
                  contentClassName="flex-row items-center gap-2 rounded-md border border-line bg-surface p-4"
                  press="card"
                >
                  <Icon name="search" size="sm" tone="muted" />
                  <Text variant="caption" tone="muted" className="flex-1">
                    {searchedPlace
                      ? `Valgt: ${draft.area}`
                      : "Søk etter et sted …"}
                  </Text>
                </UIPressable>
                {/* Hvor stays short (phone check of 0792: the 48 area
                    chips took several screens; of 0804: they pushed Flere
                    valg far down): one row opening them. */}
                <AreaField
                  value={draft.area}
                  onChange={(name) => patch({ area: name })}
                />
              </View>
            </Field>
          </FieldAnchor>
          {picker ? (
            <PlacePicker
              onPick={(pl) => patch({ area: pl.name })}
              onClose={() => setPicker(false)}
            />
          ) : null}
          <MoreOptions
            names={["Eget oppmøtested"]}
            filled={!!draft.meetingPoint}
          >
            <Input
              label="Eget oppmøtested"
              placeholder="F.eks. «Møt ved inngangen»"
              value={draft.meetingPoint}
              onChangeText={(t) => patch({ meetingPoint: t })}
              maxLength={80}
              returnKeyType="done"
            />
          </MoreOptions>
          {/* At an area nothing is known about access, so the page leaves
              Tilgjengelighet out unless the host ticks it here (user
              2026-12-17); a place brings its own. */}
          {draft.area && !pickedPlace ? (
            <MoreOptions
              names={["Tilgjengelighet"]}
              filled={draft.accessibility.length > 0}
            >
              {/* The same tiles as Fasiliteter, Vibes and Språk: one look
                  for every «pick several» (controls review 2026-12-24
                  item 76; it was a row of chips). */}
              <Field label="Tilgjengelighet">
                <ChoiceTiles
                  label="Tilgjengelighet"
                  multiple
                  columns={2}
                  choices={ACCESSIBILITY_CHOICES}
                  selected={draft.accessibility}
                  onPress={(a) =>
                    patch({ accessibility: toggle(draft.accessibility, a) })
                  }
                />
              </Field>
            </MoreOptions>
          ) : null}
        </Shell>
      );

    case "photos": {
      // One photo step in every flow (critique 2026-12-16): your own
      // photos first, the library folded under «Eksempelbilder» for when
      // you have none yet; one photo is enough.
      const pool = photoPool(draft.kind);
      const tile = (src: PhotoSource, i: number, label: string) => {
        const pos = draft.photos.indexOf(i);
        return (
          <UIPressable
            key={i}
            // Picked on and off, in order: a checkbox that names its place
            // (TalkBack read «Bilde 1. Button» with no state, walk 0996).
            accessibilityRole="checkbox"
            accessibilityLabel={
              pos < 0
                ? label
                : `${label}, ${pos === 0 ? "hovedbilde" : `nummer ${pos + 1}`}` // [F]
            }
            accessibilityState={{ checked: pos >= 0 }}
            onPress={() =>
              patch({
                photos:
                  pos >= 0
                    ? draft.photos.filter((x) => x !== i)
                    : [...draft.photos, i],
              })
            }
            className="w-[31.5%]"
          >
            {/* Its blurred preview paints at once, so the grid holds its
                shape while the photos decode (0471). */}
            <LoadingImage
              source={src}
              thumb
              contentFit="cover"
              style={{ aspectRatio: 1, width: "100%", borderRadius: 8 }}
            />
            {pos >= 0 ? (
              <View className="absolute right-1.5 top-1.5 h-6 min-w-6 items-center justify-center rounded-full bg-ink px-2">
                <Text variant="caption" weight="bold" tone="onInk">
                  {pos + 1}
                </Text>
              </View>
            ) : null}
            {pos === 0 ? (
              <View className="absolute bottom-1.5 left-1.5 rounded-full bg-ink px-2 py-1">
                <Text variant="caption" weight="semibold" tone="onInk">
                  Hovedbilde
                </Text>
              </View>
            ) : null}
          </UIPressable>
        );
      };
      return (
        <Shell
          title={isPlace ? "Vis det frem" : "Bilder"}
          subtitle="Legg til minst ett bilde. Første bilde blir hovedbildet."
        >
          <FieldAnchor field="photos">
            <View className="flex-row flex-wrap gap-2">
              <UIPressable
                accessibilityRole="button"
                accessibilityLabel="Legg til bilder fra telefonen"
                onPress={() => {
                  // Several at once, in tap order (controls review
                  // 2026-12-24, item 64).
                  void pickGalleryPhotos().then((r) => {
                    if (r.status === "picked") {
                      const first = pool.length + draft.ownPhotos.length;
                      patch({
                        ownPhotos: [...draft.ownPhotos, ...r.uris],
                        photos: [
                          ...draft.photos,
                          ...r.uris.map((_, k) => first + k),
                        ],
                      });
                    } else if (r.status === "unavailable") {
                      showToast({
                        title: "Fikk ikke åpnet bildene på telefonen",
                        icon: "alert-circle-outline",
                      });
                    }
                  });
                }}
                className="w-[31.5%]"
              >
                <View
                  className="items-center justify-center gap-1 rounded-sm border border-dashed border-line"
                  style={{ aspectRatio: 1, width: "100%" }}
                >
                  <Icon name="camera-outline" size="lg" />
                  <Text variant="caption" weight="semibold">
                    Fra telefonen
                  </Text>
                </View>
              </UIPressable>
              {draft.ownPhotos.map((uri, j) =>
                tile({ uri }, pool.length + j, `Ditt bilde ${j + 1}`),
              )}
            </View>
          </FieldAnchor>
          <MoreOptions
            title="Eksempelbilder"
            names={["Til du har egne bilder"]}
            filled={draft.photos.some((i) => i < pool.length)}
          >
            <View className="flex-row flex-wrap gap-2">
              {pool.map((src, i) => tile(src, i, `Bilde ${i + 1}`))}
            </View>
          </MoreOptions>
          {draft.photos.length > 1 ? (
            <PhotoOrder
              photos={draft.photos}
              sourceOf={(i) => draftPhoto(draft, i)}
              onChange={(photos) => patch({ photos })}
            />
          ) : null}
        </Shell>
      );
    }

    case "details":
      return (
        <Shell
          title="Detaljer"
          subtitle="Hjelp folk å vite hva de kan forvente."
        >
          <Field label="Fasiliteter">
            <ChoiceTiles
              label="Fasiliteter"
              multiple
              columns={2}
              choices={PLACE_FEATURES.map((f) => ({
                value: f,
                icon: FEATURE_ICONS[f],
              }))}
              selected={draft.features}
              onPress={(f) => patch({ features: toggle(draft.features, f) })}
            />
            <OwnTags
              base={PLACE_FEATURES}
              selected={draft.features}
              onChange={(features) => patch({ features })}
              label="Egen fasilitet"
              placeholder="F.eks. «Hundevennlig»"
            />
          </Field>
          <MoreOptions
            names={["Sesong"]}
            filled={draft.season !== EMPTY_DRAFT.season}
          >
            <Field label="Sesong">
              <ChoiceTiles
                label="Sesong"
                choices={SEASON_CHOICES}
                selected={[draft.season]}
                onPress={(v) => patch({ season: v })}
              />
            </Field>
          </MoreOptions>
        </Shell>
      );

    case "when":
      return (
        <Shell title="Når skjer det?">
          <FieldAnchor field="date">
            <QuickDate
              value={draft.date}
              onChange={(d) => patch({ date: d })}
            />
          </FieldAnchor>
          <FieldAnchor
            field="startTime"
            message={
              startsInPast(draft) ? "Tidspunktet har passert." : undefined
            }
          >
            <Field label="Starter">
              {/* The four usual times as times of day, then «Annet
                tidspunkt» for any time in 15-minute steps (A2). */}
              <ChoiceTiles
                label="Starter"
                columns={2}
                choices={START_CHOICES}
                // A time already gone today cannot be picked (controls
                // review 2026-12-24, item 69).
                disabled={START_TIMES.filter((t) =>
                  startsInPast({ date: draft.date, startTime: t }),
                )}
                selected={
                  customTime || !draft.startTime ? [] : [draft.startTime]
                }
                onPress={(t) => {
                  setCustomTime(false);
                  patch({ startTime: t });
                }}
              />
              <UIPressable
                accessibilityRole="radio"
                accessibilityState={{ checked: customTime }}
                onPress={() => {
                  setCustomTime(true);
                  if (!draft.startTime || START_TIMES.includes(draft.startTime))
                    patch({ startTime: nextQuarter(draft.startTime) });
                }}
                press="card"
                contentClassName={`flex-row items-center gap-3 rounded-md border px-4 py-3 ${
                  customTime
                    ? "border-ink bg-surfaceMuted"
                    : "border-line bg-surface"
                }`}
              >
                <Icon name="time-outline" size="md" tone="ink" />
                <Text variant="body" weight="semibold" className="flex-1">
                  {OTHER_TIME}
                </Text>
                {/* Once open, the steppers below show the time; the row
                    does not repeat it (fix-all 2026-12-25). */}
                {customTime && draft.startTime ? null : (
                  <Icon name="chevron-forward" size="md" tone="muted" />
                )}
              </UIPressable>
              {customTime && draft.startTime ? (
                <TimeSteppers
                  value={draft.startTime}
                  onChange={(t) => patch({ startTime: t })}
                />
              ) : null}
            </Field>
          </FieldAnchor>
          <Field label="Varighet">
            <SteppedSlider
              label="Varighet"
              labels={[...DURATIONS]}
              index={Math.max(0, DURATIONS.indexOf(draft.duration as never))}
              onChange={(i) =>
                patch({ duration: DURATIONS[i] ?? draft.duration })
              }
              tapLabels
            />
            {/* The end time follows the slider, so it sits under it. */}
            {draft.date && draft.startTime ? (
              <View className="flex-row items-center gap-3 rounded-md bg-surfaceMuted px-4 py-3">
                <Icon name="calendar-outline" size="md" tone="ink" />
                <Text variant="label" className="flex-1">
                  {whenSummary(draft.date, draft.startTime, draft.duration)}
                </Text>
              </View>
            ) : null}
          </Field>
          <MoreOptions
            names={["Gjentas"]}
            filled={draft.repeat !== EMPTY_DRAFT.repeat}
          >
            <Field label="Gjentas">
              <Segmented
                label="Gjentas"
                options={REPEATS}
                index={Math.max(0, REPEATS.indexOf(draft.repeat as never))}
                onChange={(i) => patch({ repeat: REPEATS[i] ?? draft.repeat })}
              />
            </Field>
          </MoreOptions>
        </Shell>
      );

    case "frame":
      return (
        <Shell
          title="Plasser og pris"
          subtitle="Hvor mange, hvem som kan bli med, og hva det koster."
        >
          <FieldAnchor field="capacity" ownError>
            <Field label="Kapasitet">
              <CountStepper
                label="Kapasitet"
                unit="plasser"
                presets={CAPACITY_PRESETS}
                value={draft.capacity}
                onChange={(t) => patch({ capacity: t })}
                error={
                  nudged && !capacityOk(draft)
                    ? "Velg hvor mange som kan bli med."
                    : undefined
                }
              />
            </Field>
          </FieldAnchor>
          {/* What each choice means sits on its card (it was a legend under
              the chips). */}
          <Field label="Hvem kan bli med?">
            <ChoiceCards
              label="Hvem kan bli med?"
              choices={ACCESS_CHOICES}
              value={draft.access}
              onChange={(a) => patch({ access: a })}
            />
          </Field>
          {/* Gratis or Betalt first, the amount only for Betalt (Add review
              2026-12-15: «leave it empty if free» was the only way to say
              free). */}
          <FieldAnchor field="price" ownError>
            <Field label="Pris">
              <Segmented
                label="Pris"
                options={PRICE_KINDS}
                index={paid ? 1 : 0}
                onChange={(i) =>
                  patch(i === 1 ? { paid: true } : { paid: false, price: "" })
                }
              />
              {paid ? (
                <Input
                  label="Pris per person"
                  placeholder="F.eks. 350"
                  keyboardType="number-pad"
                  value={draft.price}
                  errorIcon
                  error={
                    nudged && !canAdvance("price", draft)
                      ? "Skriv beløpet i kroner."
                      : undefined
                  }
                  onChangeText={(t) => patch({ price: t.replace(/\D/g, "") })}
                  maxLength={5}
                  trailing={<Unit>kr</Unit>}
                />
              ) : null}
            </Field>
          </FieldAnchor>
          {/* Refund terms only mean something when it costs money. */}
          {paid ? (
            <Field label="Avbestilling">
              <ChoiceCards
                label="Avbestilling"
                choices={CANCELLATION.map((c) => ({ value: c }))}
                value={draft.cancellation}
                onChange={(c) => patch({ cancellation: c })}
              />
            </Field>
          ) : null}
        </Shell>
      );

    case "mood":
      return (
        <Shell
          title="Sett stemningen"
          subtitle="Vibes hjelper folk å finne opplevelser som passer dem."
        >
          <FieldAnchor field="vibes">
            <Field label="Vibes">
              <ChoiceTiles
                label="Vibes"
                multiple
                choices={VIBES.map((v) => ({ value: v, icon: VIBE_ICONS[v] }))}
                selected={draft.vibes}
                onPress={(v) => patch({ vibes: toggle(draft.vibes, v) })}
              />
              <OwnTags
                base={VIBES}
                selected={draft.vibes}
                onChange={(vibes) => patch({ vibes })}
                label="Egen vibe"
                placeholder="F.eks. «Lekent»"
              />
            </Field>
          </FieldAnchor>
          <MoreOptions
            names={["Energinivå", "Språk"]}
            filled={
              draft.energy !== null ||
              draft.languages.join() !== EMPTY_DRAFT.languages.join()
            }
          >
            <Field label="Energinivå">
              <LevelMeter
                label="Energinivå"
                options={ENERGY}
                value={draft.energy}
                onChange={(e) => patch({ energy: e })}
              />
            </Field>
            <Field label="Språk">
              <ChoiceTiles
                label="Språk"
                multiple
                columns={2}
                choices={LANGUAGES.map((l) => ({
                  value: l,
                  icon: "chatbubbles-outline" as IconName,
                }))}
                selected={draft.languages}
                onPress={(l) =>
                  patch({ languages: toggle(draft.languages, l) })
                }
              />
              <OwnTags
                base={LANGUAGES}
                selected={draft.languages}
                onChange={(languages) => patch({ languages })}
                label="Annet språk"
                placeholder="F.eks. «Arabisk»"
              />
            </Field>
          </MoreOptions>
        </Shell>
      );

    case "plan":
      return (
        <Shell
          title="Hva skjer underveis?"
          subtitle="Valgfritt. Vises på siden til opplevelsen."
        >
          <Field label="Hva dere skal gjøre">
            <StepTimeline
              steps={draft.steps}
              max={MAX_STEPS}
              onChange={(steps) => patch({ steps })}
              onMove={(from, to) => patch((d) => moveStep(d, from, to))}
              onRemove={(i) => {
                const removed: RemovedStep = {
                  step: draft.steps[i] ?? "",
                  text: draft.stepTexts[i] ?? "",
                  photo: draft.stepPhotos[i] ?? null,
                };
                patch({
                  steps: draft.steps.filter((_, j) => j !== i),
                  stepTexts: draft.stepTexts.filter((_, j) => j !== i),
                  stepPhotos: draft.stepPhotos.filter((_, j) => j !== i),
                });
                // A step with something in it can be put back (HIG review
                // CREATE-11, 0840); an empty one just goes.
                if (removed.step || removed.text || removed.photo)
                  showToast({
                    title: `Steg ${i + 1} er fjernet`,
                    icon: "trash-outline",
                    action: {
                      label: "Angre",
                      onPress: () => patch((d) => restoreStep(d, i, removed)),
                    },
                  });
              }}
              renderField={(i) => (
                <View className="gap-2">
                  <Input
                    label={`Steg ${i + 1}`}
                    placeholder="F.eks. «Vi hilser på hverandre»"
                    value={draft.steps[i] ?? ""}
                    onChangeText={(t) =>
                      patch({
                        steps: draft.steps.map((x, j) => (j === i ? t : x)),
                      })
                    }
                    maxLength={60}
                    returnKeyType="next"
                    onSubmitEditing={() => stepTextRefs.current[i]?.focus()}
                  />
                  {/* The step's text on the page (user 2026-12-17: every
                      detail the page shows). */}
                  <Input
                    label={`Beskrivelse av steg ${i + 1}`}
                    placeholder="Hva skjer i dette steget?"
                    inputRef={(r) => {
                      stepTextRefs.current[i] = r;
                    }}
                    value={draft.stepTexts[i] ?? ""}
                    onChangeText={(t) => {
                      const texts = draft.steps.map(
                        (_, j) => draft.stepTexts[j] ?? "",
                      );
                      texts[i] = t;
                      patch({ stepTexts: texts });
                    }}
                    helper={`Valgfritt · ${(draft.stepTexts[i] ?? "").length}/200`}
                    multiline
                    maxLength={200}
                  />
                  <StepPhotoRow
                    step={i}
                    draft={draft}
                    onChange={(p) => {
                      const next = draft.steps.map(
                        (_, j) => draft.stepPhotos[j] ?? null,
                      );
                      next[i] = p;
                      patch({ stepPhotos: next });
                    }}
                    onAdd={(uri) => {
                      const idx =
                        photoPool(draft.kind).length + draft.ownPhotos.length;
                      const next = draft.steps.map(
                        (_, j) => draft.stepPhotos[j] ?? null,
                      );
                      next[i] = idx;
                      patch({
                        ownPhotos: [...draft.ownPhotos, uri],
                        stepPhotos: next,
                      });
                    }}
                  />
                </View>
              )}
            />
          </Field>
          <MoreOptions
            names={["Hva er inkludert"]}
            filled={draft.included.length > 0}
          >
            <View className="flex-row items-end gap-2">
              <View className="flex-1">
                <Input
                  label="Hva er inkludert"
                  placeholder="F.eks. «En kopp kaffe»"
                  value={newItem}
                  onChangeText={setNewItem}
                  maxLength={50}
                  returnKeyType="done"
                  onSubmitEditing={addItem}
                />
              </View>
              <View className="pb-1">
                <Button
                  label="Legg til"
                  variant="secondary"
                  disabled={newItem.trim().length < 2}
                  onPress={addItem}
                />
              </View>
            </View>
            {draft.included.length ? (
              <View className="flex-row flex-wrap gap-2">
                {draft.included.map((it) => (
                  <UIPressable
                    key={it}
                    accessibilityRole="button"
                    accessibilityLabel={`Fjern ${it}`}
                    onPress={() =>
                      patch({
                        included: draft.included.filter((x) => x !== it),
                      })
                    }
                    contentClassName="flex-row items-center gap-2 rounded-full bg-surfaceMuted px-3 py-2"
                  >
                    <Text variant="caption" weight="medium">
                      {it}
                    </Text>
                    <Icon name="close" size="sm" tone="muted" />
                  </UIPressable>
                ))}
              </View>
            ) : null}
          </MoreOptions>
        </Shell>
      );

    case "review":
      return <ReviewStep draft={draft} patch={patch} onEdit={onEdit} />;

    default:
      return null;
  }
}
