import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import {
  Avatar,
  initialsOf,
  Input,
  ListRow,
  MetaRow,
  SearchBar,
} from "@/components/ui";
import { resetA11yPrefs, setA11yPrefs, TEXT_SCALE } from "@/lib/a11yPrefs";

describe("Avatar", () => {
  it("derives initials from first and last name", () => {
    expect(initialsOf("Maria Movik")).toBe("MM");
    expect(initialsOf("  åse  kvam ")).toBe("ÅK");
    expect(initialsOf("Cher")).toBe("C");
  });

  it("is an image labelled with the name, unless decorative", () => {
    render(<Avatar name="Maria Movik" />);
    expect(screen.getByRole("image", { name: "Maria Movik" })).toBeTruthy();
    expect(screen.getByText("MM")).toBeTruthy();
  });
});

describe("ListRow", () => {
  it("is a button with a chevron when pressable", () => {
    const onPress = jest.fn();
    render(<ListRow title="Personvern" value="På" onPress={onPress} />);
    fireEvent.press(screen.getByRole("button", { name: "Personvern" }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByText("På")).toBeTruthy();
  });

  it("is static without onPress", () => {
    render(<ListRow title="Maria" subtitle="Vert" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Vert")).toBeTruthy();
  });

  it("MetaRow renders its text", () => {
    render(<MetaRow icon="time-outline" text="08–16" />);
    expect(screen.getByText("08–16")).toBeTruthy();
  });
});

describe("Input", () => {
  it("shows an error message and announces it as a hint", () => {
    render(
      <Input
        label="E-post"
        value="x"
        onChangeText={() => {}}
        error="Ugyldig e-post"
      />,
    );
    expect(screen.getByText("Ugyldig e-post")).toBeTruthy();
    expect(screen.getByLabelText("E-post").props.accessibilityHint).toBe(
      "Ugyldig e-post",
    );
  });

  it("is not editable without onChangeText", () => {
    render(<Input label="Navn" />);
    expect(screen.getByLabelText("Navn").props.editable).toBe(false);
  });
  // Business review 2026-12-25 B-52: a muted prefix inside the field.
  describe("prefix", () => {
    const flat = (style: unknown) =>
      Object.assign({}, ...([style].flat(Infinity) as object[]));
    const edge = (label: string) => {
      const s = flat(screen.getByLabelText(label).props.style) as {
        borderWidth: number;
        paddingLeft: number;
      };
      return s.borderWidth + s.paddingLeft;
    };

    it("shows the prefix and starts the value after it, on focus too", () => {
      render(
        <Input
          label="Instagram"
          prefix="@"
          value="bedrift"
          onChangeText={() => {}}
        />,
      );
      // Hidden from screen readers: the label names the field.
      expect(screen.queryByText("@")).toBeNull();
      const prefix = screen.getByText("@", { includeHiddenElements: true });
      expect(edge("Instagram")).toBe(17);
      fireEvent(prefix, "layout", {
        nativeEvent: { layout: { x: 0, y: 0, width: 12.4, height: 24 } },
      });
      expect(edge("Instagram")).toBe(17 + 13);
      // The 2 pt focus border does not move the text.
      fireEvent(screen.getByLabelText("Instagram"), "focus");
      expect(edge("Instagram")).toBe(17 + 13);
      expect(
        screen.getByText("@", { includeHiddenElements: true }),
      ).toBeTruthy();
    });

    it("is muted and grows with Større tekst", () => {
      act(() => setA11yPrefs({ largerText: true }));
      try {
        render(
          <Input
            label="Facebook"
            prefix="facebook.com/"
            value=""
            onChangeText={() => {}}
          />,
        );
        const prefix = screen.getByText("facebook.com/", {
          includeHiddenElements: true,
        });
        const fieldSize = (
          flat(screen.getByLabelText("Facebook").props.style) as {
            fontSize: number;
          }
        ).fontSize;
        expect(fieldSize).toBeCloseTo(16 * TEXT_SCALE);
        expect(
          (flat(prefix.props.style) as { fontSize: number }).fontSize,
        ).toBeCloseTo(fieldSize);
        expect(prefix.props.className).toContain("text-muted");
      } finally {
        act(() => resetA11yPrefs());
      }
    });

    it("leaves fields without a prefix as they were", () => {
      render(<Input label="Navn" value="Kari" onChangeText={() => {}} />);
      expect(edge("Navn")).toBe(17);
    });
  });
});

describe("SearchBar", () => {
  it("offers a clear button only when there is text", () => {
    const onChangeText = jest.fn();
    const { rerender } = render(
      <SearchBar placeholder="Søk" value="" onChangeText={onChangeText} />,
    );
    expect(screen.queryByRole("button", { name: "Tøm søk" })).toBeNull();
    rerender(
      <SearchBar placeholder="Søk" value="jazz" onChangeText={onChangeText} />,
    );
    fireEvent.press(screen.getByRole("button", { name: "Tøm søk" }));
    expect(onChangeText).toHaveBeenCalledWith("");
  });
});
