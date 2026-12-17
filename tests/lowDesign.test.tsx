// HIG review Low, design system (L6, 0857): icons beside text grow with it
// (DS-08), «Større tekst» says it adds to the phone's size (DS-09), no caption
// under 11 px (DS-10), «Vibrasjon» turns the app's haptics off (DS-13), and
// every wait names what is loading (DS-19).
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { Ionicons } from "@expo/vector-icons";
import { fireEvent, render, screen } from "@testing-library/react-native";
import fs from "fs";
import path from "path";
import { Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Icon, ICON_TEXT_CAP } from "@/components/ui/Icon";
import { Loader } from "@/components/ui/Loader";
import { AccessibilitySettingsScreen } from "@/features/settings/SettingsPages";
import { getA11yPrefs, resetA11yPrefs, setA11yPrefs } from "@/lib/a11yPrefs";
import { haptics } from "@/lib/haptics";
import { iconSize } from "@/theme";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: () => true },
}));

const mockCalls: string[] = [];
jest.mock("expo-haptics", () => ({
  AndroidHaptics: {
    Segment_Tick: "segment-tick",
    Clock_Tick: "clock-tick",
    Toggle_On: "toggle-on",
    Virtual_Key: "virtual-key",
    Long_Press: "long-press",
    Confirm: "confirm",
  },
  ImpactFeedbackStyle: { Light: "light", Medium: "medium" },
  NotificationFeedbackType: { Success: "success" },
  performAndroidHapticsAsync: (t: string) => {
    mockCalls.push(`android:${t}`);
    return Promise.resolve();
  },
  selectionAsync: () => {
    mockCalls.push("ios:selection");
    return Promise.resolve();
  },
  impactAsync: (s: string) => {
    mockCalls.push(`ios:impact-${s}`);
    return Promise.resolve();
  },
  notificationAsync: (t: string) => {
    mockCalls.push(`ios:notify-${t}`);
    return Promise.resolve();
  },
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

const ROOT = path.join(__dirname, "..");
const read = (f: string) => fs.readFileSync(path.join(ROOT, f), "utf8");
const glyphSize = () =>
  screen.UNSAFE_getAllByType(Ionicons).map((i) => i.props.size as number);

afterEach(() => {
  resetA11yPrefs();
  jest.restoreAllMocks();
  mockCalls.length = 0;
});

describe("DS-08 icons beside text", () => {
  // Jest's React Native reports the phone's font size as 2.
  it("grow with the text, up to 1.5 times", () => {
    render(<Icon name="star" size="md" followText />);
    expect(glyphSize()).toEqual([Math.round(iconSize.md * ICON_TEXT_CAP)]);
  });

  it("other icons keep their size", () => {
    render(<Icon name="star" size="md" />);
    expect(glyphSize()).toEqual([iconSize.md]);
  });

  it("rows, chips, buttons, fields and settings rows use it", () => {
    for (const f of [
      "src/components/ui/Button.tsx",
      "src/components/ui/Chip.tsx",
      "src/components/ui/ListRow.tsx",
      "src/components/ui/Accordion.tsx",
      "src/components/ui/Input.tsx",
      "src/features/settings/settingsUi.tsx",
    ]) {
      expect([f, /followText/.test(read(f))]).toEqual([f, true]);
    }
  });
});

describe("Tilgjengelighet", () => {
  it("DS-09: Større tekst says the phone's size applies too", () => {
    render(<AccessibilitySettingsScreen />, { wrapper });
    expect(
      screen.getByText(
        "Ett hakk større, i tillegg til telefonens tekststørrelse",
      ),
    ).toBeTruthy();
  });

  it("DS-13: Vibrasjon starts on and turns off", () => {
    render(<AccessibilitySettingsScreen />, { wrapper });
    const sw = screen.getByRole("switch", { name: "Vibrasjon" });
    expect(sw.props.accessibilityState).toMatchObject({ checked: true });
    fireEvent(sw, "valueChange", false);
    expect(getA11yPrefs().vibration).toBe(false);
  });
});

describe("DS-13 haptics follow Vibrasjon", () => {
  it("every moment is silent with Vibrasjon off", () => {
    jest.replaceProperty(Platform, "OS", "android");
    jest.spyOn(Platform, "Version", "get").mockReturnValue(35);
    setA11yPrefs({ vibration: false });
    haptics.selection();
    haptics.toggleOn();
    haptics.tap();
    haptics.longPress();
    haptics.success();
    expect(mockCalls).toEqual([]);
    setA11yPrefs({ vibration: true });
    haptics.tap();
    expect(mockCalls).toEqual(["android:virtual-key"]);
  });
});

describe("DS-10 caption size", () => {
  it("no hand-set font size under 11 px", () => {
    const small: string[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(path.join(ROOT, dir), {
        withFileTypes: true,
      })) {
        const rel = `${dir}/${e.name}`;
        if (e.isDirectory()) walk(rel);
        else if (/\.tsx?$/.test(e.name)) {
          read(rel)
            .split("\n")
            .forEach((line, i) => {
              const m = /fontSize:\s*(\d+(?:\.\d+)?)\b/.exec(line);
              if (m && Number(m[1]) < 11) small.push(`${rel}:${i + 1}`);
            });
        }
      }
    };
    walk("src");
    walk("app");
    expect(small).toEqual([]);
  });
});

describe("DS-19 waits say what is loading", () => {
  it("Loader reads its label", () => {
    render(<Loader label="Laster steder …" />);
    expect(screen.getByLabelText("Laster steder …")).toBeTruthy();
  });

  it("no bare «Laster» default left", () => {
    expect(read("src/components/ui/Loader.tsx")).not.toMatch(/label = "Laster/);
    expect(read("src/components/ui/Skeleton.tsx")).not.toMatch(
      /label = "Laster/,
    );
    expect(read("src/components/swipe/PhotoCarousel.tsx")).toMatch(
      /accessibilityLabel="Laster bildet"/,
    );
  });
});
