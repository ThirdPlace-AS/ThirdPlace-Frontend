import { beforeEach, describe, expect, it, jest } from "@jest/globals";

// Onboarding review 2026-11-29 (0639): «Gi tillatelser» asked the phone
// nothing, and «Legg til profilbilde» attached a stock portrait. Now each
// switch that is on asks the OS, and the photo comes from the phone's picker.

const mockLocationAsk = jest.fn(async () => ({ status: "granted" }));
jest.mock("expo-location", () => ({
  requestForegroundPermissionsAsync: () => mockLocationAsk(),
}));
const mockNotificationAsk = jest.fn(async () => "granted" as const);
jest.mock("@/lib/reminders", () => ({
  askNotificationPermission: () => mockNotificationAsk(),
}));
const mockLaunch = jest.fn(
  async (): Promise<{ canceled: boolean; assets?: { uri: string }[] }> => ({
    canceled: false,
    assets: [{ uri: "file:///picked.jpg" }],
  }),
);
jest.mock("expo-image-picker", () => ({
  launchImageLibraryAsync: () => mockLaunch(),
}));

import { askOnboardingPermissions } from "@/lib/permissions";
import { photoSource } from "@/lib/myProfile";

const g = globalThis as { expo?: { modules?: Record<string, unknown> } };

beforeEach(() => {
  mockLocationAsk.mockClear();
  mockNotificationAsk.mockClear();
  mockLaunch.mockClear();
});

describe("«Nesten i mål» asks the phone (0639)", () => {
  it("asks for each permission whose switch is on", async () => {
    await askOnboardingPermissions({ location: true, notifications: true });
    expect(mockLocationAsk).toHaveBeenCalledTimes(1);
    expect(mockNotificationAsk).toHaveBeenCalledTimes(1);
  });

  it("asks nothing for a switch that is off", async () => {
    await askOnboardingPermissions({ location: false, notifications: true });
    expect(mockLocationAsk).not.toHaveBeenCalled();
    expect(mockNotificationAsk).toHaveBeenCalledTimes(1);
  });
});

describe("profile photo from the phone (0639)", () => {
  it("says unavailable when the dev client has no picker module", async () => {
    const saved = g.expo?.modules?.ExponentImagePicker;
    if (g.expo?.modules) delete g.expo.modules.ExponentImagePicker;
    let pick!: () => Promise<unknown>;
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      pick = require("@/lib/photoPicker").pickProfilePhoto;
    });
    expect(await pick()).toEqual({ status: "unavailable" });
    if (g.expo?.modules && saved !== undefined)
      g.expo.modules.ExponentImagePicker = saved;
    expect(mockLaunch).not.toHaveBeenCalled();
  });

  it("returns the picked file, or cancelled", async () => {
    g.expo ??= {};
    g.expo.modules ??= {};
    g.expo.modules.ExponentImagePicker ??= {};
    let pick!: () => Promise<unknown>;
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      pick = require("@/lib/photoPicker").pickProfilePhoto;
    });
    expect(await pick()).toEqual({
      status: "picked",
      uri: "file:///picked.jpg",
    });
    mockLaunch.mockImplementationOnce(async () => ({ canceled: true }));
    expect(await pick()).toEqual({ status: "cancelled" });
  });

  it("a picked photo is a file source; none is initials", () => {
    expect(photoSource({ uri: "file:///a.jpg" })).toEqual({
      uri: "file:///a.jpg",
    });
    expect(photoSource(null)).toBeUndefined();
  });
});
