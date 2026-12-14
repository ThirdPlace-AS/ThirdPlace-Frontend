// Bruk's answers are a Preferanser row like the other answers (0750).
import { describe, expect, it } from "@jest/globals";

import { USES } from "@/features/onboarding/data/uses";
import { emptyDraft } from "@/features/onboarding/draft";
import { onboardingWrites } from "@/features/onboarding/finish";
import { PREFERENCE_ROWS } from "@/lib/preferences";

const row = PREFERENCE_ROWS.find((r) => r.label === "Bruk");

describe("Bruk in Preferanser", () => {
  it("is the first row, several answers, with the page's titles", () => {
    expect(PREFERENCE_ROWS[0]).toBe(row);
    expect(row?.multi).toBe(true);
    expect(row?.options).toEqual(USES.map((u) => u.title));
  });

  it("onboarding writes the picked uses in the page's order", () => {
    const d = emptyDraft();
    const w = onboardingWrites({
      ...d,
      answers: { ...d.answers, use: ["plan", "discover"] },
    });
    expect(w.preferences.Bruk).toBe("Oppdage nye steder, Planlegge noe");
    expect(onboardingWrites(d).preferences.Bruk).toBe("");
  });
});
