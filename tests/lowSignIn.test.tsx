// HIG review Low L1 (0852): sign-in, text fields and pressed states.
// Password fields show their own «Vis» / «Skjul» (PHONE-18), a clearable
// field empties with one press (CREATE-03), «Logg inn» is the brand's main
// button and the provider buttons share its radius (PHONE-18), text links
// have a 44 pt box and a pressed dim (PHONE-19, DS-18), and full-width rows
// tint while pressed (DS-18).
import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import Login from "../app/(auth)/login";
import Register from "../app/register";
import { SocialAuthButtons } from "@/components/auth/SocialAuthButtons";
import { Input, ListRow, Text, TextLink } from "@/components/ui";

jest.mock("expo-router", () => {
  const { Fragment, createElement } =
    jest.requireActual<typeof import("react")>("react");
  return {
    router: {
      push: jest.fn(),
      back: jest.fn(),
      replace: jest.fn(),
      navigate: jest.fn(),
      canGoBack: () => true,
      dismissAll: jest.fn(),
    },
    Link: ({ children }: { children: React.ReactNode }) =>
      createElement(Fragment, null, children),
    useFocusEffect: () => {},
  };
});

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>
  );
}

describe("password fields show and hide", () => {
  it("Logg inn's password field has its own Vis / Skjul", () => {
    render(<Login />, { wrapper });
    const field = () => screen.getByLabelText("Passord");
    expect(field().props.secureTextEntry).toBe(true);
    fireEvent.press(screen.getByRole("button", { name: "Vis passord" }));
    expect(field().props.secureTextEntry).toBe(false);
    expect(screen.getByText("Skjul")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "Skjul passord" }));
    expect(field().props.secureTextEntry).toBe(true);
  });

  it("a screen that draws its own toggle keeps only that one", () => {
    render(<Register />, { wrapper });
    expect(screen.getAllByRole("button", { name: "Vis passord" })).toHaveLength(
      1,
    );
  });
});

describe("clearable fields", () => {
  it("empty with one press while they hold text", () => {
    const onChangeText = jest.fn();
    const { rerender } = render(
      <Input
        label="Navn"
        value="Løpegjengen på Løkka"
        onChangeText={onChangeText}
        clearable
      />,
    );
    fireEvent.press(screen.getByRole("button", { name: "Tøm feltet" }));
    expect(onChangeText).toHaveBeenCalledWith("");
    rerender(
      <Input label="Navn" value="" onChangeText={onChangeText} clearable />,
    );
    expect(screen.queryByRole("button", { name: "Tøm feltet" })).toBeNull();
  });

  it("only when asked for", () => {
    render(<Input label="Navn" value="Kaffe" onChangeText={() => {}} />);
    expect(screen.queryByRole("button", { name: "Tøm feltet" })).toBeNull();
  });
});

describe("buttons and links", () => {
  it("Logg inn is the brand's main button", () => {
    render(<Login />, { wrapper });
    expect(
      screen.UNSAFE_queryAllByProps({ label: "Logg inn", variant: "ember" }),
    ).toHaveLength(1);
  });

  it("the provider buttons share the buttons' radius", () => {
    render(<SocialAuthButtons verb="Logg inn med" onContinue={() => {}} />);
    const surfaces = screen.UNSAFE_queryAllByProps({ pressedScale: 0.99 });
    expect(surfaces.length).toBeGreaterThan(0);
    for (const s of surfaces) {
      expect(s.props.contentClassName).toContain("rounded-sm");
      expect(s.props.contentClassName).not.toContain("rounded-full");
    }
  });

  it("text links have a 44 pt box and dim while pressed", () => {
    render(<Login />, { wrapper });
    for (const name of ["Glemt passord?", "Registrer deg"]) {
      const link = screen.getByRole("link", { name });
      expect(StyleSheet.flatten(link.props.style).minHeight).toBe(44);
    }
    render(
      <TextLink onPress={() => {}}>
        <Text>Fortsett som gjest</Text>
      </TextLink>,
    );
    expect(screen.UNSAFE_queryAllByProps({ feedback: "dim" }).length).toBe(1);
  });

  it("a full-width row tints while pressed; a card still scales", () => {
    render(<ListRow title="Varsler" onPress={() => {}} />);
    expect(screen.UNSAFE_queryAllByProps({ feedback: "fill" })).toHaveLength(1);
    render(<ListRow title="Kort" variant="card" onPress={() => {}} />);
    expect(screen.UNSAFE_queryAllByProps({ feedback: "scale" })).toHaveLength(
      1,
    );
  });
});
