import type { ImageURISource } from "react-native";

// One photo source: a bundled require() asset or a `{ uri }`. React Native
// 0.88 types its Image source with a readonly array of sources, which
// expo-image's `source` prop (a mutable array) rejects; no photo here is ever
// an array, so the type leaves arrays out and fits both components.
export type PhotoSource = ImageURISource | number;
