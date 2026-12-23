import { afterEach, describe, expect, it, jest } from "@jest/globals";

// «Kopier lenke» says copied only when the link is on the clipboard (HIG
// review PAGES-02 / CREATE-08, 0835).
const mockShare = jest.fn();
const mockToast = jest.fn();
const mockSet = jest.fn(async (_text: string) => true);
jest.mock("@/components/Toast", () => ({
  showToast: (...a: unknown[]) => mockToast(...a),
  showToastAfterSheet: (...a: unknown[]) => mockToast(...a),
}));
jest.mock("react-native/Libraries/Share/Share", () => ({
  __esModule: true,
  default: { share: (...a: unknown[]) => mockShare(...a) },
}));
jest.mock("expo-clipboard", () => ({
  setStringAsync: (...a: unknown[]) => mockSet(...(a as [string])),
}));

type Clip = typeof import("@/lib/clipboard");
// jest-expo's own globalThis.expo stays; only the clipboard entry changes.
const g = globalThis as { expo?: { modules?: Record<string, unknown> } };
function setClipboardModule(on: boolean) {
  const modules = g.expo?.modules;
  if (!modules) throw new Error("jest-expo set no globalThis.expo.modules");
  if (on) modules.ExpoClipboard = {};
  else delete modules.ExpoClipboard;
}

function load(): Clip {
  let m: Clip | undefined;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    m = require("@/lib/clipboard") as Clip;
  });
  return m!;
}

describe("copyLink", () => {
  afterEach(() => {
    jest.clearAllMocks();
    setClipboardModule(false);
  });

  it("copies and confirms when the clipboard module is there", async () => {
    setClipboardModule(true);
    await load().copyLink("thirdplace.app/e1");
    expect(mockSet).toHaveBeenCalledWith("thirdplace.app/e1");
    expect(mockToast).toHaveBeenCalledTimes(1);
    expect(mockShare).not.toHaveBeenCalled();
  });

  it("opens the share sheet, with no toast, when there is no clipboard", async () => {
    await load().copyLink("thirdplace.app/e1");
    expect(mockSet).not.toHaveBeenCalled();
    expect(mockToast).not.toHaveBeenCalled();
    expect(mockShare).toHaveBeenCalledWith({ message: "thirdplace.app/e1" });
  });

  it("says nothing was copied when the copy fails", async () => {
    setClipboardModule(true);
    mockSet.mockResolvedValueOnce(false);
    await load().copyLink("thirdplace.app/e1");
    expect(mockToast).not.toHaveBeenCalled();
    expect(mockShare).toHaveBeenCalledTimes(1);
  });
});
