// Phone walk 2026-12-20: the tab bar sat under every Legg til step. While a
// listing is being filled in the bar steps aside (src/lib/addFlow.ts), as
// Instagram's and TikTok's create screens do; the chooser keeps it.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AddWizard } from "@/features/add/AddWizard";
import { resetCreated } from "@/fixtures/created";
import { useAddFlowOpen } from "@/lib/addFlow";

jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    dismissTo: jest.fn(),
  },
  useLocalSearchParams: () => ({}),
  useFocusEffect: () => {},
}));

afterEach(() => resetCreated());

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>
  );
}

describe("Legg til and the tab bar", () => {
  it("is open only while a kind is being filled in", () => {
    const flag = renderHook(() => useAddFlowOpen());
    const view = render(<AddWizard />, { wrapper });
    expect(flag.result.current).toBe(false);
    fireEvent.press(screen.getByText("Sted"));
    flag.rerender({});
    expect(flag.result.current).toBe(true);
    view.unmount();
    flag.rerender({});
    expect(flag.result.current).toBe(false);
  });
});
