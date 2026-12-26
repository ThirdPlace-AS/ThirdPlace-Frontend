// Phone walk 2026-12-20: the like toast («Du likte …», «Bli med i praten»)
// sat at the top over Sveip's tab row, so a tap meant for a tab opened the
// chat. The toast now starts below the row.
import { describe, expect, it, jest } from "@jest/globals";

import { HEAD_BAND_H } from "@/components/swipe/SwipeCard";
import { offerChat } from "@/components/swipe/SwipeDeck";
import type { DeckItem } from "@/components/swipe/deckItems";

const mockShowToast = jest.fn();
jest.mock("@/components/Toast", () => ({
  showToast: (t: unknown) => mockShowToast(t),
  dismissToast: () => {},
  showToastAfterSheet: () => {},
}));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
  useFocusEffect: () => {},
  useLocalSearchParams: () => ({}),
}));

describe("Sveip's like toast", () => {
  it("sits below the tab row", () => {
    offerChat({ title: "Kafé Labben", chatId: "c1" } as DeckItem);
    expect(mockShowToast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Du likte Kafé Labben",
        topOffset: HEAD_BAND_H,
      }),
    );
  });

  it("is not shown for an item without a chat", () => {
    mockShowToast.mockClear();
    offerChat({ title: "Uten chat" } as DeckItem);
    expect(mockShowToast).not.toHaveBeenCalled();
  });
});
