// The segmented control the onboarding's three-stop scales use (0747).
import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { Segmented } from "@/components/ui";

describe("Segmented", () => {
  it("is a radio group with nothing checked before an answer", () => {
    render(
      <Segmented
        options={["Rolig", "Balansert", "Høy"]}
        index={null}
        onChange={() => {}}
        label="Tempo"
      />,
    );
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(3);
    for (const r of radios) {
      expect(r.props.accessibilityState).toEqual({
        checked: false,
        disabled: false,
      });
    }
  });

  it("checks the picked option and reports a tap", () => {
    const onChange = jest.fn();
    render(
      <Segmented
        options={["Jeg lader\ni ro", "Litt av\nbegge"]}
        index={1}
        onChange={onChange}
      />,
    );
    expect(
      screen.getByRole("radio", { name: "Litt av begge" }).props
        .accessibilityState,
    ).toEqual({ checked: true, disabled: false });
    fireEvent.press(screen.getByRole("radio", { name: "Jeg lader i ro" }));
    expect(onChange).toHaveBeenCalledWith(0);
  });
});
