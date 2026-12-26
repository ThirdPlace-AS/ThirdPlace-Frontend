// Fix-all round 2026-12-25: ProgressBar as a meter (tone, size, decorative),
// the one read-only Tag, ListRow's title lines and centred trailing node,
// and the time steppers' full stop.
import { describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet, View } from "react-native";

import { TimeSteppers } from "@/components/pickers/TimeSteppers";
import { Badge, ListRow, ProgressBar, Tag } from "@/components/ui";

const classOf = (node: { props: { className?: unknown } }) =>
  String(node.props.className ?? "");
/** The composite Views (className is still a prop there). */
const views = () => screen.UNSAFE_getAllByType(View);
const track = () => views().find((v) => v.props.testID === "progress-bar")!;
const fillClass = () => classOf(views()[views().length - 1]!);
const heightOf = (node: { props: { style?: unknown } }) =>
  (StyleSheet.flatten(node.props.style as never) as { height?: number })
    ?.height;
const fillHeight = () => heightOf(views()[views().length - 1]!);

describe("ProgressBar as a meter", () => {
  it("keeps the ember 4 pt flow bar by default", () => {
    render(<ProgressBar fill={0.5} />);
    // Real pt as a style: h-1 is 3.5 pt under the 14 px rem.
    expect(heightOf(track())).toBe(4);
    expect(fillClass()).toContain("bg-ember");
    expect(screen.getByRole("progressbar")).toBeTruthy();
  });

  it("takes an ink or warning fill and the 8 pt size", () => {
    const { rerender } = render(
      <ProgressBar fill={0.4} tone="ink" size="md" inset={0} />,
    );
    expect(fillClass()).toContain("bg-ink");
    expect(fillHeight()).toBe(8);
    expect(heightOf(track())).toBe(8);
    rerender(<ProgressBar fill={1} tone="warning" size="md" inset={0} />);
    expect(fillClass()).toContain("bg-warning");
  });

  it("decorative hides it and its label from screen readers", () => {
    render(<ProgressBar fill={0.6} tone="ink" decorative />);
    expect(screen.queryByRole("progressbar")).toBeNull();
    const t = track();
    expect(t.props.accessible).toBe(false);
    expect(t.props.importantForAccessibility).toBe("no-hide-descendants");
    expect(t.props.accessibilityLabel).toBeUndefined();
    expect(t.props.accessibilityValue).toBeUndefined();
  });
});

describe("Tag", () => {
  it("is a read-only grey tile with radius sm and caption text", () => {
    render(<Tag label="Uteservering" />);
    expect(screen.getByText("Uteservering")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    const tile = views()[0]!;
    expect(classOf(tile)).toContain("rounded-sm");
    expect(classOf(tile)).toContain("bg-surfaceMuted");
  });

  it("has a success tone with an icon for a confirmed fact", () => {
    render(<Tag label="Verifisert" tone="success" icon="checkmark-circle" />);
    expect(classOf(views()[0]!)).toContain("bg-success/15");
    expect(screen.getByText("Verifisert")).toBeTruthy();
  });
});

describe("ListRow title lines and trailing", () => {
  it("lets the title wrap to titleLines, never fewer than the text size gives", () => {
    const { rerender } = render(<ListRow title="Galleri Kveldslys" />);
    const base = screen.getByText("Galleri Kveldslys").props
      .numberOfLines as number;
    rerender(<ListRow title="Galleri Kveldslys" titleLines={base + 1} />);
    expect(screen.getByText("Galleri Kveldslys").props.numberOfLines).toBe(
      base + 1,
    );
    rerender(<ListRow title="Galleri Kveldslys" titleLines={1} />);
    expect(screen.getByText("Galleri Kveldslys").props.numberOfLines).toBe(
      base,
    );
  });

  it("wraps a one-line row's trailing node so the row centres it", () => {
    render(
      <ListRow title="Skjult hage" trailing={<Badge label="Godkjent" />} />,
    );
    const all = views();
    const shell = all.findIndex((v) => classOf(v).includes("self-start"));
    // The View just above the Badge's shell is the plain holder the row
    // centres (no class, so no self-start of its own).
    const holder = all[shell - 1]!;
    expect(classOf(holder)).toBe("");
    expect(holder.props.children).toBeTruthy();
  });

  it("leaves a two-line row's trailing node beside the title", () => {
    render(
      <ListRow
        title="Skjult hage"
        subtitle="Park"
        trailing={<Badge label="Godkjent" />}
      />,
    );
    const all = views();
    const shell = all.findIndex((v) => classOf(v).includes("self-start"));
    // Straight after the title column's last View: no holder in between.
    expect(classOf(all[shell - 1]!)).not.toBe("");
  });
});

describe("TimeSteppers", () => {
  it("shows the time with the full stop and keeps the HH:MM value", () => {
    const onChange = jest.fn();
    render(<TimeSteppers value="18:15" onChange={onChange} />);
    expect(screen.getByText(".")).toBeTruthy();
    expect(screen.queryByText(":")).toBeNull();
    expect(screen.getByText("18")).toBeTruthy();
    expect(screen.getByText("15")).toBeTruthy();
  });
});
