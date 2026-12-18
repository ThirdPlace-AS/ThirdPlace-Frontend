// A reveal page with one or two rows shows its part's drawing under them
// (walk 2026-12-12 S9). Some scene bases hold only defs, so the drawing must
// come with its resting layer, or nothing is drawn (emulator check 0744).
import { describe, expect, it } from "@jest/globals";
import { render } from "@testing-library/react-native";

import { useOnbDraft, type OnbAnswers } from "@/features/onboarding/draft";
import { REVEAL_STEPS } from "@/features/onboarding/steps/revealSteps";

const SHAPES = /RNSVGPath|RNSVGRect|RNSVGEllipse|RNSVGCircle/g;

describe("short reveal pages", () => {
  const cases: [37 | 38 | 39, Partial<OnbAnswers>][] = [
    [37, { time: ["Kveld"] }],
    [38, { group: "Middels" } as Partial<OnbAnswers>],
    [39, { spend: "Moderat" }],
  ];
  for (const [n, a] of cases) {
    it(`reveal ${n} draws shapes under its rows`, () => {
      useOnbDraft.getState().reset();
      useOnbDraft.getState().answer(a);
      const Page = REVEAL_STEPS[n]!.Page;
      const json = JSON.stringify(
        render(<Page n={n} next={() => {}} />).toJSON(),
      );
      expect((json.match(SHAPES) ?? []).length).toBeGreaterThan(10);
    });
  }
});
