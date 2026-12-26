// HIG review Low L3 (0854): sheets and pages. The safe answer in a
// destructive confirm is the quiet button (PAGES-05); sheet titles keep two
// lines (PAGES-13); an address can be copied and moves its button under it
// at larger text (PAGES-18, PHONE-14); a group page has Del and Rapporter
// gruppen behind its ••• (PAGES-14).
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
} from "@testing-library/react-native";
import { Share } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { CancelSheet } from "@/components/actions/ActionSheets";
import { AddressRow } from "@/components/experience/ExperienceSections";
import { SheetHeader } from "@/components/ui/Sheet";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import GroupScreen from "@/features/groups/GroupScreen";
import { groupById } from "@/fixtures";
import { resetA11yPrefs, setA11yPrefs } from "@/lib/a11yPrefs";

// Jest's React Native mock reports a font scale of 2; these cases start at 1.
const mockWindow = { width: 360, height: 780, scale: 3, fontScale: 1 };
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: () => mockWindow,
}));

jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    navigate: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => ({ id: "g1" }),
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

beforeEach(() => act(() => resetA11yPrefs()));
afterEach(() => act(() => resetA11yPrefs()));

describe("destructive confirms", () => {
  it("fill only the red button; Behold opplevelsen is quiet", () => {
    render(
      <CancelSheet
        title="Morgenyoga i Frognerparken"
        going={3}
        onClose={jest.fn()}
        onConfirm={jest.fn()}
      />,
      { wrapper },
    );
    const keep = screen.UNSAFE_getAllByProps({ label: "Behold opplevelsen" });
    expect(keep[0]!.props.variant).toBe("secondary");
    const cancel = screen.UNSAFE_getAllByProps({ label: "Avlys" });
    expect(cancel[0]!.props.variant).toBe("danger");
  });

  it("keep a long title on two lines", () => {
    render(
      <CancelSheet
        title="Morgenyoga i Frognerparken"
        going={3}
        onClose={jest.fn()}
        onConfirm={jest.fn()}
      />,
      { wrapper },
    );
    const title = screen.getByText("Avlyse Morgenyoga i Frognerparken?");
    expect(title.props.numberOfLines).toBe(2);
  });
});

describe("AddressRow", () => {
  const row = (
    <AddressRow
      name="Oslo Kaffebar"
      address="Markveien 1, 0554 Oslo"
      coord={[10.75, 59.92]}
    />
  );

  it("lets the address be selected", () => {
    render(row, { wrapper });
    expect(screen.getByText("Markveien 1, 0554 Oslo").props.selectable).toBe(
      true,
    );
  });

  it("still shows the address and the button at larger text", () => {
    // The row/column switch is a className (not resolved under jest); the
    // emulator check covers the layout.
    act(() => setA11yPrefs({ largerText: true }));
    render(row, { wrapper });
    expect(screen.getByText("Markveien 1, 0554 Oslo")).toBeTruthy();
    expect(
      screen.getByLabelText("Veibeskrivelse til Oslo Kaffebar"),
    ).toBeTruthy();
  });
});

describe("sheet label", () => {
  it("shrinks a little at normal text, wraps at larger text", () => {
    const { rerender } = render(
      <SheetHeader label="Vietnamesisk restaurant" onClose={jest.fn()} />,
      { wrapper },
    );
    let label = screen.getByText("Vietnamesisk restaurant");
    expect(label.props.numberOfLines).toBe(1);
    expect(label.props.adjustsFontSizeToFit).toBe(true);
    act(() => setA11yPrefs({ largerText: true }));
    rerender(
      <SheetHeader label="Vietnamesisk restaurant" onClose={jest.fn()} />,
    );
    label = screen.getByText("Vietnamesisk restaurant");
    expect(label.props.numberOfLines).toBe(2);
    expect(label.props.adjustsFontSizeToFit).toBeFalsy();
  });
});

describe("group page •••", () => {
  const name = groupById("g1")!.name;

  it("shares the group's link", () => {
    jest.useFakeTimers();
    const share = jest
      .spyOn(Share, "share")
      .mockResolvedValue({ action: "sharedAction", activityType: undefined });
    try {
      render(<GroupScreen />, { wrapper });
      expect(screen.queryByText("Rapporter gruppen")).toBeNull();
      fireEvent.press(screen.getByLabelText("Mer"));
      fireEvent.press(screen.getByText("Del"));
      act(() => {
        jest.advanceTimersByTime(400);
      });
      expect(share).toHaveBeenCalledWith({
        message: `${name} på ThirdPlace: thirdplace.app/group/g1`,
      });
    } finally {
      share.mockRestore();
      jest.useRealTimers();
    }
  });

  it("reports, and asks a guest to sign in first", () => {
    jest.useFakeTimers();
    const g = renderHook(() => useGuestMode());
    try {
      render(<GroupScreen />, { wrapper });
      fireEvent.press(screen.getByLabelText("Mer"));
      fireEvent.press(screen.getByText("Rapporter gruppen"));
      act(() => {
        jest.advanceTimersByTime(400);
      });
      expect(screen.getByText("Hva er galt?")).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
    jest.useFakeTimers();
    act(() => g.result.current.setGuest(true));
    try {
      render(<GroupScreen />, { wrapper });
      const more = screen.getAllByLabelText("Mer");
      fireEvent.press(more[more.length - 1]!);
      const rows = screen.getAllByText("Rapporter gruppen");
      fireEvent.press(rows[rows.length - 1]!);
      act(() => {
        jest.advanceTimersByTime(400);
      });
      expect(screen.getByText(/for å rapportere/)).toBeTruthy();
    } finally {
      act(() => g.result.current.setGuest(false));
      jest.useRealTimers();
    }
  });
});
