// State audit 2026-12-26: the states a modern component has and ours
// lacked. A failed photo ends its loading and shows a fallback, a failed
// avatar falls back to initials, toasts say success or error, and rows,
// fields, follow/save buttons and segmented controls can be disabled or busy.
import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Image } from "expo-image";
import { ActivityIndicator } from "react-native";

import { ToastCard } from "@/components/Toast";
import {
  Avatar,
  FollowButton,
  HeartToggle,
  Input,
  ListRow,
  LoadingImage,
  Segmented,
} from "@/components/ui";

const PHOTO = { uri: "https://example.invalid/p.jpg" };

describe("photos that fail", () => {
  it("LoadingImage ends its loading and says the image could not be shown", () => {
    render(<LoadingImage source={PHOTO} style={{ width: 100, height: 100 }} />);
    expect(screen.queryByLabelText("Bildet kunne ikke vises")).toBeNull();
    fireEvent(screen.UNSAFE_getByType(Image), "error", { error: "404" });
    expect(screen.getByLabelText("Bildet kunne ikke vises")).toBeTruthy();
    expect(screen.queryByLabelText("Laster bilde")).toBeNull();
  });

  it("Avatar falls back to the initials", () => {
    render(<Avatar name="Kari Nordmann" source={PHOTO} />);
    expect(screen.queryByText("KN")).toBeNull();
    fireEvent(screen.UNSAFE_getByType(Image), "error", { error: "404" });
    expect(screen.getByText("KN")).toBeTruthy();
  });
});

describe("toast tones", () => {
  it("an error says so to a screen reader", () => {
    render(
      <ToastCard
        toast={{ title: "Kunne ikke lagre", tone: "error" }}
        onClose={() => {}}
      />,
    );
    expect(screen.getByLabelText("Feil: Kunne ikke lagre")).toBeTruthy();
  });
});

describe("disabled and busy", () => {
  it("a disabled row is announced and ignores a press", () => {
    const onPress = jest.fn();
    render(<ListRow title="Eksporter" onPress={onPress} disabled />);
    const row = screen.getByRole("button", { name: "Eksporter" });
    expect(row.props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(row);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("a busy row shows a spinner and ignores a second press", () => {
    const onPress = jest.fn();
    render(<ListRow title="Logg ut" onPress={onPress} busy />);
    const row = screen.getByRole("button", { name: "Logg ut" });
    expect(row.props.accessibilityState).toMatchObject({ busy: true });
    expect(screen.UNSAFE_getAllByType(ActivityIndicator)).toHaveLength(1);
    fireEvent.press(row);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("a disabled field can't be typed in", () => {
    render(
      <Input label="E-post" value="a@b.no" onChangeText={() => {}} disabled />,
    );
    const field = screen.getByDisplayValue("a@b.no");
    expect(field.props.editable).toBe(false);
    expect(field.props.accessibilityState).toMatchObject({ disabled: true });
  });

  it("a busy Følg shows a spinner and ignores the press", () => {
    const onPress = jest.fn();
    render(
      <FollowButton following={false} onPress={onPress} busy name="Per" />,
    );
    expect(screen.queryByText("Følg")).toBeNull();
    const button = screen.getByRole("button", { name: "Følg Per" });
    expect(button.props.accessibilityState).toMatchObject({ busy: true });
    fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("a disabled save button ignores the press", () => {
    const onToggle = jest.fn();
    render(
      <HeartToggle
        kind="heart"
        selected={false}
        onToggle={onToggle}
        disabled
      />,
    );
    fireEvent.press(screen.getByRole("button", { name: "Lagre" }));
    expect(onToggle).not.toHaveBeenCalled();
  });

  it("a disabled Segmented ignores a pick", () => {
    const onChange = jest.fn();
    render(
      <Segmented
        options={["Ja", "Nei"]}
        index={0}
        onChange={onChange}
        disabled
      />,
    );
    fireEvent.press(screen.getByRole("radio", { name: "Nei" }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
