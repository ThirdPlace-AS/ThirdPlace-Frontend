// Controls made for the questions in Legg til (user 2026-12-16: «change the
// ui controls for something that is customized to each question»). Every
// choice used to be the same row of chips; each question now gets the
// control that fits its answer: cards that explain a choice, tiles with a
// picture for a pick among a few kinds, a counter for a number of places,
// time-of-day cards for a start time, a meter for a level and a numbered
// timeline for a programme.
import {
  createContext,
  Fragment,
  useContext,
  useId,
  useRef,
  useState,
  type ReactNode,
  type ComponentRef,
} from "react";
import { ScrollView, TextInput, View, type HostInstance } from "react-native";

import { foldText } from "@/components/map/services/mapSearch";
import { InterestPicker } from "@/components/pickers/InterestPicker";
import {
  needsDoneBar,
  KeyboardDoneBar,
  LINK_SLOP,
  CheckboxMark,
  ChipGroup,
  Icon,
  IconButton,
  Input,
  ListRow,
  PinGlyph,
  Pressable,
  RadioMark,
  SearchBar,
  Sheet,
  Text,
  type IconName,
  type PinGlyphName,
} from "@/components/ui";
import {
  CategoryArt,
  hasCategoryArt,
} from "@/components/illustrations/CategoryArt";
import { useThemeColors } from "@/theme";
import { fontFamilyFor } from "@/theme/fonts";

import { FIELD_ERRORS, type FieldKey } from "./types";

export type Choice = {
  value: string;
  /** What the card or tile says; the value when left out. */
  title?: string;
  hint?: string;
  icon?: IconName;
};

const titleOf = (c: Choice) => c.title ?? c.value;

// The frame of a picked card or tile: an ink border, doubled inside so the
// card keeps its size (the onboarding's picked look).
function PickedFrame({ on }: { on: boolean }) {
  if (!on) return null;
  return (
    <View
      pointerEvents="none"
      className="absolute inset-0 rounded-md border border-ink"
    />
  );
}

/**
 * One card per choice, full width, with an icon, a title and a line that
 * says what the choice means (Hvem kan bli med?, Avbestilling): the
 * explanation sits on the choice instead of in a legend under the chips.
 */
export function ChoiceCards({
  choices,
  value,
  onChange,
  label,
}: {
  choices: readonly Choice[];
  value: string | null;
  onChange: (value: string) => void;
  /** The question, for a screen reader. */
  label: string;
}) {
  return (
    <View
      className="gap-2"
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
    >
      {choices.map((c) => {
        const on = value === c.value;
        return (
          <Pressable
            key={c.value}
            accessibilityRole="radio"
            accessibilityLabel={
              c.hint ? `${titleOf(c)}. ${c.hint}` : titleOf(c)
            }
            accessibilityState={{ checked: on }}
            onPress={() => onChange(c.value)}
            press="card"
            contentClassName={`min-h-14 flex-row items-center gap-3 rounded-md border bg-surface px-4 py-3 ${
              on ? "border-ink" : "border-line"
            }`}
          >
            {c.icon ? (
              <View
                className={`h-10 w-10 items-center justify-center rounded-full ${
                  on ? "bg-ink" : "bg-surfaceMuted"
                }`}
              >
                <Icon name={c.icon} size="md" tone={on ? "onInk" : "ink"} />
              </View>
            ) : null}
            <View className="flex-1 gap-1">
              <Text variant="body" weight="semibold">
                {titleOf(c)}
              </Text>
              {c.hint ? (
                <Text variant="caption" tone="muted">
                  {c.hint}
                </Text>
              ) : null}
            </View>
            <RadioMark checked={on} />
            <PickedFrame on={on} />
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * A grid of tiles with a picture (the category's drawing, else an icon) for
 * a pick among a few kinds: Kategori, Vibes, Språk, Sesong, the place's
 * features. One pick (`multiple` off) or several.
 */
export function ChoiceTiles({
  choices,
  selected,
  onPress,
  multiple = false,
  columns = 3,
  art = false,
  label,
  disabled = [],
}: {
  choices: readonly Choice[];
  selected: readonly string[];
  onPress: (value: string) => void;
  multiple?: boolean;
  columns?: 2 | 3;
  /** Draw the category art for a choice that has one. */
  art?: boolean;
  label: string;
  /** Choices that cannot be picked now (a start time already gone today,
   *  controls review 2026-12-24, item 69): dimmed, announced as unavailable. */
  disabled?: readonly string[];
}) {
  const rows: Choice[][] = [];
  for (let i = 0; i < choices.length; i += columns)
    rows.push(choices.slice(i, i + columns));
  return (
    <View
      className="gap-2"
      accessibilityRole={multiple ? undefined : "radiogroup"}
      accessibilityLabel={label}
    >
      {rows.map((row, r) => (
        <View key={r} className="flex-row gap-2">
          {row.map((c) => {
            const on = selected.includes(c.value);
            const off = disabled.includes(c.value);
            const drawn = art && hasCategoryArt(c.value);
            return (
              <Pressable
                key={c.value}
                className="flex-1"
                fill
                accessibilityRole={multiple ? "checkbox" : "radio"}
                accessibilityLabel={
                  c.hint ? `${titleOf(c)}. ${c.hint}` : titleOf(c)
                }
                accessibilityState={{ checked: on, disabled: off }}
                disabled={off}
                onPress={() => onPress(c.value)}
                press="card"
                contentClassName={`items-center justify-center gap-2 rounded-md border px-2 py-3 ${
                  on ? "border-ink bg-surfaceMuted" : "border-line bg-surface"
                }`}
                contentStyle={{ minHeight: columns === 3 ? 96 : 84 }}
              >
                {drawn ? (
                  <CategoryArt name={c.value} size={40} />
                ) : c.icon ? (
                  <Icon name={c.icon} size="lg" tone="ink" />
                ) : null}
                <Text
                  variant="caption"
                  weight="semibold"
                  className="text-center"
                  numberOfLines={2}
                >
                  {titleOf(c)}
                </Text>
                {c.hint ? (
                  <Text
                    variant="caption"
                    tone="muted"
                    className="text-center"
                    numberOfLines={2}
                  >
                    {c.hint}
                  </Text>
                ) : null}
                {multiple ? (
                  <View className="absolute right-2 top-2">
                    <CheckboxMark checked={on} />
                  </View>
                ) : null}
                <PickedFrame on={on} />
              </Pressable>
            );
          })}
          {/* Spacers keep a short last row's tiles the size of the others. */}
          {Array.from({ length: columns - row.length }, (_, i) => (
            <View key={`gap${i}`} className="flex-1" />
          ))}
        </View>
      ))}
    </View>
  );
}

/**
 * A number of places: − and + around the number, which can also be typed,
 * and a few common sizes under it. Empty until a number is given.
 */
export function CountStepper({
  value,
  onChange,
  unit,
  presets,
  label,
  error,
  max = 9999,
}: {
  value: string;
  onChange: (value: string) => void;
  /** «plasser». */
  unit: string;
  presets: readonly number[];
  label: string;
  error?: string;
  max?: number;
}) {
  const doneBarId = useId();
  const doneBar = needsDoneBar("number-pad");
  const n = value ? Number(value) : 0;
  const set = (v: number) =>
    onChange(String(Math.max(1, Math.min(max, Math.round(v)))));
  return (
    <View className="gap-3">
      <View
        className={`flex-row items-center gap-3 rounded-md border bg-surface px-3 py-3 ${
          error ? "border-danger" : "border-edge"
        }`}
      >
        <IconButton
          icon="remove"
          label={`Færre ${unit}`}
          variant="outline"
          size="lg"
          disabled={n <= 1}
          onPress={() => set(n - 1)}
        />
        <View className="flex-1 items-center">
          {/* The empty field's dash is drawn, not a placeholder: TalkBack
              reads a placeholder in place of the field's name («En dash.
              Edit box», walk 0996). */}
          <View>
            {value ? null : (
              <View
                className="absolute inset-0 items-center justify-center"
                pointerEvents="none"
              >
                <Text
                  variant="display"
                  tone="muted"
                  accessible={false}
                  importantForAccessibility="no"
                >
                  –
                </Text>
              </View>
            )}
            <TextInput
              accessibilityLabel={label}
              value={value}
              onChangeText={(t) => onChange(t.replace(/\D/g, "").slice(0, 4))}
              keyboardType="number-pad"
              inputAccessoryViewID={doneBar ? doneBarId : undefined}
              maxLength={4}
              className="min-w-16 text-center text-display text-ink"
              style={{ fontFamily: fontFamilyFor("bold") }}
            />
          </View>
          <Text variant="caption" tone="muted">
            {unit}
          </Text>
          {doneBar ? <KeyboardDoneBar nativeID={doneBarId} /> : null}
        </View>
        <IconButton
          icon="add"
          label={`Flere ${unit}`}
          variant="outline"
          size="lg"
          disabled={n >= max}
          onPress={() => set(n + 1)}
        />
      </View>
      {error ? (
        <View
          accessibilityLiveRegion="polite"
          className="flex-row items-center gap-2"
        >
          <Icon name="alert-circle-outline" size="sm" tone="danger" />
          <Text variant="caption" tone="danger" className="flex-1">
            {error}
          </Text>
        </View>
      ) : null}
      <View className="flex-row gap-2">
        {presets.map((p) => {
          const on = n === p;
          return (
            <Pressable
              key={p}
              className="flex-1"
              // One of a few sizes: read as a choice with its state (walk
              // 0996: «4 plasser. Button» said nothing when picked).
              accessibilityRole="radio"
              accessibilityLabel={`${p} ${unit}`}
              accessibilityState={{ checked: on }}
              onPress={() => set(p)}
              // About 36 tall: 6 above and below make 48 (HIG review, 0836).
              hitSlop={{ top: 6, bottom: 6 }}
              press="small"
              contentClassName={`items-center rounded-full border py-2 ${
                on ? "border-ink bg-ink" : "border-edge bg-surface"
              }`}
            >
              <Text variant="label" tone={on ? "onInk" : "ink"}>
                {String(p)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/**
 * A level among three (Energinivå): bars that rise from low to high, the
 * picked one and those under it filled, so the answer reads as an amount.
 */
export function LevelMeter({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly string[];
  value: string | null;
  onChange: (value: string) => void;
  label: string;
}) {
  const at = value ? options.indexOf(value) : -1;
  return (
    <View
      className="flex-row gap-2"
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
    >
      {options.map((o, i) => {
        const on = i === at;
        return (
          <Pressable
            key={o}
            className="flex-1"
            fill
            accessibilityRole="radio"
            accessibilityLabel={o}
            accessibilityState={{ checked: on }}
            onPress={() => onChange(o)}
            press="card"
            contentClassName={`items-center gap-2 rounded-md border px-2 pb-3 pt-4 ${
              on ? "border-ink bg-surfaceMuted" : "border-line bg-surface"
            }`}
          >
            <View className="h-8 flex-row items-end gap-1">
              {options.map((_, b) => (
                <View
                  key={b}
                  className={`w-2 rounded-xs ${
                    b <= i && i <= at
                      ? "bg-ink"
                      : b <= i
                        ? "bg-muted"
                        : "bg-line"
                  }`}
                  style={{ height: 10 + b * 11 }}
                />
              ))}
            </View>
            <Text variant="caption" weight="semibold">
              {o}
            </Text>
            <PickedFrame on={on} />
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * The programme as a numbered timeline: a dot per step on a line, the
 * step's field beside it, a cross to take it out, arrows to move it (HIG
 * review CREATE-10, as the photos move), and a last dot to add one more.
 */
export function StepTimeline({
  steps,
  onChange,
  max,
  renderField,
  onRemove,
  onMove,
}: {
  steps: readonly string[];
  onChange: (steps: string[]) => void;
  max: number;
  renderField: (i: number) => ReactNode;
  /** Removes step i (and anything kept beside it); else the title only. */
  onRemove?: (i: number) => void;
  /** Moves step `from` to `to` (and anything kept beside it). */
  onMove?: (from: number, to: number) => void;
}) {
  const canAdd = steps.length < max;
  return (
    <View>
      {steps.map((_, i) => (
        <Fragment key={i}>
          <View className="flex-row gap-3">
            <View className="items-center">
              <View className="h-8 w-8 items-center justify-center rounded-full bg-ink">
                <Text variant="caption" weight="bold" tone="onInk">
                  {String(i + 1)}
                </Text>
              </View>
              {i < steps.length - 1 || canAdd ? (
                <View className="w-px flex-1 bg-line" />
              ) : null}
            </View>
            <View className="flex-1 flex-row items-start gap-1 pb-4">
              <View className="flex-1">{renderField(i)}</View>
              {steps.length > 1 ? (
                <View className="items-center">
                  <IconButton
                    icon="close"
                    label={`Fjern steg ${i + 1}`}
                    size="sm"
                    onPress={() =>
                      onRemove
                        ? onRemove(i)
                        : onChange(steps.filter((__, j) => j !== i))
                    }
                  />
                  {onMove ? (
                    <>
                      <IconButton
                        icon="arrow-up"
                        label={`Flytt steg ${i + 1} opp`}
                        size="sm"
                        disabled={i === 0}
                        onPress={() => onMove(i, i - 1)}
                      />
                      <IconButton
                        icon="arrow-down"
                        label={`Flytt steg ${i + 1} ned`}
                        size="sm"
                        disabled={i === steps.length - 1}
                        onPress={() => onMove(i, i + 1)}
                      />
                    </>
                  ) : null}
                </View>
              ) : null}
            </View>
          </View>
        </Fragment>
      ))}
      {canAdd ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => onChange([...steps, ""])}
          className="self-start"
          contentClassName="flex-row items-center gap-3"
          press="card"
        >
          <View className="h-8 w-8 items-center justify-center rounded-full border border-dashed border-line">
            <Icon name="add" size="sm" tone="ink" />
          </View>
          <Text variant="label">Legg til et steg</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// What you type is kept tidy: one space between words, trimmed.
export const tidyTag = (t: string) => t.trim().replace(/\s+/g, " ");
export const OWN_TAG_MAX = 5;
export const OWN_TAG_LENGTH = 24;

// Your own answers on a list of choices (A2 plan 2026-12-16: «the tools to
// add any type and customise it however they want»). The list's own tiles
// stay; what you add shows as chips you can remove, and «Legg til egen»
// opens a one-line field. Up to five, 24 characters each: room on a card,
// not a product rule.
export function OwnTags({
  base,
  selected,
  onChange,
  label,
  placeholder,
}: {
  /** The list's own choices; everything else in `selected` is yours. */
  base: readonly string[];
  selected: readonly string[];
  onChange: (next: string[]) => void;
  /** The field's label, e.g. «Egen fasilitet». */
  label: string;
  placeholder: string;
}) {
  const own = selected.filter((v) => !base.includes(v));
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const tidy = tidyTag(text);
  const taken = selected.some((v) => foldText(v) === foldText(tidy));
  // A typed name of one of the list's own tiles selects that tile (#15).
  const tile = base.find((b) => foldText(b) === foldText(tidy));
  const add = () => {
    if (tidy.length < 2 || taken) return;
    onChange([...selected, tile ?? tidy]);
    setText("");
    setOpen(false);
  };
  return (
    <View className="gap-3">
      {own.length > 0 ? (
        <View className="flex-row flex-wrap gap-2">
          {own.map((v) => (
            <Pressable
              key={v}
              accessibilityRole="button"
              accessibilityLabel={`Fjern ${v}`}
              onPress={() => onChange(selected.filter((x) => x !== v))}
              contentClassName="flex-row items-center gap-2 rounded-full border border-ink bg-surfaceMuted px-3 py-2"
            >
              <Text variant="caption" weight="semibold">
                {v}
              </Text>
              <Icon name="close" size="sm" tone="muted" />
            </Pressable>
          ))}
        </View>
      ) : null}
      {open ? (
        // «Legg til» and the close button sit inside the field (phone checks
        // of 0802 and 0808: buttons beside or under it ended up squeezed or
        // behind the keyboard), so they show wherever the field shows.
        <Input
          label={label}
          placeholder={placeholder}
          value={text}
          onChangeText={setText}
          maxLength={OWN_TAG_LENGTH}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={add}
          error={taken && tidy ? "Den er allerede med." : undefined}
          trailingWidth={136}
          trailing={
            <View className="flex-row items-center pr-1">
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: tidy.length < 2 || taken }}
                disabled={tidy.length < 2 || taken}
                onPress={add}
                hitSlop={LINK_SLOP}
                contentClassName="px-2 py-2"
              >
                <Text
                  variant="label"
                  tone={tidy.length < 2 || taken ? "muted" : undefined}
                >
                  Legg til
                </Text>
              </Pressable>
              <IconButton
                icon="close"
                label="Avbryt"
                onPress={() => {
                  setText("");
                  setOpen(false);
                }}
              />
            </View>
          }
        />
      ) : own.length < OWN_TAG_MAX ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Legg til egen, ${label}`}
          onPress={() => setOpen(true)}
          className="self-start"
          contentClassName="flex-row items-center gap-3"
          press="card"
        >
          <View className="h-8 w-8 items-center justify-center rounded-full border border-dashed border-line">
            <Icon name="add" size="sm" tone="ink" />
          </View>
          <Text variant="label">Legg til egen</Text>
        </Pressable>
      ) : (
        <Text variant="caption" tone="muted">
          {`Du har lagt til ${OWN_TAG_MAX} egne.`}
        </Text>
      )}
    </View>
  );
}

// Kategori for a place or an experience (A2): the six common tiles, then a
// row under them for every other kind: a sheet with each interest in the
// catalogue (search, the eight categories); what you type in the search is
// also offered as a name of your own. What you pick there shows on that
// row, picked.
// With `kinds` (a place, critique 2026-12-16 slice 6) the sheet lists those
// kinds of place instead of interests, and the same search offers the typed
// word as your own.
export function CategoryTiles({
  common,
  kinds,
  value,
  onChange,
}: {
  common: readonly string[];
  kinds?: readonly string[];
  value: string | null;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [own, setOwn] = useState("");
  const extra = value && !common.includes(value) ? value : null;
  const close = () => {
    setOwn("");
    setOpen(false);
  };
  const pickOwn = (typed: string) => {
    const t = tidyTag(typed);
    if (t.length < 2) return;
    onChange(t);
    close();
  };
  // A name of your own, offered once two letters are typed.
  const ownRow = (typed: string) => {
    const t = tidyTag(typed);
    return t.length >= 2 ? (
      <ListRow
        variant="sheet"
        icon="add-circle-outline"
        title={`Bruk «${t}»`}
        chevron={false}
        onPress={() => pickOwn(typed)}
      />
    ) : null;
  };
  return (
    <>
      <ChoiceTiles
        label="Kategori"
        art
        choices={common.map((c) => ({
          value: c,
          icon: "pricetags-outline" as IconName,
        }))}
        selected={value ? [value] : []}
        onPress={onChange}
      />
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: !!extra }}
        accessibilityLabel={
          extra ? `${extra}. Endre kategori` : "Flere kategorier. Alle typer"
        }
        onPress={() => setOpen(true)}
        press="card"
        contentClassName={`flex-row items-center gap-3 rounded-md border px-4 py-3 ${
          extra ? "border-ink bg-surfaceMuted" : "border-line bg-surface"
        }`}
      >
        <Icon
          name={extra ? "pricetag-outline" : "apps-outline"}
          size="md"
          tone="ink"
        />
        <View className="flex-1">
          <Text variant="label">{extra ?? "Flere kategorier"}</Text>
          <Text variant="caption" tone="muted">
            {extra ? "Trykk for å endre" : "Alle typer, eller skriv din egen"}
          </Text>
        </View>
        <Icon name="chevron-forward" size="md" tone="muted" />
        <PickedFrame on={!!extra} />
      </Pressable>
      {/* The long-picker template (sheets review 2026-12-24): tall, one
          search pinned on top, the list scrolling under it and your own
          name last, as the search’s «Bruk «…»» row (it was a second text
          field above the search). */}
      <Sheet visible={open} onClose={close} title="Velg kategori" fullHeight>
        {kinds ? (
          <View className="flex-1 gap-3">
            <SearchBar
              size="sm"
              value={own}
              onChangeText={setOwn}
              placeholder="F.eks. «Bakeri»"
              accessibilityLabel="Søk, eller skriv det selv"
              maxLength={OWN_TAG_LENGTH}
              onSubmit={() => pickOwn(own)}
            />
            <ScrollView
              className="flex-1"
              contentContainerClassName="gap-4 pb-4"
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              <KindList
                kinds={kinds}
                query={own}
                value={value}
                onPick={(k) => {
                  onChange(k);
                  close();
                }}
              />
              {ownRow(own)}
            </ScrollView>
          </View>
        ) : (
          <InterestPicker
            fill
            value={value ? [value] : []}
            onToggle={(l) => {
              onChange(l);
              close();
            }}
            footer={ownRow}
            maxLength={OWN_TAG_LENGTH}
          />
        )}
      </Sheet>
    </>
  );
}

function KindList({
  kinds,
  query,
  value,
  onPick,
}: {
  kinds: readonly string[];
  query: string;
  value: string | null;
  onPick: (kind: string) => void;
}) {
  const q = foldText(query.trim());
  const shown = q ? kinds.filter((k) => foldText(k).includes(q)) : kinds;
  if (shown.length === 0) return null;
  return (
    <View className="gap-2">
      <Text variant="title" accessibilityRole="header">
        {q ? "Treff" : "Alle typer steder"}
      </Text>
      <ChipGroup
        label="Type sted"
        options={[...shown]}
        value={value}
        onChange={onPick}
      />
    </View>
  );
}

export type Idea = { name: string; interest: string; glyph: PinGlyphName };

// Somewhere to start a group from (A2: Discord's templates, «Create my
// own»): a few ideas, each a name to change and the interest it is about.
// Nothing about rules or who can join is filled in.
export function IdeaTiles({
  ideas,
  picked,
  onPick,
}: {
  ideas: readonly Idea[];
  /** The idea the name still equals: shown picked, the others switch. */
  picked?: string;
  onPick: (idea: Idea) => void;
}) {
  const c = useThemeColors();
  const rows: Idea[][] = [];
  for (let i = 0; i < ideas.length; i += 3) rows.push(ideas.slice(i, i + 3));
  return (
    <View className="gap-3">
      <View className="gap-2">
        {rows.map((row, r) => (
          <View key={r} className="flex-row gap-2">
            {row.map((idea) => (
              <Pressable
                key={idea.name}
                className="flex-1"
                fill
                accessibilityRole="button"
                accessibilityLabel={`Start fra ${idea.name}`}
                accessibilityState={{ selected: picked === idea.name }}
                onPress={() => onPick(idea)}
                press="card"
                contentClassName={`items-center justify-center gap-2 rounded-md bg-surface px-2 py-3 ${
                  picked === idea.name
                    ? "border-2 border-ink"
                    : "border border-line"
                }`}
                contentStyle={{ minHeight: 88 }}
              >
                <PinGlyph name={idea.glyph} size={28} color={String(c.ink)} />
                <Text
                  variant="caption"
                  weight="semibold"
                  className="text-center"
                  numberOfLines={2}
                >
                  {idea.name}
                </Text>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

// «Flere valg» (A2 plan 2026-12-16): the optional fields of a step fold
// under one row, so a screen shows what it needs first. It opens by itself
// when one of them already holds something (a copied draft, Endre from Se
// over), so nothing filled in is hidden.
// The wizard's way to scroll a just-opened section into view (critique
// 2026-12-16); a no-op outside the wizard.
export const RevealContext = createContext<(node: HostInstance | null) => void>(
  () => {},
);

// Required questions mark themselves for «Neste» (controls review
// 2026-12-24, item 62): each registers where it sits, so an unfinished step
// scrolls to the first one missing, and after a nudge it says what is
// missing under it. A no-op outside the wizard.
export type FieldAnchors = {
  register: (key: FieldKey, node: HostInstance | null) => void;
  /** The step's empty required questions after a «Neste»; else none. */
  missing: readonly FieldKey[];
};

export const FieldAnchorContext = createContext<FieldAnchors>({
  register: () => {},
  missing: [],
});

export function FieldAnchor({
  field,
  message,
  ownError = false,
  children,
}: {
  field: FieldKey;
  /** The error line, when the generic one does not fit this step. */
  message?: string;
  /** The control already shows its own error line (Input, CountStepper). */
  ownError?: boolean;
  children: ReactNode;
}) {
  const { register, missing } = useContext(FieldAnchorContext);
  const show = !ownError && missing.includes(field);
  return (
    <View ref={(node) => register(field, node)} className="gap-2">
      {children}
      {show ? (
        <View
          accessibilityLiveRegion="polite"
          className="flex-row items-center gap-2"
        >
          <Icon name="alert-circle-outline" size="sm" tone="danger" />
          <Text variant="caption" tone="danger" className="flex-1">
            {message ?? FIELD_ERRORS[field]}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export function MoreOptions({
  names,
  filled,
  children,
  title = "Flere valg",
}: {
  names: readonly string[];
  filled?: boolean;
  children: ReactNode;
  /** The row's heading (the photo step's «Eksempelbilder»). */
  title?: string;
}) {
  const [open, setOpen] = useState(!!filled);
  // Filled later (a seeded edit, an import): open then too (#5).
  const [wasFilled, setWasFilled] = useState(!!filled);
  if (!!filled !== wasFilled) {
    setWasFilled(!!filled);
    if (filled) setOpen(true);
  }
  const reveal = useContext(RevealContext);
  const box = useRef<ComponentRef<typeof View>>(null);
  return (
    <View ref={box} className="gap-gutter">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${title}: ${names.join(", ")}`}
        onPress={() => {
          if (!open) reveal(box.current);
          setOpen(!open);
        }}
        press="card"
        contentClassName="flex-row items-center gap-3 border-t border-line pt-4"
      >
        <View className="flex-1 gap-1">
          <Text variant="label">{title}</Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {names.join(" · ")}
          </Text>
        </View>
        <Icon
          name={open ? "chevron-up" : "chevron-down"}
          size="md"
          tone="muted"
        />
      </Pressable>
      {open ? <View className="gap-gutter">{children}</View> : null}
    </View>
  );
}
