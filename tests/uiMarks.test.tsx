// CheckboxMark / RadioMark (src/components/ui/CheckboxMark.tsx) draw exactly
// what the hand-rolled indicators drew before them (P3, base/checkbox).
import { describe, expect, it } from "@jest/globals";
import { render } from "@testing-library/react-native";
import { View } from "react-native";

import { CheckboxMark, Icon, RadioMark } from "@/components/ui";

describe("selection marks", () => {
  it("RadioMark is the radio glyph: ink when on, the edge grey when off", () => {
    // Off matches the checkbox's idle `border-edge` box (fix-all 2026-12-25).
    for (const on of [true, false]) {
      expect(render(<RadioMark checked={on} />).toJSON()).toEqual(
        render(
          <Icon
            name={on ? "radio-button-on" : "radio-button-off"}
            size="lg"
            tone={on ? "ink" : "edge"}
          />,
        ).toJSON(),
      );
    }
  });

  it("the off ring is the edge token's colour, not ink", () => {
    const off = JSON.stringify(render(<RadioMark checked={false} />).toJSON());
    const edge = JSON.stringify(
      render(<Icon name="radio-button-off" size="lg" tone="edge" />).toJSON(),
    );
    const ink = JSON.stringify(
      render(<Icon name="radio-button-off" size="lg" tone="ink" />).toJSON(),
    );
    expect(edge).not.toEqual(ink);
    expect(off).toEqual(edge);
  });

  it("CheckboxMark is the square box, with a check only when on", () => {
    for (const on of [true, false]) {
      expect(render(<CheckboxMark checked={on} />).toJSON()).toEqual(
        render(
          <View
            className={`h-6 w-6 items-center justify-center rounded-xs border ${
              // An empty box keeps a 3:1 edge (HIG review DS-02, 0839).
              on ? "border-ink bg-ink" : "border-edge bg-surface"
            }`}
          >
            {on ? <Icon name="checkmark" size="sm" tone="onInk" /> : null}
          </View>,
        ).toJSON(),
      );
    }
  });
});
