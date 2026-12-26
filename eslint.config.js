// ESLint flat config (ESLint 9 / eslint-config-expo 57).
// eslint-config-expo/flat provides the Expo + React Native base;
// eslint-config-prettier disables stylistic rules that conflict with Prettier.
const expoConfig = require("eslint-config-expo/flat");
const prettier = require("eslint-config-prettier");

module.exports = [
  ...expoConfig,
  prettier,
  {
    // docs/ holds no app code, only research prototypes (untracked JS gave
    // 237 errors on a local `npm run lint`; whole-app review 2026-12-19).
    ignores: [
      "node_modules/",
      ".expo/",
      "dist/",
      "web-build/",
      "coverage/",
      "docs/",
    ],
  },
];
