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

  it("still says when nothing matches", () => {
    render(<AreaChips value={null} onChange={() => {}} query="xyzzy" />);
    expect(screen.getByText("Fant ingen områder for «xyzzy».")).toBeTruthy();
  });
});
