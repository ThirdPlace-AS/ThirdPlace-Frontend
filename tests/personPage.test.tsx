// Phase 13 J3: the person page per PDF p13 — Følg + Melding (the direct
// message, existing or new), shared interests marked, Rapporter / Blokker
// behind the •••, guests asked to sign in.
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  within,
} from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import PersonScreen from "@/features/people/PersonScreen";
import { chatById, experiencesHostedBy } from "@/fixtures";
import { resetCreated } from "@/fixtures/created";
import { resetFollowing, useFollowing } from "@/lib/following";

const mockPush = jest.fn();
let mockParams: Record<string, string> = { id: "u1" };
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => mockParams,
  // The bar over the cover sets the status bar's style on focus (0873).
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

beforeEach(() => {
  mockPush.mockClear();
  mockParams = { id: "u1" };
});
afterEach(() => {
  act(() => {
    resetCreated();
    resetFollowing();
  });
});

describe("person page (PDF p13)", () => {
  it("Melding opens the existing direct message", () => {
    render(<PersonScreen />, { wrapper });
    fireEvent.press(screen.getByText("Melding"));
    expect(mockPush).toHaveBeenLastCalledWith("/chat/c2");
  });

  it("Melding starts one direct message per person", () => {
    mockParams = { id: "u2" };
    render(<PersonScreen />, { wrapper });
    fireEvent.press(screen.getByText("Melding"));
    const href = mockPush.mock.calls.at(-1)?.[0] as string;
    const id = href.replace("/chat/", "");
    const chat = chatById(id);
    expect(chat?.type).toBe("dm");
    expect(chat?.personId).toBe("u2");
    // A direct message carries the person's full name (walk 4, 2026-12-25).
    expect(chat?.name).toBe("Jonas Berg");
    fireEvent.press(screen.getByText("Melding"));
    expect(mockPush).toHaveBeenLastCalledWith(href);
  });

  it("runs the cover up to the top with back, handle and Mer over it (0873)", () => {
    render(<PersonScreen />, { wrapper });
    const bar = screen.getByTestId("cover-top-bar");
    expect(within(bar).getByLabelText("Tilbake")).toBeTruthy();
    expect(within(bar).getByRole("header", { name: "@maria" })).toBeTruthy();
    expect(within(bar).getByLabelText("Mer")).toBeTruthy();
    // The photo grows by the status bar and the bar (24 + 56 in this test).
    const cover = screen.getByTestId("profile-cover-photo");
    expect(cover.props.style).toMatchObject({ height: 150 + 24 + 56 });
  });

  it("marks shared interests", () => {
    render(<PersonScreen />, { wrapper });
    // Maria shares Kaffe and Fotografi with the profile.
    // Named chips since 2026-12-25 (walk 4 item 26): shared ones say so.
    expect(screen.getByText("2 felles interesser")).toBeTruthy();
    expect(screen.getByLabelText("Kaffe, felles")).toBeTruthy();
  });

  it("Følg uses the shared following store", () => {
    const f = renderHook(() => useFollowing());
    render(<PersonScreen />, { wrapper });
    // Maria follows you, so the button offers to follow back.
    fireEvent.press(screen.getByLabelText("Følg tilbake Maria Movik"));
    expect(f.result.current.has("u1")).toBe(true);
  });

  it("guests are asked to sign in before writing", () => {
    const g = renderHook(() => useGuestMode());
    act(() => g.result.current.setGuest(true));
    try {
      render(<PersonScreen />, { wrapper });
      fireEvent.press(screen.getByText("Melding"));
      expect(mockPush).not.toHaveBeenCalled();
      expect(screen.getByText(/for å sende meldinger/)).toBeTruthy();
    } finally {
      act(() => g.result.current.setGuest(false));
    }
  });

  it("lists everything the person hosts (Phase 19 B1)", () => {
    // Henrik hosts Badstue's and Bading's opplevelse and arrangement.
    mockParams = { id: "u10" };
    const hosted = experiencesHostedBy("u10");
    expect(hosted.length).toBeGreaterThanOrEqual(4);
    render(<PersonScreen />, { wrapper });
    for (const e of hosted) expect(screen.getByText(e.title)).toBeTruthy();
    fireEvent.press(screen.getByText(hosted[1]!.title));
    expect(mockPush).toHaveBeenLastCalledWith(`/experience/${hosted[1]!.id}`);
  });

  it("Rapporter and Blokker sit behind the •••", () => {
    jest.useFakeTimers();
    try {
      render(<PersonScreen />, { wrapper });
      expect(screen.queryByText("Blokker")).toBeNull();
      fireEvent.press(screen.getByLabelText("Mer"));
      fireEvent.press(screen.getByText("Blokker"));
      act(() => {
        jest.advanceTimersByTime(400);
      });
      expect(screen.getByText(/Blokkere Maria/)).toBeTruthy();
      // The confirm names who it blocks (review 2026-11-18 CMP-09).
      expect(
        screen.getByRole("button", { name: "Blokker Maria" }),
      ).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });
});
