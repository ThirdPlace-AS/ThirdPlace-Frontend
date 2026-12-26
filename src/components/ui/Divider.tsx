// Divider — a 1 dp separator in the `line` colour, the weight of every section
// line in the app (0982: the pages drew it by hand as `h-px bg-line`). `inset`
// indents it to align with row content (e.g. past a leading avatar/icon).
import { View } from "react-native";

import { separatorClass } from "./base/separator";

export function Divider({ inset = 0 }: { inset?: number }) {
  return (
    <View
      accessible={false}
      importantForAccessibility="no"
      className={separatorClass}
      style={{ height: 1, marginLeft: inset }}
    />
  );
}
