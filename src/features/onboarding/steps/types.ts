// The contract between the onboarding's shell (OnboardingFlow) and its pages.
// Each page group exports a `Partial<Record<StepId, StepDef>>`; the shell
// draws the header (←, the bar, «Hopp over» on an unanswered question), the
// pinned footer button and the step change, and asks the def what the button
// says, whether it is ready and what pressing it does.
import type { ComponentType } from "react";

import type { OnbDraft } from "../draft";
import type { StepId } from "../flow";

export type StepPageProps = {
  n: StepId;
  /** Move on as the footer button would (a page's own control may finish it,
   *  e.g. the stack's last card). */
  next: () => void;
};

export type StepDef = {
  Page: ComponentType<StepPageProps>;
  /** The footer button's words; default «Fortsett». `null`: no footer (the
   *  page has its own buttons). */
  cta?: (d: OnbDraft) => string | null;
  /** Whether the page has what it needs; default true. Not ready, the button
   *  still takes a tap (it only looks muted) and the line above it says why. */
  ready?: (d: OnbDraft) => boolean;
  /** That line [F], e.g. «Velg minst ett sted.». */
  why?: (d: OnbDraft) => string;
  /** Not ready and pressed: the page says why at its own field (Navn,
   *  Fødselsdag), so the footer shows no line. */
  onBlocked?: () => void;
  /** Runs on the footer press before the move. Return a step to go there in
   *  place of the next one, or `false` to stay. */
  onNext?: (d: OnbDraft) => StepId | false | void;
  /** One of the seventeen questions: the header shows «Hopp over» while it
   *  has no answer (draft.answered). */
  question?: boolean;
  /** A search page (Område, Språk, Nasjonalitet): while the keyboard is up
   *  the footer button waits behind it, so the hits have the room (spec
   *  round 37). */
  search?: boolean;
  /** Full-bleed page (the map steps): the shell draws no padding. */
  bleed?: boolean;
  /** The map hero: the page draws the shell's header in its sheet over a
   *  map that runs up under the status bar (ShellHeader). */
  hero?: boolean;
  /** A second, quieter footer action under the main one (prototype .falt):
   *  its label and the draft fields it sets before the step moves on. */
  alt?: { label: string; set: Partial<OnbDraft> };
  /** An optional question whose footer says «Hopp over» (and skips) while it
   *  is unanswered, in place of the header's link (walk 2026-12-12 N3). */
  footerSkip?: boolean;
};

export type StepDefs = Partial<Record<StepId, StepDef>>;
