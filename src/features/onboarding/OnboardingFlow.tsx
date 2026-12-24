// The onboarding (v69): one route, the pages changing in place (StepTransition).
// The shell owns what every page shares: the header row (← and, on an
// unanswered question or on Område with no area, «Hopp over»), the one
// progress bar, the pinned footer button with the line above it, system back,
// and the draft (restored on open, saved on each page change and when the app
// goes to the background). Each page's body and its footer rules come from
// the page groups (steps/*). Leaving the last page goes to «Lag kontoen din»;
// the answers are written once the code is confirmed (finish.ts).
import { router, type Href } from "expo-router";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AccessibilityInfo, AppState, Keyboard, View } from "react-native";

import {
  BACK_ICON,
  Button,
  Icon,
  KeyboardAvoider,
  Pressable,
  Screen,
  StickyFooter,
  Text,
  TextScaleCap,
} from "@/components/ui";
import { setGuestMode } from "@/components/map/hooks/useGuestMode";
import { resetTo } from "@/lib/navigation";
import { markOnboarded } from "@/lib/signupProgress";
import { useStepBack } from "@/lib/useStepBack";
import { useThemeColors } from "@/theme";

import { payoffRun, resetPayoffRun } from "./motion/payoff";
import {
  answered,
  draftOf,
  dropDraft,
  loadDraft,
  saveDraft,
  useOnbDraft,
} from "./draft";
import {
  AREA,
  barFill,
  flowOf,
  isChap,
  nextOf,
  ORDER,
  PB,
  prevOf,
  skipRestOf,
  type StepId,
} from "./flow";
import { StepTransition } from "./motion/StepTransition";
import { StepScope } from "./motion/stage";
import { completeOnboarding } from "./receipt";
import { ShellHeaderContext } from "./shellHeader";
import { ProgressBar } from "./SignupBar";
import { STEP_DEFS } from "./steps";
import { useRevealHas } from "./steps/revealSteps";
import { FooterMsgContext } from "./steps/OnbPage";
import type { StepDef } from "./steps/types";

const FALLBACK: StepDef = {
  Page: () => null,
};
const ASK_MSG = "Svar på spørsmålet, eller trykk «Hopp over»."; // [F] (prototype)
// Text grows to at most twice its size here (Større tekst × the phone).
const TEXT_CAP = 2;

/** When the keyboard last went down (system back takes it down before the
 *  app hears the back press). */
let keyboardHidAt = 0;
/** How soon after the keyboard went down a system back still only closes it. */
const BACK_AFTER_HIDE_MS = 500;

/** Whether the keyboard is up. */
function useKeyboardUp(): boolean {
  const [up, setUp] = useState(false);
  useEffect(() => {
    const a = Keyboard.addListener("keyboardDidShow", () => setUp(true));
    const b = Keyboard.addListener("keyboardDidHide", () => {
      keyboardHidAt = Date.now();
      setUp(false);
    });
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  return up;
}

export default function OnboardingFlow() {
  const c = useThemeColors();
  const step = useOnbDraft((s) => s.step);
  const patch = useOnbDraft((s) => s.patch);
  const restore = useOnbDraft((s) => s.restore);
  const reset = useOnbDraft((s) => s.reset);
  const answers = useOnbDraft((s) => s.answers);
  const area = useOnbDraft((s) => s.area);
  const skippedAll = useOnbDraft((s) => s.skippedAll);
  // Every field the pages' footer rules read: re-render on any draft change.
  const draft = useOnbDraft();
  const revealHas = useRevealHas();
  const [back, setBack] = useState(false);
  const [cut, setCut] = useState(true);
  // The footer's line, with the answers it was about: any change hides it.
  const [msg, setMsg] = useState<{ text: string; of: unknown } | null>(null);

  // Open: a draft left halfway comes back on the page it was left on.
  const loaded = useRef(false);
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    // A new run: the pause plays its tokens again (prototype TK.pauseDone).
    resetPayoffRun();
    let live = true;
    void loadDraft().then((d) => {
      if (live && d && d.route === "onb") restore(d);
    });
    return () => {
      live = false;
    };
  }, [restore]);

  // Saved on every page change and when the app goes to the background.
  useEffect(() => {
    void saveDraft(draftOf(useOnbDraft.getState()));
  }, [step]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s !== "active") void saveDraft(draftOf(useOnbDraft.getState()));
    });
    return () => sub.remove();
  }, []);

  const def = STEP_DEFS[step] ?? FALLBACK;

  const go = useCallback(
    (to: StepId, isBack: boolean) => {
      setMsg(null);
      // A field's keyboard does not carry over to the next page.
      Keyboard.dismiss();
      setCut(false);
      setBack(isBack);
      payoffRun.back = isBack;
      patch({ step: to });
    },
    [patch],
  );

  const finish = useCallback(() => {
    patch({ route: "reg" });
    const to = markOnboarded();
    // From «Registrer deg» the account came first: the answers are written
    // now and «Du er inne» opens (a session boundary, as after the code).
    if (to === "/map" && completeOnboarding()) {
      setGuestMode(false);
      resetTo("/onboarding-done" as Href);
      return;
    }
    void saveDraft(draftOf(useOnbDraft.getState()));
    router.push(to);
  }, [patch]);

  const next = useCallback(() => {
    const d = useOnbDraft.getState();
    const target = STEP_DEFS[d.step]?.onNext?.(d);
    if (target === false) return;
    // «Hopp over alle» on the pause: the questions are left, the account next.
    if (d.step === PB && d.skippedAll) {
      finish();
      return;
    }
    const to = typeof target === "number" ? target : nextOf(d.step, revealHas);
    if (to == null) finish();
    else go(to, false);
  }, [finish, go, revealHas]);

  const goBack = useCallback(() => {
    const to = prevOf(step, revealHas);
    if (to != null) {
      go(to, true);
      return;
    }
    // Back from the first page leaves for Welcome, which drops the draft.
    void dropDraft();
    reset();
    if (router.canGoBack()) router.back();
    else router.replace("/welcome" as Href);
  }, [go, reset, revealHas, step]);
  // System back with the keyboard up closes the keyboard and stays on the
  // page, as the prototype's back() blurs a search (walk 2026-12-13: back on
  // Område also left the page). Android takes the keyboard down before the
  // press reaches the app, so a press just after it went down counts too.
  // The header ← still goes back.
  const systemBack = useCallback(() => {
    if (
      Keyboard.isVisible() ||
      Date.now() - keyboardHidAt < BACK_AFTER_HIDE_MS
    ) {
      Keyboard.dismiss();
      return;
    }
    goBack();
  }, [goBack]);
  useStepBack(true, systemBack);

  // «Hopp over resten av delen» (M4): the part's other questions stay empty.
  const skipRest = useMemo(
    () => skipRestOf(step, revealHas),
    [step, revealHas],
  );
  const onSkipRest = useCallback(() => {
    if (!skipRest) return;
    if (skipRest.to == null) finish();
    else go(skipRest.to, false);
  }, [finish, go, skipRest]);

  const isQuestion = def.question === true || isChap(step);
  const skip = isQuestion
    ? !answered(step, answers)
    : step === AREA
      ? !area
      : false;
  // Bilde: while no photo is picked the footer itself says «Hopp over».
  const footerSkip = skip && def.footerSkip === true;
  const ready = footerSkip
    ? true
    : isQuestion
      ? !skip
      : (def.ready?.(draft) ?? true);
  const cta = footerSkip ? "Hopp over" : def.cta ? def.cta(draft) : "Fortsett";
  const kbUp = useKeyboardUp();
  // The line says what is missing; once nothing is, it goes.
  const shownMsg = !ready && msg && msg.of === draft ? msg.text : "";
  const onFooter = () => {
    if (!ready) {
      if (!isQuestion && def.onBlocked) {
        def.onBlocked();
        return;
      }
      const text = isQuestion ? ASK_MSG : (def.why?.(draft) ?? "");
      setMsg({ text, of: draft });
      // Said aloud as well: the line mounts with its text, and Android's
      // live region speaks only a change to a view already there, so
      // TalkBack stayed silent and the button seemed dead (walk 0996).
      if (text) AccessibilityInfo.announceForAccessibility(text);
      return;
    }
    next();
  };

  const fill = useMemo(
    () => barFill(step, { skippedAll, revealHas }),
    [step, skippedAll, revealHas],
  );
  // Stay on the route: a restored step that the route no longer has (a
  // reveal with nothing to show) moves on.
  const onRoute = flowOf(revealHas).includes(step);
  useEffect(() => {
    if (onRoute) return;
    const f = flowOf(revealHas);
    const to = ORDER.slice(ORDER.indexOf(step) + 1).find((n) => f.includes(n));
    if (to != null) patch({ step: to });
  }, [onRoute, patch, revealHas, step]);

  // One stable render function: the pages read the draft themselves, so a
  // change here (an answer, the footer line, a step change's own re-renders)
  // does not re-render both mounted pages. `next` is read through a ref.
  const nextRef = useRef(next);
  useLayoutEffect(() => {
    nextRef.current = next;
  }, [next]);
  const stableNext = useCallback(() => nextRef.current(), []);
  const renderStep = useCallback(
    (n: StepId) => {
      const D = (STEP_DEFS[n] ?? FALLBACK).Page;
      return (
        <StepScope value={n}>
          <D n={n} next={stableNext} />
        </StepScope>
      );
    },
    [stableNext],
  );

  // A map page (hero) draws the header in its own sheet, under the map that
  // runs up behind the status bar; every other page has it at the top.
  const hero = !!def.hero;
  const header = (
    <>
      <View className="flex-row items-center justify-between px-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tilbake"
          onPress={goBack}
          hitSlop={8}
          className="h-target w-target items-center justify-center"
        >
          <Icon name={BACK_ICON} />
        </Pressable>
        {skip && !footerSkip ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hopp over spørsmålet"
            onPress={next}
            className="h-target justify-center px-4"
          >
            <Text variant="label">Hopp over</Text>
          </Pressable>
        ) : null}
      </View>
      <ProgressBar fill={fill} />
    </>
  );

  return (
    <TextScaleCap.Provider value={TEXT_CAP}>
      <Screen edges={hero ? ["bottom"] : ["top", "bottom"]}>
        <KeyboardAvoider>
          {hero ? null : header}
          <View className="flex-1">
            <FooterMsgContext.Provider value={!!shownMsg}>
              <ShellHeaderContext.Provider value={header}>
                <StepTransition
                  step={step}
                  back={back}
                  cut={cut}
                  renderStep={renderStep}
                  background={c.background ?? "transparent"}
                />
              </ShellHeaderContext.Provider>
            </FooterMsgContext.Provider>
          </View>
          {cta !== null && !(def.search && kbUp) ? (
            <StickyFooter safeBottom surface>
              {shownMsg ? (
                <View
                  accessibilityLiveRegion="polite"
                  className="flex-row items-center gap-2"
                >
                  {/* Red like the prototype's .fmsg (audit 0685). */}
                  <Icon
                    name="alert-circle-outline"
                    size="sm"
                    color={c.dangerText}
                  />
                  <Text
                    variant="label"
                    weight="medium"
                    tone="danger"
                    className="flex-1"
                  >
                    {shownMsg}
                  </Text>
                </View>
              ) : null}
              <Button
                label={cta}
                variant="ink"
                softDisabled={!ready}
                onPress={onFooter}
              />
              {/* One quiet way out under Fortsett at most (HIG review
                  NAV-14): a page's own alt wins over «Hopp over resten av
                  delen». */}
              {def.alt ? (
                <Button
                  label={def.alt.label}
                  variant="ghost"
                  onPress={() => {
                    patch(def.alt!.set);
                    next();
                  }}
                />
              ) : skipRest ? (
                <Button
                  label="Hopp over resten av delen" // [F]
                  variant="ghost"
                  onPress={onSkipRest}
                />
              ) : null}
            </StickyFooter>
          ) : null}
        </KeyboardAvoider>
      </Screen>
    </TextScaleCap.Provider>
  );
}
