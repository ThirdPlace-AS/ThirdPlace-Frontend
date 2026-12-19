// HIG review PHONE-06 (0839): Sveip's head band keeps the photo's own colour
// but never gets so light that the white tabs on it fall under 4.5:1.
import { describe, expect, it } from "@jest/globals";

import { headBandColors, luminanceOf } from "@/theme/media";

function rgb(s: string) {
  const m = /^rgba?\((\d+),(\d+),(\d+)/.exec(s);
  if (!m) throw new Error(s);
  return [Number(m[1]), Number(m[2]), Number(m[3])] as const;
}
function whiteContrast(s: string) {
  const [r, g, b] = rgb(s);
  return 1.05 / (luminanceOf(r, g, b) + 0.05);
}

describe("headBandColors", () => {
  it.each(["#D9B38C", "#FFFFFF", "#F2E6C9", "#8FB8DE"])(
    "a light photo top %s is darkened until white reads at 4.5:1",
    (tint) => {
      const [solid, , clear] = headBandColors(tint);
      expect(whiteContrast(solid)).toBeGreaterThanOrEqual(4.5);
      expect(clear).toMatch(/,0\)$/);
    },
  );

  it("a dark photo top keeps its own darkened colour", () => {
    // #402A1E at the band's 0.78: already dark, nothing more taken off.
    expect(headBandColors("#402A1E")[0]).toBe("rgb(50,33,23)");
  });

  it("without a tint the band is the deck colour", () => {
    expect(headBandColors(undefined)[0]).toBe("rgb(14,15,18)");
  });
});
