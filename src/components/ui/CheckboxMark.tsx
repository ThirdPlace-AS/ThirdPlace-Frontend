// CheckboxMark and RadioMark (docs/design/DESIGN_SYSTEM.md §4) — the box or
// ring that shows a row's choice. Indicators only: put them inside an
// accessible row that owns accessibilityRole "checkbox" / "radio",
// accessibilityState { checked } and the press (the row's label is what a
// screen reader hears). Tables: base/checkbox.
import { View } from "react-native";

import { checkboxClass, radioGlyph } from "./base/checkbox";
import { Icon } from "./Icon";

/** Square box: `edge` grey outline when off, ink with a white check when on
 *  (Filtre's checkbox lists). */
export function CheckboxMark({ checked }: { checked: boolean }) {
  return (
    <View className={checkboxClass({ checked })}>
      {checked ? <Icon name="checkmark" size="sm" tone="onInk" /> : null}
    </View>
  );
}

/** Radio ring: the `edge` grey when off, as the checkbox's idle box, and
 *  ink and filled when on (single-choice lists; fix-all 2026-12-25). */
export function RadioMark({ checked }: { checked: boolean }) {
  return (
    <Icon
      name={radioGlyph[checked ? "on" : "off"]}
      size="lg"
      tone={checked ? "ink" : "edge"}
    />
  );
}
