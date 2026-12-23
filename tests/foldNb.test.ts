import { afterEach, describe, expect, it, jest } from "@jest/globals";

import { experiences, groups, places } from "@/fixtures";
import { foldNb } from "@/lib/foldNb";

describe("foldNb", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("spells out the Norwegian letters and drops accents", () => {
    expect(foldNb("Grünerløkka")).toBe("grunerlokka");
    expect(foldNb("Kafé på Bærum")).toBe("kafe pa baerum");
  });

  it("folds every fixture text exactly as the full fold does (fast path)", () => {
    // The fold before the fast path (map walk 2026-12-23).
    const full = (s: string) =>
      s
        .toLocaleLowerCase("nb")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .normalize("NFC")
        .replace(/ø/g, "o")
        .replace(/æ/g, "ae")
        .replace(/å/g, "a");
    const texts = [
      ...places.flatMap((p) => [p.name, p.category, ...p.tags, ...p.types]),
      ...experiences.flatMap((e) => [e.title, e.host, ...e.tags]),
      ...groups.flatMap((g) => [g.name, g.about]),
      "ÆØÅ Ærlig Østkant Åsen",
      "Kafé – Grünerløkka · «Søndag»",
      "Line\nbreak",
    ];
    for (const t of texts) expect(foldNb(t)).toBe(full(t));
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
