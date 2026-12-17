// HIG review S8 (0841): what a screen reader hears.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";

import { TimeSteppers } from "@/components/pickers/TimeSteppers";
import { Chart, chartSummary, Text } from "@/components/ui";
import { useFocusOnMount } from "@/hooks/useFocusOnMount";

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("Chart", () => {
  it("reads the bars' heights and the current period", () => {
    expect(chartSummary([20, 45.4, 80])).toBe(
      "3 stolper, høyde av 100: 20, 45, 80. Den siste er nåværende periode",
    );
    expect(chartSummary([10], false)).toBe("1 stolper, høyde av 100: 10");
    expect(chartSummary([])).toBe("Ingen stolper");
  });

  it("carries the summary as its value", () => {
    render(<Chart values={[10, 90]} accessibilityLabel="Visninger" />);
    expect(screen.getByLabelText("Visninger").props.accessibilityValue).toEqual(
      { text: chartSummary([10, 90]) },
    );
  });
});

describe("useFocusOnMount", () => {
  function Title() {
    const ref = useFocusOnMount();
    return <Text ref={ref}>Hva heter du?</Text>;
  }

  // The quiet case first: the other leaves a resolved focus call behind
  // (the test renderer mounts effects twice).
  it("does nothing without a screen reader", async () => {
    jest.useFakeTimers();
    jest
      .spyOn(AccessibilityInfo, "isScreenReaderEnabled")
      .mockResolvedValue(false);
    const send = jest
      .spyOn(AccessibilityInfo, "sendAccessibilityEvent")
      .mockImplementation(() => {});
    render(<Title />);
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(send).not.toHaveBeenCalled();
  });

  it("sends a screen reader to the new title", async () => {
    jest.useFakeTimers();
    jest
      .spyOn(AccessibilityInfo, "isScreenReaderEnabled")
      .mockResolvedValue(true);
    const send = jest
      .spyOn(AccessibilityInfo, "sendAccessibilityEvent")
      .mockImplementation(() => {});
    render(<Title />);
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(send).toHaveBeenCalledWith(expect.anything(), "focus");
  });
});

describe("TimeSteppers", () => {
  it("is one adjustable control with the time as its value", () => {
    const onChange = jest.fn();
    render(<TimeSteppers value="18:00" onChange={onChange} />);
    const box = screen.getByLabelText("Starter");
    expect(box.props.accessibilityRole).toBe("adjustable");
    expect(box.props.accessibilityValue).toEqual({ text: "18:00" });
    fireEvent(box, "accessibilityAction", {
      nativeEvent: { actionName: "increment" },
    });
    expect(onChange).toHaveBeenLastCalledWith("18:15");
    fireEvent(box, "accessibilityAction", {
      nativeEvent: { actionName: "hourDown" },
    });
    expect(onChange).toHaveBeenLastCalledWith("17:00");
  });
});
