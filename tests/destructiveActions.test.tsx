// HIG review Medium M4 (0849): actions that block, remove or leave are red
// and listed last; the offline card dims the map behind it; Koblede kontoer
// names its own way to switch.
import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import {
  ItemActionsSheet,
  destructiveLast,
  type ItemAction,
} from "@/components/actions/ActionSheets";
import { MapStateCard } from "@/components/map/MapStateCard";
import { LinkedAccountsScreen } from "@/features/settings/SettingsPages";

jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    navigate: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => ({}),
}));

const wrap = (ui: React.ReactElement) =>
  render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      {ui}
    </SafeAreaProvider>,
  );

const actions = (onBlock = jest.fn()): ItemAction[] => [
  {
    label: "Blokker Ola",
    icon: "ban-outline",
    destructive: true,
    onPress: onBlock,
  },
  { label: "Del", icon: "share-outline", onPress: jest.fn() },
  {
    label: "Fjern følger",
    icon: "person-remove-outline",
    destructive: true,
    onPress: jest.fn(),
  },
  { label: "Skjul", icon: "eye-off-outline", onPress: jest.fn() },
];

describe("destructive actions (PAGES-04)", () => {
  it("go last, each group in its own order", () => {
    expect(destructiveLast(actions()).map((a) => a.label)).toEqual([
      "Del",
      "Skjul",
      "Blokker Ola",
      "Fjern følger",
    ]);
  });

  it("the sheet lists them last and still runs them", () => {
    const onBlock = jest.fn();
    wrap(
      <ItemActionsSheet
        title="Ola"
        actions={actions(onBlock)}
        onClose={jest.fn()}
      />,
    );
    // Tree order is the order on screen.
    expect(
      screen
        .getAllByText(/^(Del|Skjul|Blokker Ola|Fjern følger)$/)
        .map((t) => t.props.children),
    ).toEqual(["Del", "Skjul", "Blokker Ola", "Fjern følger"]);
    fireEvent.press(screen.getByText("Blokker Ola"));
    expect(onBlock).toHaveBeenCalledTimes(1);
  });
});

describe("offline card (PHONE-24)", () => {
  it("dims the map behind it without taking its taps", () => {
    const { rerender } = render(
      <MapStateCard dim>
        <Text>Frakoblet</Text>
      </MapStateCard>,
    );
    expect(
      screen.UNSAFE_queryAllByProps({ pointerEvents: "none" }).length,
    ).toBeGreaterThan(0);
    rerender(
      <MapStateCard>
        <Text>Ingen treff</Text>
      </MapStateCard>,
    );
    expect(
      screen.UNSAFE_queryAllByProps({ pointerEvents: "none" }),
    ).toHaveLength(0);
  });
});

describe("Koblede kontoer (NAV-08)", () => {
  it("names its own way to switch next to the long hold", () => {
    wrap(<LinkedAccountsScreen />);
    expect(
      screen.getByText(
        "Har du en bedrift eller er Skaper, kan du koble kontoene her. Du bytter med «Bytt til», eller ved å holde inne Profil-fanen.",
      ),
    ).toBeTruthy();
  });
});
