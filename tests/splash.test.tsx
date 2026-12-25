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
import { inflateSync } from "zlib";

import Splash from "../app/index";
import appJson from "../app.json";
import {
  resetGuestModeForTests,
  setGuestMode,
} from "@/components/map/hooks/useGuestMode";
import * as Toast from "@/components/Toast";
import {
  DRAFT_KEY,
  emptyDraft,
  setDraftStorage,
  useOnbDraft,
} from "@/features/onboarding/draft";
import { resetSignupProgress } from "@/lib/signupProgress";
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

  it("native splash image is opaque on the splash's own pink (0651)", () => {
    // Expo's prebuild premultiplies the alpha of the splash drawables it
    // resizes from this image: a half-transparent white came out grey on the
    // device. Drawn opaque on the splash colour, nothing is left to darken.
    const [, config] = splashPlugin();
    const { width, rgba } = decodeRgbaPng(
      readFileSync(join(__dirname, "..", config.image)),
    );
    for (let i = 3; i < rgba.length; i += 4) {
      if (rgba[i] !== 255)
        throw new Error(`pixel ${(i - 3) / 4} is not opaque`);
    }
    const hex = (i: number) =>
      "#" +
      [0, 1, 2]
        .map((k) => rgba[i + k]!.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();
    expect(hex(0)).toBe(config.backgroundColor);
    expect(hex((width - 1) * 4)).toBe(config.backgroundColor);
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

  // Emulator check 2026-12-25: Back closed the app, Android reopened it in the
  // same process, and Welcome showed over a session still signed in.
  it("reopened in a run that is still signed in, it goes to the map", async () => {
    jest.useFakeTimers();
    mockReplace.mockClear();
    mockNavKey = "root";
    jest
      .spyOn(welcomePhoto, "preloadWelcomePhoto")
      .mockReturnValue(Promise.resolve());
    setGuestMode(false);
    try {
      render(<Splash />);
      await act(async () => {
        jest.advanceTimersByTime(50);
      });
      await act(async () => {
        jest.advanceTimersByTime(50);
      });
      expect(mockReplace).toHaveBeenCalledWith("/map");
      expect(mockReplace).not.toHaveBeenCalledWith("/welcome");
      expect(isSplashHandoff()).toBe(false);
      // Signed out since: Welcome again.
      mockReplace.mockClear();
      setGuestMode(true);
      render(<Splash />);
      await act(async () => {
        jest.advanceTimersByTime(50);
      });
      await act(async () => {
        jest.advanceTimersByTime(50);
      });
      expect(mockReplace).toHaveBeenCalledWith("/welcome");
    } finally {
      endSplashHandoff();
      resetGuestModeForTests();
      jest.useRealTimers();
    }
  });

  // 0672 (A1): a draft left halfway reopens where it was left, with a toast;
  // the account page when the questions were done.
  it.each([
    ["onb", "/onboarding"],
    ["reg", "/register"],
  ] as ["onb" | "reg", string][])(
    "reopens a %s draft at %s and says so",
    async (route, to) => {
      jest.useFakeTimers();
      mockReplace.mockClear();
      mockNavKey = "root";
      const mem = new Map<string, string>();
      setDraftStorage({
        getItemAsync: async (k) => mem.get(k) ?? null,
        setItemAsync: async (k, v) => void mem.set(k, v),
        deleteItemAsync: async (k) => void mem.delete(k),
      });
      mem.set(
        DRAFT_KEY,
        JSON.stringify({ v: 1, d: { ...emptyDraft(), step: 5, route } }),
      );
      const toast = jest.spyOn(Toast, "showToast").mockImplementation(() => {});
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
      expect(mockReplace).toHaveBeenCalledWith(to);
      expect(mockReplace).not.toHaveBeenCalledWith("/welcome");
      expect(useOnbDraft.getState().step).toBe(5);
      expect(toast).toHaveBeenCalledWith({
        title: "Du fortsetter der du slapp.",
      });
      setDraftStorage(null);
      useOnbDraft.getState().reset();
      resetSignupProgress();
      toast.mockRestore();
      jest.useRealTimers();
    },
  );
});

// An 8-bit RGBA PNG's pixels, rows unfiltered (filters 0–4).
function decodeRgbaPng(png: Buffer) {
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  if (png[24] !== 8 || png[25] !== 6) throw new Error("not 8-bit RGBA");
  const idat: Buffer[] = [];
  for (let at = 8; at < png.length; ) {
    const len = png.readUInt32BE(at);
    if (png.toString("ascii", at + 4, at + 8) === "IDAT") {
      idat.push(png.subarray(at + 8, at + 8 + len));
    }
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const rgba = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!;
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x]!;
      const a = x >= 4 ? rgba[y * stride + x - 4]! : 0;
      const b = y > 0 ? rgba[(y - 1) * stride + x]! : 0;
      const c = x >= 4 && y > 0 ? rgba[(y - 1) * stride + x - 4]! : 0;
      const p = a + b - c;
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      const pred = [0, a, b, (a + b) >> 1, paeth][filter];
      if (pred === undefined) throw new Error(`PNG filter ${filter}`);
      rgba[y * stride + x] = (v + pred) & 0xff;
    }
  }
  return { width, height, rgba };
}
