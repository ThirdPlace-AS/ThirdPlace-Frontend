/* global jest */
// Reanimated 4 / worklets have no native runtime under Jest — use their JS
// mocks. `useReducedMotion` is missing from the stock reanimated mock.
jest.mock("react-native-worklets", () =>
  require("react-native-worklets/lib/module/mock"),
);
// Gesture Handler 3's hooks listen to shared values (addListener), which the
// stock mock's values lack; under Jest nothing changes them from the UI side.
jest.mock("react-native-reanimated", () => {
  const mock = require("react-native-reanimated/mock");
  const noop = () => {};
  const withListeners = (sv) =>
    new Proxy(sv, {
      get: (t, p, r) =>
        p === "addListener" || p === "removeListener"
          ? noop
          : Reflect.get(t, p, r),
    });
  return {
    ...mock,
    useReducedMotion: () => false,
    useSharedValue: (init) => withListeners(mock.useSharedValue(init)),
  };
});

// Icon fonts: report as loaded so @expo/vector-icons doesn't set state after
// render (act() warnings) — there are no real fonts under Jest.
jest.mock("expo-font", () => ({
  ...jest.requireActual("expo-font"),
  isLoaded: () => true,
  loadAsync: () => Promise.resolve(),
  useFonts: () => [true, null],
}));

// Gesture handler: GestureDetector/RootView render as plain views under Jest.
require("react-native-gesture-handler/jestSetup");

// Device settings (Phase 15) use AsyncStorage: the package's in-memory mock.
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

// Pages that ask before they are left (src/lib/useConfirmLeave.ts) use
// react-navigation's usePreventRemove, which needs a navigator. Screens render
// without one under Jest: the hook only records its arguments (a test can run
// the callback) and returns one shared `disablePrevention` stub, and
// navigation is one shared stub.
jest.mock("expo-router/react-navigation", () => {
  const navigation = { dispatch: jest.fn() };
  const disablePrevention = jest.fn();
  return {
    usePreventRemove: jest.fn(() => disablePrevention),
    useNavigation: () => navigation,
  };
});

// Drag to reorder (P9): react-native-sortables needs Reanimated's worklet
// runtime, which the mock above leaves out. Under Jest a Grid renders its rows
// in order and Flex / Handle render their children; the screen-reader move
// actions (src/components/ui/Sortable.tsx) are what tests drive.
jest.mock("react-native-sortables", () => require("./sortablesMock"));

// Reanimated 4.7.1 initialises its CSS event handler on import, which its own
// Jest (JS) module refuses with "`setCSSEventHandler` is not available in
// JSReanimated": nothing to initialise under Jest, so skip it.
jest.mock("react-native-reanimated/src/initializers", () => ({
  initializeReanimatedModule: () => {},
}));
// Gesture Handler 3 throws in dev when a GestureDetector has no
// GestureHandlerRootView above it. The app has one at its root
// (app/_layout.tsx); tests render components on their own. Like the
// package's jestSetup, mock both its source and its built copy.
jest.mock(
  "react-native-gesture-handler/src/v3/detectors/useEnsureGestureHandlerRootView",
  () => ({ useEnsureGestureHandlerRootView: () => {} }),
);
jest.mock(
  "react-native-gesture-handler/lib/module/v3/detectors/useEnsureGestureHandlerRootView",
  () => ({ useEnsureGestureHandlerRootView: () => {} }),
);
// NetInfo's own Jest mock (the package documents it): its real module starts
// native reads that reject under Jest (src/lib/network.ts watches it).
jest.mock("@react-native-community/netinfo", () =>
  require("@react-native-community/netinfo/jest/netinfo-mock.js"),
);
