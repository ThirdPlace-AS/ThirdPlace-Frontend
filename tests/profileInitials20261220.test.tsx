// Phone walk 2026-12-20: with the age shown, Profil's photo without a picture
// read «T3» for «Test Walk, 31»: the initials took the last word of the name
// with the age. The photo now takes the person's own name.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ProfileScreen from "@/features/profile/ProfileScreen";
import { resetMyProfile, updateMyProfile } from "@/lib/myProfile";

jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    navigate: jest.fn(),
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

// The photo is decorative (the name is read beside it).
const HIDDEN = { includeHiddenElements: true };

afterEach(() => {
  act(() => resetMyProfile());
});

describe("Profil's photo without a picture", () => {
  it("shows the name's initials, not the age's", () => {
    act(() =>
      updateMyProfile({
        name: "Test Walk",
        age: 31,
        showAge: true,
        avatar: undefined,
      }),
    );
    const profil = render(<ProfileScreen />, { wrapper });
    expect(profil.getByText("Test Walk, 31")).toBeTruthy();
    expect(profil.getAllByText("TW", HIDDEN).length).toBeGreaterThan(0);
    expect(profil.queryByText("T3", HIDDEN)).toBeNull();
  });
});
