// Phone walk 2026-11-30 (0645): the business wizard's Område search found
// nothing for «Gruner». It folds accents as map search does.
import { describe, expect, it } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";

import { AreaChips } from "@/components/pickers/AreaChips";

describe("Område search (0645)", () => {
  it("finds Grünerløkka without the accent", () => {
    render(<AreaChips value={null} onChange={() => {}} query="Gruner" />);
    expect(screen.getByText("Grünerløkka")).toBeTruthy();
    expect(screen.queryByText(/Fant ingen områder/)).toBeNull();
  });

  it("finds Lillestrøm typed without ø (walk 2026-12-12 M1)", () => {
    render(<AreaChips value={null} onChange={() => {}} query="Lillestrom" />);
    expect(screen.getByText("Lillestrøm")).toBeTruthy();
  });

  it("an empty «Treff» group is not shown; the empty line is (M1)", () => {
    render(
      <AreaChips
        value={null}
        onChange={() => {}}
        query="xyzzy"
        hitsLabel="Treff"
      />,
    );
    expect(screen.queryByText("Treff")).toBeNull();
    expect(screen.getByText("Fant ingen områder for «xyzzy».")).toBeTruthy();
  });

  // Phone check 2026-12-16: «bae» found nothing, Bærum is a municipality.
  it("matches the municipality, own-name matches first", () => {
    render(
      <AreaChips
        value={null}
        onChange={() => {}}
        query="bae"
        hitsLabel="Treff"
      />,
    );
    for (const name of [
      "Sandvika",
      "Fornebu",
      "Lysaker",
      "Bekkestua",
      "Kolsås",
    ])
      expect(screen.getByText(name)).toBeTruthy();
    expect(screen.queryByText(/Fant ingen områder/)).toBeNull();
  });

  it("puts an area named like the query before its municipality's others", () => {
    render(
      <AreaChips
        value={null}
        onChange={() => {}}
        query="asker"
        hitsLabel="Treff"
      />,
    );
    const names = screen
      .getAllByRole("radio")
      .map((n) => n.props.accessibilityLabel ?? "");
    const firstAsker = names.findIndex((n) => /Asker/.test(n));
    expect(firstAsker).toBe(0);
  });

  it("still says when nothing matches", () => {
    render(<AreaChips value={null} onChange={() => {}} query="xyzzy" />);
    expect(screen.getByText("Fant ingen områder for «xyzzy».")).toBeTruthy();
  });
});
