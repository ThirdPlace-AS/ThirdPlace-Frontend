// Walk 4 (user 2026-12-25): Område's «Nær meg» picks the step's area nearest
// the phone, through the same lazy expo-location ask; a no, no fix or a fix
// outside Oslo and Akershus chooses nothing and says why.
import { beforeEach, describe, expect, it, jest } from "@jest/globals";

import { nearestAreaToPhone } from "@/features/onboarding/steps/area";

type Fix = { coords: { longitude: number; latitude: number } } | null;

const mockAsk = jest.fn(async () => ({ status: "granted" }));
const mockLast = jest.fn(async (): Promise<Fix> => null);
const mockCurrent = jest.fn(async (): Promise<Fix> => null);
jest.mock("expo-location", () => ({
  requestForegroundPermissionsAsync: () => mockAsk(),
  getLastKnownPositionAsync: () => mockLast(),
  getCurrentPositionAsync: () => mockCurrent(),
  Accuracy: { Balanced: 3 },
}));
jest.mock("@/lib/reminders", () => ({
  askNotificationPermission: async () => "granted",
}));

const fix = (longitude: number, latitude: number): Fix => ({
  coords: { longitude, latitude },
});

beforeEach(() => {
  mockAsk.mockClear();
  mockLast.mockClear();
  mockCurrent.mockClear();
  mockAsk.mockImplementation(async () => ({ status: "granted" }));
  mockLast.mockImplementation(async () => null);
  mockCurrent.mockImplementation(async () => null);
});

describe("«Nær meg» on Område", () => {
  it("picks the nearest area to a fix in Oslo", async () => {
    // Grünerløkka, near Olaf Ryes plass.
    mockCurrent.mockImplementation(async () => fix(10.7585, 59.9227));
    const r = await nearestAreaToPhone();
    expect("area" in r && r.area.name).toBe("Grünerløkka");
  });

  it("uses a recent cached fix at once", async () => {
    mockLast.mockImplementation(async () => fix(10.7585, 59.9227));
    const r = await nearestAreaToPhone();
    expect("area" in r).toBe(true);
    expect(mockCurrent).not.toHaveBeenCalled();
  });

  it("chooses nothing on a no", async () => {
    mockAsk.mockImplementation(async () => ({ status: "denied" }));
    expect(await nearestAreaToPhone()).toEqual({ none: "denied" });
    expect(mockCurrent).not.toHaveBeenCalled();
  });

  it("chooses nothing without a fix", async () => {
    expect(await nearestAreaToPhone()).toEqual({ none: "no-fix" });
  });

  it("chooses nothing for a fix outside Oslo and Akershus", async () => {
    mockCurrent.mockImplementation(async () => fix(5.3221, 60.3913)); // Bergen
    expect(await nearestAreaToPhone()).toEqual({ none: "outside" });
  });
});
