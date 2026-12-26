// Reveal pages show their rows only: the parts' drawings under one or two
// rows (walk 2026-12-12 S9) were taken off by the user on 2026-12-26 ("I
// don't like the drawings on the in-between pages"). Keep them off.
import { describe, expect, it } from "@jest/globals";
import { render } from "@testing-library/react-native";

import { useOnbDraft, type OnbAnswers } from "@/features/onboarding/draft";
import { REVEAL_STEPS } from "@/features/onboarding/steps/revealSteps";

const SHAPES = /RNSVGPath|RNSVGRect|RNSVGEllipse|RNSVGCircle/g;

describe("short reveal pages", () => {
  const cases: [37 | 38 | 39, Partial<OnbAnswers>][] = [
    [37, { time: ["Kveld"] }],
    [38, { social: "Stor" }],
    [39, { spend: "Raus" }],
  ];
  for (const [n, a] of cases) {
    it(`reveal ${n} draws no scene under its rows`, () => {
      useOnbDraft.getState().reset();
      useOnbDraft.getState().answer(a);
      const Page = REVEAL_STEPS[n]!.Page;
      const json = JSON.stringify(
        render(<Page n={n} next={() => {}} />).toJSON(),
      );
      // A row's icons are a few shapes; a scene is dozens.
      expect((json.match(SHAPES) ?? []).length).toBeLessThan(10);
    });
  }
});
