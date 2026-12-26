// Switch — themed on/off toggle. Ink when on (founder decision 2026-11-06:
// ember is kept for brand moments); the thumb changes colour with the state so
// it stays visible on both tracks. In light mode the off track is the control
// edge grey with a white thumb (HIG review DS-02, 0839: the pale border grey
// was 1.4:1 on the page). In dark mode the thumb is light in both states, as
// in Android's own dark switches: Android's thumb overhangs the track, and a
// surface-coloured or near-black thumb had no edge against the card (0990,
// 0995). Off: the edge grey thumb (4:1 on a card) on the line-grey track;
// on: the white thumb on the muted grey track. The thumb carries the shape,
// so the dim off track (0467's 1.5:1) no longer hides the control.
// Light off (design audit 2026-12-25, walk 4 item 34): the white thumb had
// no edge on a white card, so off read as disabled; it is the muted grey now
// (5.4:1 on white) over the edge-grey track (3.4:1), a grey switch against
// on's white thumb on ink. A native switch draws no outline.
// `label` is required: the switch is announced as "<label>, på/av".
import { Switch as RNSwitch } from "react-native";

import { useScheme, useThemeColors } from "@/theme";

export function Switch({
  value,
  onValueChange,
  label,
  disabled,
}: {
  value: boolean;
  onValueChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  const c = useThemeColors();
  const dark = useScheme() === "dark";
  const offTrack = dark ? c.line : c.edge;
  const offThumb = dark ? c.edge : c.muted;
  const onTrack = dark ? c.muted : c.ink;
  const onThumb = dark ? c.ink : c.onInk;
  return (
    <RNSwitch
      value={value}
      onValueChange={(next) => {
        onValueChange(next);
      }}
      disabled={disabled}
      trackColor={{ true: onTrack, false: offTrack }}
      thumbColor={value ? onThumb : offThumb}
      ios_backgroundColor={offTrack}
      accessibilityLabel={label}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled: !!disabled }}
    />
  );
}
