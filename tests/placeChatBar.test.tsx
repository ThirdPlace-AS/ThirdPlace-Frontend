// A place's chat shows once, in its page's Samtalen section (founder
// 2026-12-25: the floating chat card went, on the map's page sheet and on
// /place). The section joins the chat and opens it, and asks a guest to sign
// in first.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { PlaceContent } from "@/components/map/content/PlaceContent";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { PlacePageBody } from "@/features/place/PlaceScreen";
import { chatForPlace, placeById } from "@/fixtures";
import { resetJoinedChats } from "@/lib/joinedChats";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => ({}),
  useFocusEffect: () => {},
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>
  );
}

// A catalogue city space: its chat is not joined to begin with.
const PLACE = "p-klatring-r";

afterEach(() => {
  resetJoinedChats();
  mockPush.mockClear();
});

describe("a place's chat", () => {
  it("the sheet's page body has its Samtalen section, which joins and opens", () => {
    const chat = chatForPlace(PLACE)!;
    render(<PlaceContent id={PLACE} />, { wrapper });
    expect(screen.getAllByText("Samtalen")).toHaveLength(1);
    fireEvent.press(screen.getByText("Bli med i samtalen"));
    expect(mockPush).toHaveBeenCalledWith(`/chat/${chat.id}`);
  });

  it("/place shows it once, with no floating card", () => {
    jest.useFakeTimers();
    try {
      render(<PlacePageBody place={placeById(PLACE)!} />, { wrapper });
      act(() => jest.runOnlyPendingTimers());
      expect(screen.getAllByText("Samtalen")).toHaveLength(1);
      expect(screen.getAllByText("Bli med i samtalen")).toHaveLength(1);
    } finally {
      jest.useRealTimers();
    }
  });

  it("asks a guest to sign in before joining", () => {
    const g = renderHook(() => useGuestMode());
    act(() => g.result.current.setGuest(true));
    try {
      render(<PlaceContent id={PLACE} />, { wrapper });
      fireEvent.press(screen.getByText("Bli med i samtalen"));
      expect(mockPush).not.toHaveBeenCalled();
    } finally {
      act(() => g.result.current.setGuest(false));
    }
  });
});
