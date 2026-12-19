// HIG review S7 (0840): what can be taken back comes back with «Angre».
import { afterEach, describe, expect, it } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";

import { blockedToast } from "@/copy";
import { restoreStep } from "@/features/add/AddWizard";
import { EMPTY_DRAFT, type AddDraft } from "@/features/add/types";
import {
  resetNotificationReads,
  useNotificationReads,
} from "@/hooks/useNotificationReads";
import { blockPerson, resetBlocked, useBlocked } from "@/lib/blocked";

afterEach(() => {
  resetNotificationReads();
  resetBlocked();
});

describe("Varsler: Angre", () => {
  it("brings back a deleted or hidden notice", () => {
    const reads = renderHook(() => useNotificationReads());
    const before = reads.result.current.items.length;
    const [a, b] = reads.result.current.items;
    act(() => reads.result.current.dismiss([a!.id]));
    act(() => reads.result.current.notInterested([b!.id]));
    expect(reads.result.current.items.length).toBe(before - 2);
    act(() => reads.result.current.restore([a!.id, b!.id]));
    expect(reads.result.current.items.length).toBe(before);
  });
});

describe("Blokker: Angre", () => {
  it("a new block goes away again; the toast carries the Angre", () => {
    const list = renderHook(() => useBlocked());
    const before = list.result.current.length;
    let undo = () => {};
    act(() => {
      undo = blockPerson("p-test", "Test Person");
    });
    expect(list.result.current.length).toBe(before + 1);
    expect(blockedToast("Test", undo).action?.label).toBe("Angre");
    act(() => undo());
    expect(list.result.current.length).toBe(before);
    expect(blockedToast("Test").action).toBeUndefined();
  });

  it("blocking someone listed before puts their old row back", () => {
    const list = renderHook(() => useBlocked());
    const row = list.result.current[0]!;
    let undo = () => {};
    act(() => {
      undo = blockPerson(row.key, row.name);
    });
    act(() => undo());
    expect(list.result.current[0]).toEqual(row);
  });
});

describe("Legg til: Angre after Fjern steg", () => {
  const draft = (steps: string[]): AddDraft => ({
    ...EMPTY_DRAFT,
    steps,
    stepTexts: steps.map((s) => `${s} tekst`),
    stepPhotos: steps.map(() => null),
  });
  const removed = { step: "B", text: "B tekst", photo: 3 };

  it("puts the step, its text and photo back in its place", () => {
    const after = {
      ...draft(["A", "C"]),
      ...restoreStep(draft(["A", "C"]), 1, removed),
    };
    expect(after.steps).toEqual(["A", "B", "C"]);
    expect(after.stepTexts).toEqual(["A tekst", "B tekst", "C tekst"]);
    expect(after.stepPhotos).toEqual([null, 3, null]);
  });

  it("keeps what was typed since, and stops at five steps", () => {
    const now = draft(["A", "C"]);
    now.stepTexts = ["A ny", "C tekst"];
    expect(restoreStep(now, 1, removed).stepTexts).toEqual([
      "A ny",
      "B tekst",
      "C tekst",
    ]);
    expect(restoreStep(draft(["1", "2", "3", "4", "5"]), 0, removed)).toEqual(
      {},
    );
  });
});
