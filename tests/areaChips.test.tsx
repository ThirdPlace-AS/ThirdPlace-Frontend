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

  it("still says when nothing matches", () => {
    render(<AreaChips value={null} onChange={() => {}} query="xyzzy" />);
    expect(screen.getByText("Fant ingen områder for «xyzzy».")).toBeTruthy();
  });
});
