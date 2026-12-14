// 0649: Welcome's photo is decoded once as the app starts, drawn by Welcome,
// and let go once Welcome closes or when the app opened on another screen.
import { describe, expect, it, jest } from "@jest/globals";

const REF = { decoded: true };
const mockLoadAsync = jest.fn(async () => REF);
jest.mock("expo-image", () => ({
  Image: { loadAsync: (...a: unknown[]) => mockLoadAsync(...(a as [])) },
}));

type Mod = typeof import("@/lib/welcomePhoto");
function fresh(): Mod {
  let mod: Mod | undefined;
  jest.isolateModules(() => {
    mod = jest.requireActual<Mod>("@/lib/welcomePhoto");
  });
  return mod!;
}

describe("welcomePhoto", () => {
  it("decodes once and hands Welcome the decoded image", async () => {
    mockLoadAsync.mockClear();
    const m = fresh();
    await Promise.all([m.preloadWelcomePhoto(), m.preloadWelcomePhoto()]);
    expect(mockLoadAsync).toHaveBeenCalledTimes(1);
    expect(m.welcomePhoto()).toBe(REF);
  });

  it("lets the image go when Welcome closes", async () => {
    const m = fresh();
    await m.preloadWelcomePhoto();
    expect(m.welcomePhoto()).toBe(REF);
    m.forgetWelcomePhoto();
    expect(m.welcomePhoto()).toBe(m.WELCOME_PHOTO_SOURCE);
  });

  it("drops the decode when the app opened on another screen first", async () => {
    const m = fresh();
    const done = m.preloadWelcomePhoto();
    m.welcomePhotoRoute("/place/p1");
    await done;
    expect(m.welcomePhoto()).toBe(m.WELCOME_PHOTO_SOURCE);
  });

  it("keeps it through the splash and Welcome, and after Welcome showed", async () => {
    const m = fresh();
    await m.preloadWelcomePhoto();
    m.welcomePhotoRoute("/");
    m.welcomePhotoRoute("/welcome");
    expect(m.welcomePhoto()).toBe(REF);
    // Welcome's own pushes (Logg inn, onboarding) keep it under the stack.
    m.welcomePhotoRoute("/login");
    expect(m.welcomePhoto()).toBe(REF);
  });

  it("never holds the app when the decode fails", async () => {
    mockLoadAsync.mockImplementationOnce(async () => {
      throw new Error("decode");
    });
    const m = fresh();
    await expect(m.preloadWelcomePhoto()).resolves.toBeUndefined();
    expect(m.welcomePhoto()).toBe(m.WELCOME_PHOTO_SOURCE);
  });
});
