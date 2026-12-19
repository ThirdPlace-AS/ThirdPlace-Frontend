// HIG review S9 (0842): what an iPhone build needs from the config and the
// sign-in buttons.
import { describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";

import appJson from "../app.json";
import { SocialAuthButtons } from "@/components/auth/SocialAuthButtons";
import { storeUrl } from "@/lib/storeLink";

// app.json's own type has no store fields where none are set.
const config = appJson.expo as Parameters<typeof storeUrl>[1];
const PLAY = "https://play.google.com/store/apps/details?id=com.thirdplace.app";

describe("storeUrl", () => {
  it("gives Google Play on Android", () => {
    expect(storeUrl("android", config)).toBe(PLAY);
  });

  it("gives no link on an iPhone until the App Store id is known", () => {
    expect(storeUrl("ios", config)).toBeNull();
    expect(
      storeUrl("ios", { ios: { appStoreUrl: "https://apps.apple.com/x" } }),
    ).toBe("https://apps.apple.com/x");
  });
});

describe("app.json", () => {
  it("says in Norwegian why it wants the location, only while in use", () => {
    const plugin = appJson.expo.plugins.find(
      (p) => Array.isArray(p) && p[0] === "expo-location",
    ) as [string, Record<string, unknown>] | undefined;
    expect(plugin).toBeDefined();
    const opts = plugin![1];
    expect(opts.locationWhenInUsePermission).toMatch(/^ThirdPlace bruker/);
    expect(opts.locationAlwaysPermission).toBe(false);
    expect(opts.locationAlwaysAndWhenInUsePermission).toBe(false);
  });
});

describe("SocialAuthButtons", () => {
  it("puts Apple first with its whole phrase, also in the grid", () => {
    render(
      <SocialAuthButtons verb="Fortsett med" onContinue={jest.fn()} grid />,
    );
    const names = screen
      .getAllByRole("button")
      .map((b) => b.props.accessibilityLabel);
    expect(names).toEqual([
      "Fortsett med Apple",
      "Fortsett med Google",
      "Fortsett med Facebook",
      "Fortsett med TikTok",
    ]);
    expect(screen.getByText("Fortsett med Apple")).toBeTruthy();
    expect(screen.getByText("Facebook")).toBeTruthy();
  });
});
