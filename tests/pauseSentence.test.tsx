// The pause's sentence and its tokens (0753, prototype v67d/v67f).
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { payoffRun, resetPayoffRun } from "@/features/onboarding/motion/payoff";
import { SAFETY_MS } from "@/features/onboarding/motion/tokenPlan";
import {
  PauseSentence,
  sentenceWords,
  type Bit,
} from "@/features/onboarding/steps/PauseSentence";

const BITS: Bit[] = [
  { t: "Du liker " },
  { t: "kafé", b: true, g: "kind" },
  { t: " og " },
  { t: "natur", b: true, g: "kind" },
  { t: "." },
  { t: " og " },
  { t: "2 til." },
  { t: " Du utforsker " },
  { t: "Gamle Oslo", b: true, g: "area" },
  { t: "." },
];
const noView = () => Promise.resolve(null);
const blank = (t: string) =>
  StyleSheet.flatten(screen.getByText(t).props.style)?.opacity === 0;

afterEach(() => {
  resetPayoffRun();
  jest.useRealTimers();
});

describe("sentenceWords", () => {
  it("one view per word, punctuation on the word before", () => {
    expect(sentenceWords(BITS).map((w) => w.map((s) => s.t).join(""))).toEqual([
      "Du",
      "liker",
      "kafé",
      "og",
      "natur.",
      "og",
      "2",
      "til.",
      "Du",
      "utforsker",
      "Gamle Oslo.",
    ]);
  });
});

describe("PauseSentence", () => {
  it("reads as one sentence", () => {
    render(<PauseSentence bits={BITS} view={noView} />);
    expect(
      screen.getByLabelText(
        "Du liker kafé og natur. og 2 til. Du utforsker Gamle Oslo.",
      ),
    ).toBeTruthy();
  });

  // Jest's views never measure, so the words fill by the safety time
  // (nothing waits on the eye); on a phone each fills as its token lands.
  it("coming forward, the words wait as blank slots, then fill", async () => {
    jest.useFakeTimers();
    render(<PauseSentence bits={BITS} view={noView} />);
    expect(blank("kafé")).toBe(true);
    await act(async () => {
      jest.advanceTimersByTime(SAFETY_MS);
    });
    expect(blank("kafé")).toBe(false);
    expect(payoffRun.pauseDone).toBe(true);
  });

  it("back to the pause, or a second time, it shows at rest", () => {
    payoffRun.back = true;
    render(<PauseSentence bits={BITS} view={noView} />);
    expect(blank("kafé")).toBe(false);
    screen.unmount();
    payoffRun.back = false;
    payoffRun.pauseDone = true;
    render(<PauseSentence bits={BITS} view={noView} />);
    expect(blank("Gamle Oslo")).toBe(false);
  });
});
