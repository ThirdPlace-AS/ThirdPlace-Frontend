import { afterEach, describe, expect, it, jest } from "@jest/globals";

import { foldNb } from "@/lib/foldNb";

describe("foldNb", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("spells out the Norwegian letters and drops accents", () => {
    expect(foldNb("Grünerløkka")).toBe("grunerlokka");
    expect(foldNb("Kafé på Bærum")).toBe("kafe pa baerum");
  });

  it("folds accents even where normalize() leaves them whole (the device's engine)", () => {
    jest.spyOn(String.prototype, "normalize").mockImplementation(function (
      this: string,
    ) {
      return String(this);
    });
    expect(foldNb("Grünerløkka")).toBe(foldNb("Grunerløkka"));
    expect(foldNb("Côte d'Ivoire")).toBe("cote d'ivoire");
    expect(foldNb("Kafé")).toBe("kafe");
  });
});
