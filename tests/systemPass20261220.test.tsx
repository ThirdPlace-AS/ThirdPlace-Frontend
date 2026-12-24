// Apple-design pass, system and shared pieces (0913; review 2026-12-19
// #17 and arch #1/#7, pass 2026-12-20 disabled states): the crash screen
// follows the phone's dark setting, the clock bands live in the theme (no
// theme → scheme → mapStyles → theme cycle), a disabled filled button keeps
// its outline and «Fjern alt» is not dimmed twice.
import { readFileSync } from "fs";
import { join } from "path";

import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { CrashScreen } from "@/features/system/CrashScreen";
import { periodForHour as fromMap } from "@/components/map/mapStyles";
import { buttonClass } from "@/components/ui/base/button";
import { palette } from "@/theme";
import { periodForHour } from "@/theme/timeOfDay";

let mockScheme: "light" | "dark" | null = "light";
jest.mock("react-native/Libraries/Utilities/useColorScheme", () => ({
  __esModule: true,
  default: () => mockScheme,
}));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), canGoBack: () => true },
}));

const read = (f: string) => readFileSync(join(__dirname, "..", f), "utf8");

afterEach(() => {
  mockScheme = "light";
});

describe("the crash screen (#17)", () => {
  const background = () => {
    let v = screen.getByText("Noe gikk galt").parent;
    while (v && !StyleSheet.flatten(v.props.style)?.backgroundColor)
      v = v.parent;
    return StyleSheet.flatten(v?.props.style)?.backgroundColor;
  };

  it("is dark when the phone is", () => {
    mockScheme = "dark";
    render(<CrashScreen error={new Error("x")} retry={async () => {}} />);
    expect(background()).toBe(palette.dark.background);
    expect(
      StyleSheet.flatten(screen.getByText("Noe gikk galt").props.style).color,
    ).toBe(palette.dark.ink);
  });

  it("stays light otherwise", () => {
    render(<CrashScreen error={new Error("x")} retry={async () => {}} />);
    expect(background()).toBe(palette.light.background);
  });
});

describe("the clock bands (arch #1)", () => {
  it("live in the theme, and the map reads the same ones", () => {
    expect(read("src/theme/scheme.ts")).not.toMatch(/components\/map/);
    for (let h = 0; h < 24; h++) expect(fromMap(h)).toBe(periodForHour(h));
    expect(periodForHour(6)).toBe("dawn");
    expect(periodForHour(18)).toBe("dusk");
  });
});

describe("disabled states (pass 2026-12-20)", () => {
  it("a disabled filled button keeps an outline", () => {
    expect(buttonClass({ fill: "muted" })).toMatch(/\bborder-line\b/);
  });

  it("«Fjern alt» is muted, not muted and dimmed", () => {
    const src = read("src/components/map/MapFilterSheet.tsx");
    const at = src.lastIndexOf("Fjern alt");
    expect(at).toBeGreaterThan(900);
    // The Pressable that wraps the label.
    const block = src.slice(src.lastIndexOf("<UIPressable", at), at);
    expect(block).toMatch(/dimWhenDisabled=\{false\}/);
  });
});

describe("cards (arch #7)", () => {
  it("are radius md", () => {
    expect(read("src/components/ui/base/card.tsx")).toMatch(/\brounded-md\b/);
  });
});
