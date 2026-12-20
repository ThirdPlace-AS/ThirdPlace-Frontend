// Phone walk 2026-12-20: at the phone's font size 1.3 the tab bar's small
// photo broke «TW» onto two lines and out of its circle. A photo circle keeps
// its size at any text size, so its initials stay on one line at the
// circle's own size, with «Større tekst» on and the phone's size capped.
import { afterEach, describe, expect, it } from "@jest/globals";
import { act, render } from "@testing-library/react-native";

import { Avatar } from "@/components/ui";
import { resetA11yPrefs, setA11yPrefs } from "@/lib/a11yPrefs";

afterEach(() => {
  act(() => resetA11yPrefs());
});

describe("a photo circle's initials", () => {
  it("stay one line at the circle's size with larger text", () => {
    act(() => setA11yPrefs({ largerText: true }));
    const { getByText } = render(<Avatar name="Test Walk" size="sm" />);
    const initials = getByText("TW");
    expect(initials.props.numberOfLines).toBe(1);
    // No growth from the phone's font size on top of ours.
    expect(initials.props.maxFontSizeMultiplier).toBe(1);
    const flat = [initials.props.style].flat(Infinity) as {
      fontSize?: number;
    }[];
    // «Større tekst» adds no scaled size here.
    expect(flat.some((s) => s && s.fontSize !== undefined)).toBe(false);
  });
});
