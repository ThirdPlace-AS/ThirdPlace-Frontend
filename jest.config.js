/** @type {import('jest').Config} */
module.exports = {
  preset: "jest-expo",
  roots: ["<rootDir>/src", "<rootDir>/tests"],
  // Shared mocks for native-only runtimes (animation, fonts).
  setupFiles: ["<rootDir>/tests/setup/nativeMocks.js"],
  // Lets late sheet-exit toasts fire before a file is torn down.
  setupFilesAfterEnv: ["<rootDir>/tests/setup/afterTests.js"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
    // d3 ships ESM .mjs to Jest; its UMD builds run as CommonJS.
    "^d3-geo$": "<rootDir>/node_modules/d3-geo/dist/d3-geo.js",
    "^d3-array$": "<rootDir>/node_modules/d3-array/dist/d3-array.js",
  },
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|nativewind|react-native-css-interop|@tanstack/.*|react-native-reanimated|react-native-gesture-handler|standard-navigation|sonner-native|supercluster|kdbush))",
  ],
};
