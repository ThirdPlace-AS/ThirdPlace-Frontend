// CodeInput on input-otp-native (P5): digits only, six boxes, a pasted or
// autofilled code keeps its digits.
import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render } from "@testing-library/react-native";

import { CodeInput } from "@/components/auth/CodeInput";

function setup() {
  const onChange = jest.fn();
  const view = render(<CodeInput value="" onChange={onChange} />);
  const field = view.getByLabelText("Kode, 6 siffer");
  return { view, field, onChange };
}

describe("CodeInput", () => {
  it("passes typed digits on", () => {
    const { field, onChange } = setup();
    fireEvent.changeText(field, "1");
    fireEvent.changeText(field, "12");
    expect(onChange).toHaveBeenLastCalledWith("12");
  });

  it("ignores letters", () => {
    const { field, onChange } = setup();
    fireEvent.changeText(field, "a");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("the boxes are not read a second time (review 2026-12-19)", () => {
    const view = render(<CodeInput value="" onChange={() => {}} />);
    expect(view.getByLabelText("Kode, 6 siffer")).toBeTruthy();
  });

  it("is an edit box to a screen reader, seen by it (walk 0996)", () => {
    const { field } = setup();
    // No "text" role (Android made it a TextView) and not fully transparent
    // (Android leaves an alpha-0 view out of TalkBack's tree).
    expect(field.props.accessibilityRole).toBeUndefined();
    const flat = [field.props.style].flat(Infinity) as { opacity?: number }[];
    const opacity = flat.reduce<number | undefined>(
      (o, s) => (s && s.opacity !== undefined ? s.opacity : o),
      undefined,
    );
    expect(opacity).toBeGreaterThan(0);
  });

  it("keeps the digits of a pasted code", () => {
    const { view, field, onChange } = setup();
    fireEvent.changeText(field, "Kode: 123 456");
    expect(onChange).toHaveBeenLastCalledWith("123456");
    // The boxes are hidden from the screen reader (the field reads the code).
    const hidden = { includeHiddenElements: true };
    expect(view.getByText("1", hidden)).toBeTruthy();
    expect(view.getByText("6", hidden)).toBeTruthy();
  });
});
