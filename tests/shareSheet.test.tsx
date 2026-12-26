// Del's «DM» puts the link in a chat you pick (HIG review PAGES-02, 0835):
// it used to say «Delt i en melding» with nothing sent. A tap picks the chat
// and «Send» sends (controls review 2026-12-24, item 28), with a search.
import { describe, expect, it, jest } from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ShareSheet } from "@/components/actions/ActionSheets";
import { chats } from "@/fixtures";
import { useThreads } from "@/lib/chatThreads";

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>
  );
}

describe("ShareSheet DM", () => {
  it("lists your chats and sends the link to the one you pick", () => {
    jest.useFakeTimers();
    const onClose = jest.fn();
    render(<ShareSheet title="Morgenkaffe" slug="e/e1" onClose={onClose} />, {
      wrapper,
    });
    fireEvent.press(screen.getByText("DM"));
    expect(screen.getByText("Send til")).toBeTruthy();
    // The first chat in the list (only chats you are in show).
    const row = screen.getAllByRole("radio")[0]!;
    const name = String(row.props.accessibilityLabel);
    const chat = chats.find((c) => c.name === name)!;
    // Nothing to send before a chat is picked.
    expect(screen.queryByText(/^Send til /)).toBeNull();
    fireEvent.press(row);
    const checked = screen.getAllByRole("radio", { checked: true });
    expect(checked.map((r) => r.props.accessibilityLabel)).toEqual([name]);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.press(screen.getByText(`Send til ${name}`));
    const { result } = renderHook(() => useThreads());
    expect(result.current[chat.id]?.sent.at(-1)?.text).toBe(
      "Morgenkaffe: thirdplace.app/e/e1",
    );
    act(() => {
      jest.runAllTimers();
    });
    expect(onClose).toHaveBeenCalled();
    jest.useRealTimers();
  });
});
