// A reveal page shows the same places when the person comes back to it after
// answering later questions (phone walk 2026-12-13, 0748).
import { describe, expect, it } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";

import { useOnbDraft } from "@/features/onboarding/draft";
import {
  answersBefore,
  useRevealCards,
} from "@/features/onboarding/steps/revealSteps";

const keys = (cards: { item: { key: string } }[]) =>
  cards.map((c) => c.item.key);

describe("reveal pages stay put", () => {
  it("later answers do not change an earlier reveal page", () => {
    useOnbDraft.getState().reset();
    useOnbDraft.getState().patch({ kinds: ["mat", "natur"] });
    useOnbDraft.getState().answer({ time: ["Kveld"], dist: 1 });
    const { result } = renderHook(() => useRevealCards());
    const first37 = keys(result.current[37]);
    expect(first37.length).toBeGreaterThan(0);
    act(() => {
      useOnbDraft.getState().answer({
        social: "Stor",
        energy: "Høy",
        spend: "Budsjett",
        alc: "Nei",
        diet: ["Vegetar"],
      });
    });
    expect(keys(result.current[37])).toEqual(first37);
  });

  it("answersBefore empties the questions after the page", () => {
    useOnbDraft.getState().reset();
    const a = {
      ...useOnbDraft.getState().answers,
      time: ["Kveld"],
      spend: "Raus",
    };
    const at37 = answersBefore(37, a);
    expect(at37.time).toEqual(["Kveld"]);
    expect(at37.spend).toBeNull();
    expect(answersBefore(39, a).spend).toBe("Raus");
  });
});
