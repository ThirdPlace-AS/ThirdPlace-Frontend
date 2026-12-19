// HIG review S4 (0837): titles take two lines and side-by-side rows stack
// once the text is large, «Større tekst» and the phone's own size together.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { renderHook } from "@testing-library/react-native";
import type { ReactNode } from "react";

import {
  LARGE_TEXT_AT,
  TextScaleCap,
  useInAppTextScale,
  useLargeText,
  useTitleLines,
  useTitleWrap,
} from "@/components/ui/Text";
import { resetA11yPrefs, setA11yPrefs, TEXT_SCALE } from "@/lib/a11yPrefs";

// Jest's React Native mock reports a font scale of 2; each case sets its own.
const mockWindow = { width: 360, height: 780, scale: 3, fontScale: 1 };
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: () => mockWindow,
}));

function capped(cap: number) {
  return function Capped({ children }: { children: ReactNode }) {
    return (
      <TextScaleCap.Provider value={cap}>{children}</TextScaleCap.Provider>
    );
  };
}

afterEach(() => {
  resetA11yPrefs();
  mockWindow.fontScale = 1;
});

describe("useLargeText", () => {
  it("is off at the normal size: one title line", () => {
    expect(renderHook(() => useLargeText()).result.current).toBe(false);
    expect(renderHook(() => useTitleLines()).result.current).toBe(1);
  });

  it("turns on with «Større tekst» alone", () => {
    expect(TEXT_SCALE).toBeGreaterThanOrEqual(LARGE_TEXT_AT);
    setA11yPrefs({ largerText: true });
    expect(renderHook(() => useLargeText()).result.current).toBe(true);
    expect(renderHook(() => useTitleLines()).result.current).toBe(2);
  });

  it("follows the phone's own font size", () => {
    mockWindow.fontScale = 1.1;
    expect(renderHook(() => useLargeText()).result.current).toBe(false);
    mockWindow.fontScale = 1.3;
    expect(renderHook(() => useLargeText()).result.current).toBe(true);
  });

  it("respects a TextScaleCap below the threshold", () => {
    mockWindow.fontScale = 1.3;
    setA11yPrefs({ largerText: true });
    const { result } = renderHook(() => useLargeText(), {
      wrapper: capped(1.1),
    });
    expect(result.current).toBe(false);
  });
});

// Phone check (0844): React Native's default hyphenation stops Android
// breaking at a written hyphen, so «Morgenløp-gjengen» broke mid-letter.
describe("useTitleWrap", () => {
  it("keeps one line, with no hyphenation, at the normal size", () => {
    expect(renderHook(() => useTitleWrap()).result.current).toEqual({
      numberOfLines: 1,
    });
  });

  it("gives two lines that break at hyphens once the text is large", () => {
    mockWindow.fontScale = 1.3;
    expect(renderHook(() => useTitleWrap()).result.current).toEqual({
      numberOfLines: 2,
      android_hyphenationFrequency: "normal",
    });
  });
});

describe("useInAppTextScale (text fields)", () => {
  it("is 1, «Større tekst»'s step, or the cap", () => {
    expect(renderHook(() => useInAppTextScale()).result.current).toBe(1);
    setA11yPrefs({ largerText: true });
    expect(renderHook(() => useInAppTextScale()).result.current).toBe(
      TEXT_SCALE,
    );
    const { result } = renderHook(() => useInAppTextScale(), {
      wrapper: capped(1.05),
    });
    expect(result.current).toBe(1.05);
  });
});
