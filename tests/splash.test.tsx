// 0466: the splash carries text, so its pink is emberStrong (#E31C5F), never
// ember (#FF385C, text-less fills only), and the native splash matches it.
// 0648: the native splash draws the same 72 dp mark as the JS splash, and the
// hand-over to Welcome is marked so only that one fades. 0650: the mark is the
// arch logo, white on the pink, with the wordmark under it.
import { describe, expect, it, jest } from "@jest/globals";
import { act, render, screen } from "@testing-library/react-native";
import { readFileSync } from "fs";
import { join } from "path";
import { StyleSheet } from "react-native";

import Splash from "../app/index";
import appJson from "../app.json";
import { endSplashHandoff, isSplashHandoff } from "@/lib/splashHandoff";
import * as welcomePhoto from "@/lib/welcomePhoto";

const mockReplace = jest.fn();
let mockNavKey: string | undefined;
jest.mock("expo-router", () => ({
  router: { replace: (...a: unknown[]) => mockReplace(...a) },
  useRootNavigationState: () => (mockNavKey ? { key: mockNavKey } : undefined),
  useFocusEffect: () => {},
}));

const splashPlugin = () =>
  appJson.expo.plugins.find(
    (p) => Array.isArray(p) && p[0] === "expo-splash-screen",
  ) as [string, { backgroundColor: string; imageWidth: number; image: string }];

describe("Splash", () => {
  it("puts its text on emberStrong, with the native splash the same", () => {
    mockNavKey = undefined;
    render(<Splash />);
    expect(screen.getByLabelText("ThirdPlace")).toBeTruthy();
    const title = screen.getByText("Finn folk og steder i byen din");
    let node = title.parent;
    let bg: unknown;
    while (node && !bg) {
      bg = StyleSheet.flatten(node.props.style)?.backgroundColor;
      node = node.parent;
    }
    expect(bg).toBe("#E31C5F");
    expect(splashPlugin()[1].backgroundColor).toBe("#E31C5F");
  });

  it("native splash draws the JS splash's 72 dp mark (0648, 0650)", () => {
    const [, config] = splashPlugin();
    expect(config.imageWidth).toBe(72);
    const png = readFileSync(join(__dirname, "..", config.image));
    // A square image: imageWidth sets its side in dp.
    const w = png.readUInt32BE(16);
    expect(png.readUInt32BE(20)).toBe(w);
  });

  it("waits for Welcome's photo, at most WELCOME_PHOTO_WAIT_MS, and marks the hand-over (0648)", async () => {
    jest.useFakeTimers();
    endSplashHandoff();
    mockReplace.mockClear();
    mockNavKey = "root";
    let finish = () => {};
    const slow = new Promise<void>((r) => (finish = r));
    jest.spyOn(welcomePhoto, "preloadWelcomePhoto").mockReturnValue(slow);
    render(<Splash />);
    await act(async () => {
      jest.advanceTimersByTime(welcomePhoto.WELCOME_PHOTO_WAIT_MS - 50);
    });
    expect(mockReplace).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(100);
    });
    await act(async () => {
      jest.advanceTimersByTime(50);
    });
    expect(mockReplace).toHaveBeenCalledWith("/welcome");
    finish();
    expect(isSplashHandoff()).toBe(true);
    endSplashHandoff();
    expect(isSplashHandoff()).toBe(false);
    jest.useRealTimers();
  });

  it("hands over as soon as the photo is decoded", async () => {
    jest.useFakeTimers();
    mockReplace.mockClear();
    mockNavKey = "root";
    jest
      .spyOn(welcomePhoto, "preloadWelcomePhoto")
      .mockReturnValue(Promise.resolve());
    render(<Splash />);
    await act(async () => {
      jest.advanceTimersByTime(50);
    });
    await act(async () => {
      jest.advanceTimersByTime(50);
    });
    expect(mockReplace).toHaveBeenCalledWith("/welcome");
    endSplashHandoff();
    jest.useRealTimers();
  });
});
