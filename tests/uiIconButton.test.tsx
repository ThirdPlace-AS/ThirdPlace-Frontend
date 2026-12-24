import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { IconButton } from "@/components/ui";

describe("IconButton", () => {
  it("is a labelled button that fires onPress", () => {
    const onPress = jest.fn();
    render(<IconButton icon="close" label="Lukk" onPress={onPress} />);
    fireEvent.press(screen.getByRole("button", { name: "Lukk" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("tops small buttons up to a 48 dp touch target", () => {
    render(<IconButton icon="close" label="Lukk" size="sm" />);
    // 36 px visual → 6 px slop each side = 48 (Android's 48 dp; review
    // 2026-11-18 CMP-04 raised it from 44).
    expect(screen.getByRole("button").props.hitSlop).toBe(6);
  });

  it("says it is no longer busy once the spinner stops", () => {
    // Android keeps a state until told otherwise: dropping `busy` left
    // "Posisjon, busy" after a locate (walk 2026-12-24).
    const { rerender } = render(
      <IconButton icon="locate" label="Posisjon" busy />,
    );
    expect(screen.getByRole("button").props.accessibilityState).toMatchObject({
      busy: true,
    });
    rerender(<IconButton icon="locate" label="Posisjon" busy={false} />);
    expect(screen.getByRole("button").props.accessibilityState).toMatchObject({
      busy: false,
    });
  });

  it("needs no slop at 48 px", () => {
    render(<IconButton icon="add" label="Ny" size="lg" />);
    expect(screen.getByRole("button").props.hitSlop).toBe(0);
  });

  it("announces a count badge and caps the visible number", () => {
    render(
      <IconButton icon="notifications-outline" label="Varsler" badge={120} />,
    );
    expect(
      screen.getByRole("button", { name: "Varsler, 120 uleste" }),
    ).toBeTruthy();
    expect(screen.getByText("99+")).toBeTruthy();
  });

  it("says one unread in the singular", () => {
    render(
      <IconButton icon="notifications-outline" label="Varsler" badge={1} />,
    );
    expect(
      screen.getByRole("button", { name: "Varsler, 1 ulest" }),
    ).toBeTruthy();
  });

  it("does not fire when disabled and reports the state", () => {
    const onPress = jest.fn();
    render(<IconButton icon="add" label="Ny" disabled onPress={onPress} />);
    const btn = screen.getByRole("button");
    fireEvent.press(btn);
    expect(onPress).not.toHaveBeenCalled();
    expect(btn.props.accessibilityState).toMatchObject({ disabled: true });
  });

  it("reports selected state", () => {
    render(<IconButton icon="options-outline" label="Filter" selected />);
    expect(screen.getByRole("button").props.accessibilityState).toMatchObject({
      selected: true,
    });
  });
});
