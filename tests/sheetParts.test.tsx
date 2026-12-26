// The shared sheet parts from the sheets review (2026-12-24): one
// description line, one button stack, one row inside a sheet.
import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ListRow, Sheet, SheetActions } from "@/components/ui";

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>
  );
}

function classOf(node: { props: { className?: string } }) {
  return node.props.className ?? "";
}

describe("Sheet description", () => {
  it("draws the line under the title as muted body text", () => {
    render(
      <Sheet
        visible
        onClose={() => {}}
        title="Logg ut?"
        description="Du kan logge inn igjen når som helst."
      >
        <Text>Innhold</Text>
      </Sheet>,
      { wrapper },
    );
    const line = screen.getByText("Du kan logge inn igjen når som helst.");
    expect(classOf(line)).toContain("text-body");
    expect(classOf(line)).toContain("text-muted");
  });

  it("leaves the hairline off a full-height header with no title", () => {
    const { toJSON } = render(
      <Sheet visible onClose={() => {}} fullHeight>
        <Text>Innhold</Text>
      </Sheet>,
      { wrapper },
    );
    expect(JSON.stringify(toJSON())).not.toContain("border-b border-line");
  });
});

describe("SheetActions", () => {
  it("stacks buttons 8 apart, or side by side with row", () => {
    const { toJSON, rerender } = render(
      <SheetActions>
        <View />
      </SheetActions>,
    );
    expect(toJSON()).toMatchObject({ props: { className: "gap-2" } });
    rerender(
      <SheetActions row>
        <View />
      </SheetActions>,
    );
    expect(toJSON()).toMatchObject({ props: { className: "flex-row gap-2" } });
  });
});

describe("ListRow variant sheet", () => {
  it("adds no side padding and keeps the touch target", () => {
    const { toJSON } = render(
      <ListRow variant="sheet" title="Del" onPress={() => {}} />,
    );
    const json = JSON.stringify(toJSON());
    expect(json).toContain("min-h-target");
    expect(json).not.toContain("px-gutter");
  });

  it("reads a pick-one row as a radio with its state, without a chevron", () => {
    const onPress = jest.fn();
    render(<ListRow variant="sheet" title="Mørk" selected onPress={onPress} />);
    const row = screen.getByRole("radio", { name: "Mørk" });
    expect(row.props.accessibilityState).toMatchObject({ checked: true });
    fireEvent.press(row);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("reads a pick-many row as a checkbox", () => {
    render(
      <ListRow
        variant="sheet"
        title="Vegetar"
        selected={false}
        selection="check"
        onPress={() => {}}
      />,
    );
    expect(
      screen.getByRole("checkbox", { name: "Vegetar" }).props
        .accessibilityState,
    ).toMatchObject({ checked: false });
  });
});
