import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Keyboard,
  ScrollView,
  type ScrollViewInstance,
  type HostInstance,
} from "react-native";

import {
  Button,
  FadeSwap,
  KeyboardAvoider,
  pageBody,
  Screen,
  StepHeader,
  StickyFooter,
} from "@/components/ui";
import { DiscardChangesSheet } from "@/components/DiscardChangesSheet";
import { haptics } from "@/lib/haptics";
import { getMyProfile } from "@/lib/myProfile";
import { goBackOr } from "@/lib/navigation";
import { setAddFlowOpen } from "@/lib/addFlow";
import { keepFocusedInView } from "@/lib/keepFocusedInView";
import { useStepBack } from "@/lib/useStepBack";
import { experienceById } from "@/fixtures";
import {
  createExperience,
  createGroup,
  submitPlace,
  updateExperience,
} from "@/fixtures/created";

import {
  type AddDraft,
  type AddKind,
  advanceHint,
  EMPTY_DRAFT,
  type FieldKey,
  missingFields,
  type StepKey,
  stepsFor,
} from "./types";
import { FieldAnchorContext, RevealContext } from "./controls";
import { FooterReason } from "./FooterReason";
import { saveAddDraft, takeAddDraft, useAddDraft } from "./draftStore";
import {
  type DraftPatch,
  draftPhoto,
  experienceInput,
  GROUP_POOL,
} from "./wizardData";
import { editOf } from "./StartFrom";
import { SubmittedState } from "./ReviewSteps";
import { StepBody } from "./StepBody";
import { firstOpenStep, KindMenu, SaveDraftSheet } from "./KindMenu";
import { presentation } from "@/theme";

export { moveStep, restoreStep } from "./wizardData";
export { withStepPhotos } from "./StartFrom";

// Sted or Opplevelse. A place takes 5 steps and ends in "Send inn til
// vurdering" (places are reviewed manually); an experience takes 7 steps and
// ends in "Publiser opplevelsen". The end state confirms in product voice
// (founder decision 2026-11-06); BLOCKED_CONTRACT_GAP: nothing is persisted.
export function AddWizard() {
  const [draft, setDraft] = useState<AddDraft>(EMPTY_DRAFT);
  const [stepIndex, setStepIndex] = useState(0);
  // Close the keyboard before the step changes, while its field is still
  // mounted (phone check 2026-12-16: dismissing after the commit found no
  // focused field, and the keyboard stayed over the next step).
  const goToStep = useCallback((to: number | ((i: number) => number)) => {
    Keyboard.dismiss();
    setStepIndex(to);
  }, []);
  // A step's keyboard closes with it (review 2026-11-18 O1: the numeric
  // keyboard from Fødselsdag stayed open on the next steps).
  // «Neste» on an unfinished step (Add review 2026-12-15): it stays
  // pressable, says what is missing in red above it, marks the field and
  // scrolls the step to its top, where the missing part starts.
  // Kept per step, so the next step starts calm.
  const [nudgedAt, setNudgedAt] = useState<string | null>(null);
  const nudgeKey = `s${stepIndex}`;
  const nudged = nudgedAt === nudgeKey;
  // A new listing starts calm: the nudge from one left on the menu does not
  // carry over (phone walk 2026-12-17: Sted opened with «Minst 3 tegn.» red
  // after Neste on an empty Gruppe).
  const [nudgeKind, setNudgeKind] = useState(draft.kind);
  if (nudgeKind !== draft.kind) {
    setNudgeKind(draft.kind);
    setNudgedAt(null);
  }
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  // The scroll view's last height: the keyboard's padding shrinks it.
  const viewH = useRef(0);
  // A section opened under the keyboard showed no change (critique
  // 2026-12-16): bring its top up under the header.
  const reveal = useCallback((node: HostInstance | null) => {
    const list = scrollRef.current as unknown as HostInstance | null;
    if (!node || !list) return;
    setTimeout(() => {
      list.measureInWindow((_x, listTop) => {
        node.measureInWindow((_nx, top) => {
          if (typeof top !== "number" || typeof listTop !== "number") return;
          scrollRef.current?.scrollTo({
            y: Math.max(0, scrollY.current + top - listTop - 16),
            animated: true,
          });
        });
      });
    }, 50);
  }, []);
  // Where each required question sits, for «Neste» (controls review
  // 2026-12-24, item 62).
  const anchors = useRef(new Map<FieldKey, HostInstance>());
  const registerAnchor = useCallback(
    (key: FieldKey, node: HostInstance | null) => {
      if (node) anchors.current.set(key, node);
      else anchors.current.delete(key);
    },
    [],
  );
  useEffect(() => {
    Keyboard.dismiss();
  }, [stepIndex]);
  const [submitted, setSubmitted] = useState(false);
  // The tab bar steps aside while a listing is being filled in
  // (src/lib/addFlow.ts); the chooser and the success page keep it.
  const flowOpen = !!draft.kind && !submitted;
  useEffect(() => {
    setAddFlowOpen(flowOpen);
  }, [flowOpen]);
  useEffect(() => () => setAddFlowOpen(false), []);
  // Ids of what the submit created (group + its chat, or the experience).
  const [created, setCreated] = useState<{
    groupId?: string;
    chatId?: string;
    experienceId?: string;
  }>({});
  // Kalender "Rediger" → /add?edit=<id>&at=<stamp>: seed the draft once per
  // request (the tab stays mounted, so a stamp tells repeat taps apart).
  // Importer innhold → /add?link=<url>&at=<stamp>: a new experience draft
  // with the link in Beskrivelse (Add review 2026-12-15: it toasted
  // «Importert» and opened the menu with nothing filled in).
  // «Send inn nytt sted» / «Legg til en opplevelse» → /add?kind=<kind>:
  // that flow's first step (controls review 2026-12-24, item 65: the links
  // opened the menu).
  const { edit, link, kind, at } = useLocalSearchParams<{
    edit?: string;
    link?: string;
    kind?: string;
    at?: string;
  }>();
  const kindParam = isAddKind(kind) ? kind : undefined;
  const editKey = edit
    ? `${edit}:${at ?? ""}`
    : link
      ? `link:${link}:${at ?? ""}`
      : kindParam
        ? `kind:${kindParam}:${at ?? ""}`
        : undefined;
  const [seeded, setSeeded] = useState<string | undefined>(undefined);
  const [editing, setEditing] = useState(false);
  // Opened straight on a flow from another page (`?kind=`: Arbeidsflate,
  // Bli Skaper, Kalender, Innleveringer): its first step's back returns to
  // that page, not to a menu the person never saw (walk 2026-12-26).
  const [fromShortcut, setFromShortcut] = useState(false);
  // What the draft started as (a kind just picked, or the experience being
  // edited): the first step's back asks before dropping anything typed
  // since (review 2026-11-18 E-06/IJ11).
  const [baseline, setBaseline] = useState<AddDraft>(EMPTY_DRAFT);
  const [askDiscard, setAskDiscard] = useState(false);
  const [askSave, setAskSave] = useState(false);
  // «Endre» on the last step opened this step (review PR-07, 0525): its
  // button and back return to the preview, not to the next or previous step.
  const [fromReview, setFromReview] = useState(false);
  // A Rediger or Importer request while a listing is being written asks
  // first (review 2026-12-19, Legg til #1: it replaced the draft).
  const [pendingSeed, setPendingSeed] = useState<SeedRequest | null>(null);
  const seed = (req: SeedRequest) => {
    const source = req.edit ? experienceById(req.edit) : undefined;
    if (!req.edit && !req.link && req.kind) {
      const start: AddDraft = { ...EMPTY_DRAFT, kind: req.kind };
      setDraft(start);
      setBaseline(start);
      setEditing(false);
      setFromShortcut(true);
    } else if (!req.edit && req.link) {
      const start: AddDraft = { ...EMPTY_DRAFT, kind: "experience" };
      setDraft({ ...start, summary: req.link });
      setBaseline(start);
      setEditing(false);
      setFromShortcut(false);
    } else if (source) {
      const start = editOf(source);
      setDraft(start);
      setBaseline(start);
      setEditing(true);
      setFromShortcut(false);
    } else return;
    goToStep(0);
    setSubmitted(false);
    // Nothing from the listing before carries over (#2).
    setFromReview(false);
    setNudgedAt(null);
    setCreated({});
  };
  if (editKey && editKey !== seeded) {
    setSeeded(editKey);
    const dirty =
      !submitted &&
      !!draft.kind &&
      JSON.stringify(draft) !== JSON.stringify(baseline);
    if (dirty) setPendingSeed({ edit, link, kind: kindParam });
    else seed({ edit, link, kind: kindParam });
  }

  const savedDraft = useAddDraft();
  const steps = stepsFor(draft.kind);
  const step = steps[Math.min(stepIndex, steps.length - 1)] ?? "kind";
  const patch = (p: DraftPatch) => {
    // A pick closes the keyboard (critique 2026-12-16: it stayed up while
    // chips were picked, leaving about 500 px of the step).
    if (
      typeof p !== "function" &&
      Object.keys(p).some((k) => PICK_KEYS.has(k as keyof AddDraft))
    )
      Keyboard.dismiss();
    setDraft((d) => ({ ...d, ...(typeof p === "function" ? p(d) : p) }));
  };

  const reset = () => {
    setDraft(EMPTY_DRAFT);
    goToStep(0);
    setSubmitted(false);
    setEditing(false);
    setCreated({});
    setFromReview(false);
    setFromShortcut(false);
  };

  const clear = () => {
    setDraft(EMPTY_DRAFT);
    setEditing(false);
    setFromReview(false);
    setFromShortcut(false);
  };
  // Back from the first step: a new draft returns to "Hva vil du legge til?";
  // an edit came from Kalender's «Rediger», so it goes back there (0582),
  // and a flow opened from another page goes back to that page.
  const leaveFirstStep = () => {
    const goBack = editing || fromShortcut;
    clear();
    if (goBack) goBackOr("/map");
  };
  const toReview = () => {
    setFromReview(false);
    goToStep(steps.indexOf("review"));
  };
  const editPart = (asked: StepKey) => {
    // Pris sits on the places step (critique 2026-12-16).
    const part = asked === "price" ? "frame" : asked;
    const i = steps.indexOf(part);
    if (i < 0) return;
    setFromReview(true);
    goToStep(i);
  };
  const back = () => {
    if (fromReview && step !== "review") return toReview();
    if (stepIndex > 0) return goToStep((i) => i - 1);
    if (JSON.stringify(draft) !== JSON.stringify(baseline)) {
      // A new listing can be kept as a draft (critique 2026-12-16,
      // slice 8); an edit of a published experience only asks to discard.
      if (editing) setAskDiscard(true);
      else setAskSave(true);
      return;
    }
    leaveFirstStep();
  };
  // System back goes to the step before, like the header ←; on the first
  // step it returns to "Hva vil du legge til?" (0454), or out of an edit to
  // where «Rediger» was pressed (0582). Called before the
  // early returns so the hook order stays fixed.
  useStepBack(!submitted && !!draft.kind, back);
  // Leaving the success screen ends it (0464): the tab stays mounted, so the
  // next tap on Legg til showed the old "sendt inn" screen again. The edit
  // request stays seeded, so its params don't fill the wizard again.
  useFocusEffect(
    useCallback(() => {
      if (!submitted) return undefined;
      return () => {
        setDraft(EMPTY_DRAFT);
        setStepIndex(0);
        setSubmitted(false);
        setEditing(false);
        setFromShortcut(false);
        setCreated({});
      };
    }, [submitted]),
  );

  if (submitted && draft.kind) {
    return (
      <SubmittedState
        draft={draft}
        editing={editing}
        created={created}
        onReset={reset}
      />
    );
  }

  if (step === "kind") {
    return (
      <KindMenu
        onResume={() => {
          const d = takeAddDraft();
          if (!d?.kind) return;
          setDraft(d);
          setBaseline({ ...EMPTY_DRAFT, kind: d.kind });
          goToStep(firstOpenStep(d));
          setEditing(false);
          setFromReview(false);
          setFromShortcut(false);
        }}
        onPick={(kind) => {
          setDraft({ ...EMPTY_DRAFT, kind });
          setBaseline({ ...EMPTY_DRAFT, kind });
          goToStep(0);
          setEditing(false);
          setFromReview(false);
          setFromShortcut(false);
        }}
      />
    );
  }

  const isLast = step === "review";
  // Underveis is optional: while nothing is in it, its button says so
  // (Add review 2026-12-15, the onboarding's «Hopp over» pattern).
  const skippable =
    step === "plan" &&
    !fromReview &&
    draft.included.length === 0 &&
    draft.steps.every((x) => !x.trim());
  const hint = advanceHint(step, draft);
  // The first step opens without its name reason under the button (walk 4
  // 2026-12-25 #19: «Navnet trenger minst 3 tegn.» read as an error before
  // anything was typed): it shows once the name has been typed in or Neste
  // was pressed. Neste stays soft-disabled and its hint is still read out.
  const quietName = step === "about" && !nudged && draft.title.length === 0;
  const missing = nudged ? missingFields(step, draft) : NO_FIELDS;
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline);
  // «Lagre og lukk» (controls review 2026-12-24, item 63): a new listing can be
  // kept from any step, not only by backing out of the first. It asks only
  // when it would replace the draft already kept.
  const saveAndClose = () => {
    if (!dirty) return leaveFirstStep();
    if (savedDraft) return setAskSave(true);
    saveAddDraft(draft);
    leaveFirstStep();
  };
  const next = () => {
    if (hint) {
      setNudgedAt(nudgeKey);
      // To the first question still missing, else the step's top.
      const first = missingFields(step, draft)
        .map((k) => anchors.current.get(k))
        .find(Boolean);
      if (first) reveal(first);
      else scrollRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    if (!isLast && fromReview) return toReview();
    if (!isLast) return goToStep((i) => i + 1);
    if (draft.kind === "group") {
      setCreated(
        createGroup({
          name: draft.title,
          about: draft.summary,
          interests: draft.interests,
          area: draft.area ?? "Oslo",
          photos: draft.photos.map((i) =>
            i < GROUP_POOL.length
              ? GROUP_POOL[i]!
              : { uri: draft.ownPhotos[i - GROUP_POOL.length]! },
          ),
          access: draft.groupAccess,
          rules: draft.groupRules,
          hostName: getMyProfile().name,
        }),
      );
    } else if (draft.kind === "place") {
      submitPlace(draft.title, draft.area, {
        category: draft.category,
        about: draft.summary,
        photos: draft.photos.map((i) => draftPhoto(draft, i)),
        features: draft.features,
        season: draft.season,
        street: draft.street,
      });
    } else if (draft.kind === "experience" && editing && edit) {
      updateExperience(edit, experienceInput(draft));
      setCreated({ experienceId: edit });
    } else if (draft.kind === "experience") {
      setCreated({ experienceId: createExperience(experienceInput(draft)) });
    }
    // Published, created or sent in: a real local completion, so the
    // success tick (user 2026-11-09: haptics where it makes sense).
    haptics.success();
    setSubmitted(true);
  };

  return (
    <Screen edges={["top"]}>
      {/* «Lagre og lukk» at the right. */}
      <StepHeader
        current={stepIndex}
        total={steps.length}
        onBack={back}
        label={`Steg ${stepIndex + 1} av ${steps.length}`}
        trailing={
          !editing && dirty ? (
            <Button
              label="Lagre og lukk"
              variant="ghost"
              size="sm"
              fullWidth={false}
              onPress={saveAndClose}
            />
          ) : null
        }
      />

      {/* Edge-to-edge Android does not resize for the keyboard, so the step
          and its footer move up themselves (padding on both platforms). */}
      <KeyboardAvoider>
        {/* New step: fresh scroll at its top, faded in. */}
        <FadeSwap swapKey={step} style={{ flex: 1 }}>
          <ScrollView
            ref={scrollRef}
            contentContainerClassName={pageBody.sections}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            onScroll={(e) => {
              scrollY.current = e.nativeEvent.contentOffset.y;
            }}
            scrollEventThrottle={32}
            onLayout={(e) => {
              const h = e.nativeEvent.layout.height;
              if (h < viewH.current)
                keepFocusedInView(scrollRef.current, h, scrollY.current);
              viewH.current = h;
            }}
          >
            <RevealContext.Provider value={reveal}>
              <FieldAnchorContext.Provider
                value={{ register: registerAnchor, missing }}
              >
                <StepBody
                  step={step}
                  draft={draft}
                  patch={patch}
                  onEdit={editPart}
                  nudged={nudged}
                />
              </FieldAnchorContext.Provider>
            </RevealContext.Provider>
          </ScrollView>
        </FadeSwap>

        {/* No tab bar under the steps: the footer keeps the bottom inset. */}
        <StickyFooter safeBottom>
          <Button
            label={
              !isLast
                ? fromReview
                  ? "Tilbake til forhåndsvisningen"
                  : skippable
                    ? "Hopp over"
                    : "Neste"
                : editing
                  ? "Lagre endringer"
                  : draft.kind === "place"
                    ? "Send inn til vurdering"
                    : draft.kind === "group"
                      ? "Opprett gruppen"
                      : "Publiser opplevelsen"
            }
            // The one big moment of every flow, the same in all three
            // (critique 2026-12-16: only Publiser opplevelsen had it).
            variant={isLast ? "ember" : "ink"}
            softDisabled={!!hint}
            accessibilityHint={hint ?? undefined}
            onPress={next}
          />
          {/* Why it waits, under the button: muted, then danger after a
              press (design audit 2026-12-25: one footer reason pattern).
              When the press flags a question, that question's own line is
              the one red message (and the one read out); the footer stays
              muted (walk 2026-12-25: «Ingen bilder ennå.» and «Legg til
              minst ett bilde.» both red). */}
          {hint && !quietName ? (
            <FooterReason text={hint} error={nudged && missing.length === 0} />
          ) : null}
        </StickyFooter>
      </KeyboardAvoider>
      <DiscardChangesSheet
        visible={askDiscard}
        onStay={() => setAskDiscard(false)}
        onDiscard={() => {
          setAskDiscard(false);
          // After the sheet's exit, so the step does not swap under it.
          setTimeout(leaveFirstStep, presentation.afterExit);
        }}
      />
      <SaveDraftSheet
        visible={pendingSeed !== null}
        onStay={() => setPendingSeed(null)}
        onSave={() => {
          const req = pendingSeed;
          setPendingSeed(null);
          saveAddDraft(draft);
          if (req) setTimeout(() => seed(req), presentation.afterExit);
        }}
        onDiscard={() => {
          const req = pendingSeed;
          setPendingSeed(null);
          if (req) setTimeout(() => seed(req), presentation.afterExit);
        }}
      />
      <SaveDraftSheet
        visible={askSave}
        onStay={() => setAskSave(false)}
        onSave={() => {
          setAskSave(false);
          saveAddDraft(draft);
          setTimeout(leaveFirstStep, presentation.afterExit);
        }}
        onDiscard={() => {
          setAskSave(false);
          setTimeout(leaveFirstStep, presentation.afterExit);
        }}
      />
    </Screen>
  );
}

type SeedRequest = { edit?: string; link?: string; kind?: AddKind };

const NO_FIELDS: readonly FieldKey[] = [];

const isAddKind = (k: string | undefined): k is AddKind =>
  k === "place" || k === "experience" || k === "group";

// Draft fields set by a pick (chips, tiles, cards, steppers), never by
// typing: patching one closes the keyboard.
const PICK_KEYS = new Set<keyof AddDraft>([
  "category",
  "area",
  "photos",
  "ownPhotos",
  "season",
  "date",
  "startTime",
  "duration",
  "repeat",
  "paid",
  "access",
  "cancellation",
  "energy",
  "groupAccess",
]);
