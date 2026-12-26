// React Native ships no Norwegian role names for TalkBack; the config plugin
// adds them (TalkBack walk 2026-12-24). This keeps the plugin's list in step
// with the strings React Native actually has, so an upgrade that adds a role
// fails here instead of reaching a Norwegian phone in English.
import { describe, expect, it } from "@jest/globals";
import fs from "fs";
import path from "path";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require("../plugins/withNorwegianA11yStrings") as {
  STRINGS: Record<string, string>;
  stringsXml: () => string;
};

const RN_STRINGS = path.join(
  __dirname,
  "..",
  "node_modules/react-native/ReactAndroid/src/main/res/views/uimanager/values/strings.xml",
);

function rnNames(): string[] {
  const xml = fs.readFileSync(RN_STRINGS, "utf8");
  return [...xml.matchAll(/<string\s+name="([^"]+)"/g)].map((m) => m[1] ?? "");
}

describe("Norwegian TalkBack role names", () => {
  it("covers every role and state string React Native has", () => {
    const names = rnNames();
    expect(names.length).toBeGreaterThan(10);
    expect(Object.keys(plugin.STRINGS).sort()).toEqual([...names].sort());
  });

  it("writes plain XML with no characters that need escaping", () => {
    for (const text of Object.values(plugin.STRINGS)) {
      expect(text).not.toMatch(/[<>&'"]/);
      expect(text.length).toBeGreaterThan(0);
    }
    const xml = plugin.stringsXml();
    expect(xml).toContain('<string name="link_description">Lenke</string>');
    expect(xml).toContain('<string name="rn_tab_description">Fane</string>');
  });

  it("is registered in the app config", () => {
    const config = fs.readFileSync(
      path.join(__dirname, "..", "app.config.ts"),
      "utf8",
    );
    expect(config).toContain('"./plugins/withNorwegianA11yStrings"');
  });
});
