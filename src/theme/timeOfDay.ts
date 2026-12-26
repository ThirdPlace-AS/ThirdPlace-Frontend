// Time of day by the clock, for the map's Auto style and the app's
// follow-the-evening dark theme. It lives in the theme, not in the map's
// styles: scheme.ts reading it from mapStyles.ts (which reads the palette)
// closed a require cycle, theme → scheme → mapStyles → theme (review
// 2026-12-19, arch #1).

export type MapStylePeriod = "dawn" | "day" | "dusk" | "night";

// Pure clock→period mapping. Bands (local hour, 0-23):
//   dawn 05-08, day 08-17, dusk 17-20, night 20-05.
export function periodForHour(hour: number): MapStylePeriod {
  if (hour >= 5 && hour < 8) return "dawn";
  if (hour >= 8 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "dusk";
  return "night";
}
