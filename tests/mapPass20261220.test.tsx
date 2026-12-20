// Apple-design pass, Map (whole-app review 2026-12-19, Map #5, #8): the
// clock behind Live and Åpent moves on the minute, and a search that only
// finds groups stays on Søk, where they are listed.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { MapSearch } from "@/components/map/MapSearch";
import { searchFixtures } from "@/components/map/services/mapSearch";
import { groups } from "@/fixtures";
import { useMinute } from "@/hooks/useMinute";

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>
  );
}

afterEach(() => {
  jest.useRealTimers();
});

describe("useMinute", () => {
  it("moves with the clock while something reads it", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-20T12:00:30Z"));
    const { result, unmount } = renderHook(() => useMinute());
    const first = result.current;
    act(() => {
      jest.advanceTimersByTime(31_000);
    });
    expect(result.current).toBe(first + 1);
    unmount();
  });
});

describe("Søk", () => {
  // A word from a group's name that no place or experience matches.
  const groupOnly = groups
    .flatMap((g) => g.name.split(/\s+/))
    .find((w) => {
      if (w.length < 4) return false;
      const r = searchFixtures(w);
      return r.onMap === 0 && r.groups.length > 0;
    });

  (groupOnly ? it : it.skip)(
    "stays when only groups match, and goes to the map otherwise",
    () => {
      const onSubmit = jest.fn();
      render(
        <MapSearch
          initialQuery={groupOnly!}
          onBack={jest.fn()}
          onSubmit={onSubmit}
          onSelect={jest.fn()}
          autoFocus={false}
        />,
        { wrapper },
      );
      fireEvent(screen.getByDisplayValue(groupOnly!), "submitEditing", {
        nativeEvent: { text: groupOnly },
      });
      expect(onSubmit).not.toHaveBeenCalled();
      expect(screen.getByText("Grupper")).toBeTruthy();
      screen.unmount();

      // A query with places on the map still goes there.
      render(
        <MapSearch
          initialQuery="kafé"
          onBack={jest.fn()}
          onSubmit={onSubmit}
          onSelect={jest.fn()}
          autoFocus={false}
        />,
        { wrapper },
      );
      fireEvent(screen.getByDisplayValue("kafé"), "submitEditing", {
        nativeEvent: { text: "kafé" },
      });
      expect(onSubmit).toHaveBeenCalledWith("kafé");
    },
  );
});
