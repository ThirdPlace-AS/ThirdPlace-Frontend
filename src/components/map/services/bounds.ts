// Pure camera helper (Phase 12 H3), shared by MapboxMap and its test.

/** [north-east, south-west] corners around the given coordinates. */
export function boundsOf(
  coords: readonly [number, number][],
): [[number, number], [number, number]] | null {
  if (coords.length < 2) return null;
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;
  for (const [lng, lat] of coords) {
    minLng = Math.min(minLng, lng);
    maxLng = Math.max(maxLng, lng);
    minLat = Math.min(minLat, lat);
    maxLat = Math.max(maxLat, lat);
  }
  return [
    [maxLng, maxLat],
    [minLng, minLat],
  ];
}

// ── County scale (Phase 19 S4b) ─────────────────────────────────────────────

/** Mapbox measures zoom on 512-point tiles: at zoom z the world is 512·2^z
 *  points wide. Web Mercator x/y in 0..1. */
const TILE = 512;
const mercX = (lng: number) => (lng + 180) / 360;
const mercY = (lat: number) => {
  const s = Math.sin((lat * Math.PI) / 180);
  return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
};

export type CameraPadding = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

/** The first view of a session (founder 2026-11-08: nearby first): centred
 *  on the person, zoomed so the `count` nearest pins fit inside the view
 *  minus the padding, clamped to [minZoom, maxZoom]. Pure; the map applies
 *  it once with the same padding. */
export function firstViewCamera(
  origin: [number, number],
  coords: readonly [number, number][],
  view: { width: number; height: number },
  padding: CameraPadding,
  { count = 30, minZoom = 11.5, maxZoom = 14 } = {},
): { center: [number, number]; zoom: number } {
  const ox = mercX(origin[0]);
  const oy = mercY(origin[1]);
  const nearest = coords
    .map((c) => ({ c, d: (mercX(c[0]) - ox) ** 2 + (mercY(c[1]) - oy) ** 2 }))
    .sort((a, b) => a.d - b.d)
    .slice(0, count);
  let dx = 0;
  let dy = 0;
  for (const { c } of nearest) {
    dx = Math.max(dx, Math.abs(mercX(c[0]) - ox));
    dy = Math.max(dy, Math.abs(mercY(c[1]) - oy));
  }
  const w = Math.max(1, view.width - padding.left - padding.right);
  const h = Math.max(1, view.height - padding.top - padding.bottom);
  // Centred on the person, the farthest of those pins sets the half-width.
  const zx = dx > 0 ? Math.log2(w / (2 * dx * TILE)) : maxZoom;
  const zy = dy > 0 ? Math.log2(h / (2 * dy * TILE)) : maxZoom;
  const zoom = Math.min(maxZoom, Math.max(minZoom, Math.min(zx, zy)));
  return { center: origin, zoom };
}

// ── New results (user 2026-12-23: "works like a modern" map) ───────────────

/** A search, a filter or a mode that leaves fewer than this many of its
 *  results in view brings them into view, as Google Maps does with a new
 *  search. With enough of them in view the camera stays: a mode switch over
 *  the same places does not move the map. */
export const RESULTS_IN_VIEW = 3;

/** How many coordinates lie inside the visible bounds (rnmapbox's
 *  `getVisibleBounds`: [[east, north], [west, south]]) once the parts the
 *  controls cover are taken off, as fractions of the view's height and
 *  width. Linear in latitude, which is close enough at city scale. */
export function countInView(
  coords: readonly [number, number][],
  [[east, north], [west, south]]: [[number, number], [number, number]],
  inset: { top: number; bottom: number; left: number; right: number },
): number {
  const latSpan = north - south;
  const lngSpan = east - west;
  const n = north - latSpan * inset.top;
  const s = south + latSpan * inset.bottom;
  const e = east - lngSpan * inset.right;
  const w = west + lngSpan * inset.left;
  let count = 0;
  for (const [lng, lat] of coords)
    if (lat <= n && lat >= s && lng <= e && lng >= w) count++;
  return count;
}

export function needsResultsFrame(inView: number, total: number): boolean {
  return inView < Math.min(RESULTS_IN_VIEW, total);
}

/** Where new results are framed: around the person (or the area picked in
 *  Hvor), as the list orders them, just wide enough for the RESULTS_IN_VIEW
 *  nearest, the least move that answers needsResultsFrame. Wider, one far
 *  result pulled the camera out to the county, where the near ones hid each
 *  other (emulator, Kaffe: four in Oslo, one in Bærum). Farther out than the
 *  first view allows, never closer than street level. */
export function resultsCamera(
  origin: [number, number],
  coords: readonly [number, number][],
  view: { width: number; height: number },
  padding: CameraPadding,
): { center: [number, number]; zoom: number } {
  return firstViewCamera(origin, coords, view, padding, {
    count: RESULTS_IN_VIEW,
    minZoom: 8,
    maxZoom: 14,
  });
}

/** A pick from the list or a link (not a pin tap): below street level the
 *  map zooms in far enough that its pin and the pins around it show
 *  (services/pinReveal.ts). undefined = keep the zoom. */
export const SELECT_MIN_ZOOM = 15;
export function selectionZoom(
  current: number | null | undefined,
): number | undefined {
  return current == null || current < SELECT_MIN_ZOOM ? 15.5 : undefined;
}
