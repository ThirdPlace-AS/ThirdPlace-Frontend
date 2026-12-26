// HIG review S5 (0838): an iPhone number pad has no return key, so a field
// that opens one carries «Ferdig» above the keyboard; other fields don't.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Keyboard, Platform } from "react-native";

import { Input, needsDoneBar } from "@/components/ui";

const realOS = Platform.OS;
afterEach(() => {
  Platform.OS = realOS;
  jest.restoreAllMocks();
});

describe("needsDoneBar", () => {
  it("is on for iPhone pads only", () => {
    Platform.OS = "ios";
    expect(needsDoneBar("number-pad")).toBe(true);
    expect(needsDoneBar("phone-pad")).toBe(true);
    expect(needsDoneBar("default")).toBe(false);
    expect(needsDoneBar(undefined)).toBe(false);
    Platform.OS = "android";
    expect(needsDoneBar("number-pad")).toBe(false);
  });
});

describe("Input on iPhone", () => {
  it("a number field gets «Ferdig», which puts the keyboard away", () => {
    Platform.OS = "ios";
    const dismiss = jest
      .spyOn(Keyboard, "dismiss")
      .mockImplementation(() => {});
    render(
      <Input
        label="Pris per person"
        type="number"
        value=""
        onChangeText={() => {}}
      />,
    );
    fireEvent.press(screen.getByRole("button", { name: "Ferdig" }));
    expect(dismiss).toHaveBeenCalledTimes(1);
  });

  it("a text field has its own return key and no bar", () => {
    Platform.OS = "ios";
    render(<Input label="Navn" value="" onChangeText={() => {}} />);
    expect(screen.queryByRole("button", { name: "Ferdig" })).toBeNull();
  });
});
