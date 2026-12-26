// HIG review CREATE-12 (0850): holding a time stepper button keeps stepping
// until the finger lifts; a tap is still one step.
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";

import {
  HOLD_DELAY_MS,
  REPEAT_MS,
  TimeSteppers,
} from "@/components/pickers/TimeSteppers";

function Harness({ start }: { start: string }) {
  const [value, setValue] = useState(start);
  return <TimeSteppers value={value} onChange={setValue} />;
}

// One act per step: the app renders between steps (each is its own timer
// task), and a single act would hold every render back to its end.
const steps = (n: number) => {
  for (let i = 0; i < n; i += 1)
    act(() => {
      jest.advanceTimersByTime(REPEAT_MS);
    });
};

const valueOf = () =>
  (
    screen.getByLabelText("Starter").props.accessibilityValue as {
      text: string;
    }
  ).text;

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

describe("TimeSteppers hold-to-repeat", () => {
  it("a tap is one step", () => {
    render(<Harness start="18:00" />);
    fireEvent.press(screen.getByLabelText("Én time senere"));
    expect(valueOf()).toBe("19:00");
  });

  it("a hold steps from the value each step set, and stops on release", () => {
    render(<Harness start="18:00" />);
    const down = screen.getByLabelText("Én time tidligere");
    fireEvent(down, "longPress");
    expect(valueOf()).toBe("17:00");
    steps(3);
    expect(valueOf()).toBe("14:00");
    fireEvent(down, "pressOut");
    steps(10);
    expect(valueOf()).toBe("14:00");
  });

  it("minutes wrap within the hour while held", () => {
    render(<Harness start="18:30" />);
    const up = screen.getByLabelText("15 minutter senere");
    fireEvent(up, "longPress");
    steps(2);
    fireEvent(up, "pressOut");
    expect(valueOf()).toBe("18:15");
  });

  it("holds start after the long-press delay", () => {
    render(<Harness start="18:00" />);
    // All four buttons wait the same hold before repeating.
    expect(
      screen.UNSAFE_queryAllByProps({ delayLongPress: HOLD_DELAY_MS }).length,
    ).toBeGreaterThanOrEqual(4);
  });

  it("stops when the stepper goes away mid-hold", () => {
    const onChange = jest.fn();
    const { unmount } = render(
      <TimeSteppers value="18:00" onChange={onChange} />,
    );
    fireEvent(screen.getByLabelText("Én time senere"), "longPress");
    expect(onChange).toHaveBeenCalledTimes(1);
    unmount();
    act(() => {
      jest.advanceTimersByTime(REPEAT_MS * 5);
    });
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
