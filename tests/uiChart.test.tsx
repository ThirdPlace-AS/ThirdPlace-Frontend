// Chart (src/components/ui/Chart.tsx, P8): one summary label for screen
// readers, bars from the theme (edge grey, the last one ink; business review
// B-12), drawn once the card has a width, no grow-in under reduced motion,
// and each bar named by its period (B-10).
import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { BarChart } from "react-native-gifted-charts";

import { Chart } from "@/components/ui";
import { chartPeriodLabels, isoWeek } from "@/components/ui/Chart";
import { colors } from "@/theme";

jest.mock("react-native-gifted-charts", () => ({
  BarChart: jest.fn(() => null),
}));
let mockReduced = false;
jest.mock("@/hooks/useReducedMotion", () => ({
  useReducedMotion: () => mockReduced,
}));

const barChart = BarChart as unknown as jest.Mock;
type BarProps = {
  data: { value: number; frontColor: string }[];
  parentWidth: number;
  height: number;
  maxValue: number;
  isAnimated: boolean;
};
const lastProps = () => barChart.mock.calls.at(-1)![0] as BarProps;

function layout(width: number) {
  fireEvent(screen.getByLabelText("Visninger: stolpediagram"), "layout", {
    nativeEvent: { layout: { width, height: 160, x: 0, y: 0 } },
  });
}

describe("Chart", () => {
  it("is one image with the summary label and waits for a width", () => {
    barChart.mockClear();
    render(
      <Chart
        values={[10, 50, 90]}
        accessibilityLabel="Visninger: stolpediagram"
      />,
    );
    const card = screen.getByLabelText("Visninger: stolpediagram");
    expect(card.props.accessibilityRole).toBe("image");
    expect(barChart).not.toHaveBeenCalled();
  });

  it("draws relative bars in theme colours, the last one ink", () => {
    mockReduced = false;
    barChart.mockClear();
    render(
      <Chart
        values={[10, 50, 90]}
        accessibilityLabel="Visninger: stolpediagram"
      />,
    );
    layout(324);
    const p = lastProps();
    expect(p.maxValue).toBe(100);
    expect(p.parentWidth).toBe(300); // minus 12 px padding each side
    expect(p.height).toBe(136);
    expect(p.data.map((d) => d.value)).toEqual([10, 50, 90]);
    expect(p.data.map((d) => d.frontColor)).toEqual([
      colors.edge,
      colors.edge,
      colors.ink,
    ]);
    expect(p.isAnimated).toBe(true);
  });

  it("keeps every bar grey without highlightLast and skips the grow-in when reduced", () => {
    mockReduced = true;
    barChart.mockClear();
    render(
      <Chart
        values={[40, 60]}
        highlightLast={false}
        accessibilityLabel="Visninger: stolpediagram"
      />,
    );
    layout(200);
    const p = lastProps();
    expect(p.data.every((d) => d.frontColor === colors.edge)).toBe(true);
    expect(p.isAnimated).toBe(false);
  });
});

describe("Chart labels (business review B-10)", () => {
  // Friday 25 Dec 2026, ISO week 52.
  const NOW = new Date(2026, 11, 25, 12, 0);

  it("names days, weeks and months that end at now", () => {
    expect(chartPeriodLabels("day", 7, NOW)).toEqual([
      "Lør",
      "Søn",
      "Man",
      "Tir",
      "Ons",
      "Tor",
      "Fre",
    ]);
    expect(chartPeriodLabels("week", 5, NOW)).toEqual([
      "uke 48",
      "uke 49",
      "uke 50",
      "uke 51",
      "uke 52",
    ]);
    expect(chartPeriodLabels("month", 3, NOW)).toEqual(["Okt", "Nov", "Des"]);
    // Past eight bars a month is one letter.
    expect(chartPeriodLabels("month", 12, NOW).join("")).toBe("JFMAMJJASOND");
  });

  it("counts weeks as ISO weeks", () => {
    expect(isoWeek(new Date(2026, 11, 25))).toBe(52);
    expect(isoWeek(new Date(2027, 0, 1))).toBe(53);
    expect(isoWeek(new Date(2026, 0, 1))).toBe(1);
  });

  it("draws one name per bar under the bars, hidden from screen readers, and reads them in the summary", () => {
    barChart.mockClear();
    render(
      <Chart
        values={[10, 50, 90]}
        labels={["Ons", "Tor", "Fre"]}
        accessibilityLabel="Visninger: stolpediagram"
      />,
    );
    layout(324);
    // The bars give the label row its height.
    expect(lastProps().height).toBe(116);
    const row = screen.getByTestId("chart-labels", {
      includeHiddenElements: true,
    });
    expect(row.props.importantForAccessibility).toBe("no-hide-descendants");
    for (const name of ["Ons", "Tor", "Fre"])
      expect(
        screen.getByText(name, { includeHiddenElements: true }),
      ).toBeTruthy();
    expect(
      screen.getByLabelText("Visninger: stolpediagram").props
        .accessibilityValue,
    ).toEqual({
      text: "3 stolper, høyde av 100: Ons 10, Tor 50, Fre 90. Den siste er nåværende periode",
    });
  });

  it("draws no label row without labels, or when they do not match the bars", () => {
    barChart.mockClear();
    render(
      <Chart
        values={[10, 50, 90]}
        labels={["Ons", "Tor"]}
        accessibilityLabel="Visninger: stolpediagram"
      />,
    );
    layout(324);
    expect(lastProps().height).toBe(136);
    expect(
      screen.queryByTestId("chart-labels", { includeHiddenElements: true }),
    ).toBeNull();
  });
});
