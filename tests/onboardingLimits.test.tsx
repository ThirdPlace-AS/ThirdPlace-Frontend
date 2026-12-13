// The onboarding's text fields take at most a plain UI length (0752).
import { describe, expect, it } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";

import { SearchBar } from "@/components/ui";
import { COUNTRIES } from "@/features/onboarding/data/countries";
import {
  EMAIL_MAX,
  NAME_MAX,
  PASSWORD_MAX,
  SEARCH_MAX,
} from "@/features/onboarding/data/limits";
import { INTERESTS } from "@/fixtures/catalog/interests";

describe("onboarding field caps", () => {
  it("are plain sizes", () => {
    expect([SEARCH_MAX, NAME_MAX, EMAIL_MAX, PASSWORD_MAX]).toEqual([
      40, 60, 254, 128,
    ]);
  });

  it("a search takes any country or interest name whole", () => {
    const names = [...COUNTRIES, ...INTERESTS.map((i) => i.label)];
    for (const n of names) expect(n.length).toBeLessThanOrEqual(SEARCH_MAX);
  });

  it("SearchBar passes the cap to its field", () => {
    render(<SearchBar placeholder="Søk etter land" maxLength={SEARCH_MAX} />);
    expect(screen.getByLabelText("Søk etter land").props.maxLength).toBe(40);
  });
});
