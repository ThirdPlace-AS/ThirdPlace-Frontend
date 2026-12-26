import { factsLine, wrapFactsLine } from "@/lib/factsLine";

const NBSP = "\u00A0";

describe("factsLine", () => {
  it("breaks only after a separator", () => {
    const line = factsLine(["Kaffe", "Ons 09:00", "100 m", "★ 4,7"]);
    // The only plain spaces are the ones after each "·".
    expect(line.split(" ")).toEqual([
      `Kaffe${NBSP}·`,
      `Ons${NBSP}09:00${NBSP}·`,
      `100${NBSP}m${NBSP}·`,
      `★${NBSP}4,7`,
    ]);
  });

  it("reads the same as the plain join", () => {
    const facts = ["Kafé", "Grünerløkka", "★ 4,5"];
    expect(factsLine(facts).replace(new RegExp(NBSP, "g"), " ")).toBe(
      facts.join(" · "),
    );
  });

  it("leaves out empty facts", () => {
    expect(factsLine(["Kafé", "", "Sagene"])).toBe(`Kafé${NBSP}· Sagene`);
  });

  it("rewraps a line already joined", () => {
    expect(wrapFactsLine("Torg · Drøbak · ★ 4,5")).toBe(
      factsLine(["Torg", "Drøbak", "★ 4,5"]),
    );
    expect(wrapFactsLine("Gruppe")).toBe("Gruppe");
  });
});
