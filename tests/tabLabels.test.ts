import { describe, expect, it } from "@jest/globals";
import { readFileSync } from "fs";
import { join } from "path";

// The tab bar shows icons only (0870). On Android the navigator names a tab
// for TalkBack only from its visible label, so without its own
// tabBarAccessibilityLabel a tab is read as an unnamed button (0938).
describe("tab bar names", () => {
  const src = readFileSync(
    join(__dirname, "../app/(tabs)/_layout.tsx"),
    "utf8",
  );
  const screens = src.split("<Tabs.Screen").slice(1);

  it("has the five tabs", () => {
    expect(screens).toHaveLength(5);
  });

  it("names every tab for screen readers", () => {
    for (const screen of screens) {
      const name = /name="([^"]+)"/.exec(screen)?.[1];
      expect({
        name,
        labelled: screen.includes("tabBarAccessibilityLabel"),
      }).toEqual({
        name,
        labelled: true,
      });
    }
  });
});
