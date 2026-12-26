// CountStepper for a screen reader (TalkBack walk 0996): the field reads its
// name, not a placeholder dash, and the common sizes are choices with state.
import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { CountStepper } from "@/features/add/controls";

describe("CountStepper for a screen reader", () => {
  it("has no placeholder that TalkBack would read in place of its name", () => {
    render(
      <CountStepper
        label="Kapasitet"
        unit="plasser"
        presets={[4, 8]}
        value=""
        onChange={() => {}}
      />,
    );
    const field = screen.getByLabelText("Kapasitet");
    expect(field.props.placeholder).toBeUndefined();
  });

  it("reads the sizes as radios, the picked one checked", () => {
    const onChange = jest.fn();
    render(
      <CountStepper
        label="Kapasitet"
        unit="plasser"
        presets={[4, 8]}
        value="8"
        onChange={onChange}
      />,
    );
    const four = screen.getByLabelText("4 plasser");
    const eight = screen.getByLabelText("8 plasser");
    expect(four.props.accessibilityRole).toBe("radio");
    expect(four.props.accessibilityState).toMatchObject({ checked: false });
    expect(eight.props.accessibilityState).toMatchObject({ checked: true });
    fireEvent.press(four);
    expect(onChange).toHaveBeenLastCalledWith("4");
  });
});
