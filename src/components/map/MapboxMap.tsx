import Mapbox, {
  Camera,
  CircleLayer,
  HillshadeLayer,
  Image as MapImage,
  Images,
  LineLayer,
  MapView,
  RasterDemSource,
  ShapeSource,
  StyleImport,
  SymbolLayer,
  UserLocation,
  VectorSource,
} from "@rnmapbox/maps";
import type { FeatureCollection, Point } from "geojson";
import {
  createRef,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type RefObject,
} from "react";
import { Dimensions, View } from "react-native";

import { MAP_CENTER } from "@/fixtures";
import {
  MAP_CARD_RING_NAME,
  mapCardImages,
  mapCardName,
} from "@/fixtures/mapCards";
import { PinGlyph } from "@/components/ui";
import { motion, palette } from "@/theme";

import { basemapPlaceholder, type MapStylePeriod } from "./mapStyles";
import {
  EXP_CARD_SIZE,
  EXP_SELECTED_TITLE_OFFSET,
  EXP_TITLE_OFFSET,
  markerPaint,
  PIN_DOT,
  PIN_EDGE_RADIUS,
  PIN_SELECTED_RING,
  PIN_SHADOW,
  PIN_GLYPH,
  PIN_SIZE,
  PIN_TITLE_OFFSET,
  SELECTED_SCALE,
  PIN_DETAIL_ZOOMS,
  PIN_ZOOMS,
  pinPaint,
} from "./pinStyle";
import {
  INDEX_CONTOUR,
  TERRAIN_DEM_URL,
  TERRAIN_VECTOR_URL,
  terrainPaint,
  type TerrainPaint,
} from "./terrainStyle";
import {
  AREA_ZOOM,
  countInView,
  firstViewCamera,
  type FrameGoal,
  needsResultsFrame,
  resultsCamera,
  selectionZoom,
} from "./services/bounds";
import {
  focusPadding as paddingFor,
  pinTapDuration,
  pinTapZoom,
  sameCoord,
  type FocusPadding,
} from "./services/pinCamera";
import { filterAfterPress, selectionFilter } from "./services/pinSelection";
import { followUpAllowed, type CameraTarget } from "./hooks/useMapCamera";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { getOrigin } from "@/lib/origin";
import { setNativeCoord, useUserLocation } from "@/lib/userLocation";
import { USER_PUCK } from "./userPuck";
import {
  EXIT_MS,
  POP_DELAY_MS,
  POP_MS,
  SETTLE_MS,
  firstPop,
  popCover,
  popHand,
  popHidden,
  popMove,
  popNewPins,
  popSettle,
  popTwin,
} from "./services/pinPop";
import { allPinGlyphs, markerIcon } from "./services/markerIcon";
import type { DiscoveryItem } from "./types/mapPresentation";
import {
  createLevelStore,
  LEAF_LEVEL,
  levelFade,
  pinPriorities,
  pinTier,
  revealFor,
  type LevelFade,
  type LevelStore,
  type Reveal,
} from "./services/pinReveal";

// Real Mapbox map. ONLY required from MapCanvas in a native dev/EAS build with a
// token — never in Expo Go / web. Markers come from MOCK DiscoveryItems. Each
// pin shows from the zoom level that gives it room (services/pinReveal.ts,
// 0952): more pins appear as the map zooms in and go as it zooms out, as on
// Google Maps and Mapbox's own map, with no count bubbles.
//
// Speed pass (0345): the map and its parts are memoised and get stable
// props, styles and handlers. rnmapbox serialises a ShapeSource's whole
// FeatureCollection (~420 pins) and rebuilds every layer's style on each
// render, so a render of the map screen used to redo all of it.
if (env_token()) {
  Mapbox.setAccessToken(env_token() as string);
}
function env_token(): string | undefined {
  // Indirected so the lint rule about top-level side effects stays happy.
  return process.env.EXPO_PUBLIC_MAPBOX_TOKEN;
}

// Map pins sit on the basemap, not on the app surface, so they keep the light
// palette in every app theme (paint in pinStyle.ts: white places, ink
// experiences, as in the PDF);
// the basemap itself follows the time of day.
const pin = palette.light as unknown as Record<
  "ink" | "surface" | "onInk" | "ember" | "success" | "warning",
  string
>;

// Every pin glyph image (Phase 19: one per interest, in its category's tone,
// plus the fallbacks), registered once: filtering never re-copies them.
const PIN_IMAGES = allPinGlyphs().map(({ glyph, tone }) => ({
  key: `${glyph}:${tone}`,
  glyph,
  color: tone === "light" ? pin.surface : pin.ink,
}));

// The first map of a session opens nearby (Phase 19, founder 2026-11-08):
// centred on the person (src/lib/origin.ts) with the nearest pins in view;
// it used to fit every marker, which at county scale showed all of Akershus.
// After that the camera stays where the user left it.
let fittedThisSession = false;
// Room for the search bar and mode chips above (the applied-filter chips only
// show once a filter is set, never on the first view) and the browse peek
// below.
const FIT_PADDING = { top: 190, right: 48, bottom: 140, left: 48 };
// New results also stay clear of the map buttons at the bottom right
// (Kartlag and Posisjon, about 72 dp wide with their margin and reaching about
// 200 dp up from the map's bottom edge). On the emulator, a framed Kaffe
// result sat beside Posisjon. The sides are equal because the frame is
// centred on the person.
const RESULTS_PADDING = { top: 190, right: 84, bottom: 200, left: 84 };

type PinPress = Parameters<
  NonNullable<ComponentProps<typeof ShapeSource>["onPress"]>
>[0];
type NativeLocation = Parameters<
  NonNullable<ComponentProps<typeof UserLocation>["onUpdate"]>
>[0];
type MapIdle = Parameters<
  NonNullable<ComponentProps<typeof MapView>["onMapIdle"]>
>[0];
type CameraChange = Parameters<
  NonNullable<ComponentProps<typeof MapView>["onCameraChanged"]>
>[0];

// Until the map screen has measured itself: the whole window, nothing on top.
function windowPadding(): FocusPadding {
  const { height } = Dimensions.get("window");
  return paddingFor({ windowH: height, mapH: height, top: 0 });
}
type PinPaint = ReturnType<typeof pinPaint>;
type Filter = NonNullable<ComponentProps<typeof CircleLayer>["filter"]>;
type CircleStyle = NonNullable<ComponentProps<typeof CircleLayer>["style"]>;
type SymbolStyle = NonNullable<ComponentProps<typeof SymbolLayer>["style"]>;
type LineStyle = NonNullable<ComponentProps<typeof LineLayer>["style"]>;
type HillshadeStyle = NonNullable<
  ComponentProps<typeof HillshadeLayer>["style"]
>;

const MAP_STYLE = { flex: 1 } as const;
// A pin size (pinStyle.ts PIN_SIZE) interpolated between PIN_ZOOMS.
const byZoom = (v: readonly [number, number]) =>
  [
    "interpolate",
    ["linear"],
    ["zoom"],
    PIN_ZOOMS[0],
    v[0],
    PIN_ZOOMS[1],
    v[1],
  ] as unknown as number;
// An opacity that fades in across PIN_DETAIL_ZOOMS up to `to` (glyphs and
// titles, as the pins reach full size).
const detailOpacity = (to: number) =>
  [
    "interpolate",
    ["linear"],
    ["zoom"],
    PIN_DETAIL_ZOOMS[0],
    0,
    PIN_DETAIL_ZOOMS[1],
    to,
  ] as unknown as number;
// Experiences with a photo card (src/fixtures/mapCards.ts) and the rest.
const HAS_CARD: Filter = ["has", "card"];
const NO_CARD: Filter = ["!", ["has", "card"]];
// Every experience card and the selected card's ring, registered once.
const CARD_IMAGES = mapCardImages();
// A card's size across PIN_ZOOMS (a layout value, so no transition).
const CARD_SIZE = byZoom(EXP_CARD_SIZE);
// The selected layers draw a card or a round pin's glyph: a card follows the
// zoom, lifted to SELECTED_SCALE (user 2026-12-25); a glyph stays at 1 (its
// pin has the ember ring).
const SELECTED_ICON_SIZE = [
  "interpolate",
  ["linear"],
  ["zoom"],
  PIN_ZOOMS[0],
  ["case", HAS_CARD, EXP_CARD_SIZE[0] * SELECTED_SCALE, 1],
  PIN_ZOOMS[1],
  ["case", HAS_CARD, EXP_CARD_SIZE[1] * SELECTED_SCALE, 1],
] as unknown as number;
// A card's name starts under the front card, a pin's under its ring. Every
// name has the same size and weight (user 2026-12-24).
const TITLE_OFFSET = [
  "case",
  HAS_CARD,
  ["literal", [0, EXP_TITLE_OFFSET]],
  ["literal", [0, PIN_TITLE_OFFSET]],
] as unknown as [number, number];
const TITLE_FONT = ["Open Sans Regular", "Arial Unicode MS Regular"];
// The selected pin's name is bold and sits under its larger card, as Google
// Maps marks the place you picked (user 2026-12-25).
const SELECTED_TITLE_OFFSET = [
  "case",
  HAS_CARD,
  ["literal", [0, EXP_SELECTED_TITLE_OFFSET]],
  ["literal", [0, PIN_TITLE_OFFSET]],
] as unknown as [number, number];
const SELECTED_TITLE_FONT = ["Open Sans Bold", "Arial Unicode MS Bold"];
// The cards: the front card's photo framed in white with two cards fanned
// behind (scripts/build-map-cards.js). Self-lit like the pins. They claim
// their room, so names stay off them; the nearer card draws on top.
const CARD_STYLE: SymbolStyle = {
  iconImage: ["get", "card"],
  iconSize: CARD_SIZE,
  iconAllowOverlap: true,
  iconIgnorePlacement: false,
  // Its box is the image itself: with Mapbox's 2 dp padding the card's box
  // met its name's and the name was dropped.
  iconPadding: 0,
  iconEmissiveStrength: 1,
  symbolSortKey: ["-", 0, ["get", "rank"]],
};
// Nothing hidden (a stable value).
const NONE: readonly string[] = [];
// Matches no pin (the twin layers while nothing moves).
const NO_PIN: Filter = ["has", "__none"];

// Two frames: long enough for the native map to draw one change before the
// next (0967).
const FRAME_MS = 32;

/** A level's fade, a step at a time (0967). The pins between `lo` and `hi`
 *  pass to the twin layers, fade there, and pass back (in) or go (out):
 *  - prep: the twins, drawing nothing, take the start opacity;
 *  - cover: the twins draw the pins too, alike, over the main layers;
 *  - move: the main layers let the leaving pins go, the twins fade;
 *  - hand (in only): the main layers take the new pins back;
 *  - done: the twins draw nothing again. */
type Fade = {
  lo: number;
  hi: number;
  dir: LevelFade["dir"];
  step: "prep" | "cover" | "move" | "hand" | "done";
};

const fadeMs = (dir: Fade["dir"]) =>
  dir === "in" ? motion.duration.pinReveal : motion.duration.pinHide;

function nextFadeStep(f: Fade): Fade["step"] | null {
  if (f.step === "prep") return "cover";
  if (f.step === "cover") return "move";
  if (f.step === "move") return f.dir === "in" ? "hand" : "done";
  if (f.step === "hand") return "done";
  return null;
}

// The level the main layers draw: the pins pass to and from the twins only
// while both draw them alike.
function fadeMainLevel(f: Fade): number {
  if (f.dir === "in")
    return f.step === "hand" || f.step === "done" ? f.hi : f.lo;
  return f.step === "prep" || f.step === "cover" ? f.hi : f.lo;
}

// The glyphs: in as the circles start to fade in, out as they start to fade
// out.
function fadeIconLevel(f: Fade): number {
  return f.step === "prep" || f.step === "cover"
    ? f.dir === "in"
      ? f.lo
      : f.hi
    : f.dir === "in"
      ? f.hi
      : f.lo;
}
// The pins shown at a level: those first shown at it or below.
const shownAt = (level: number): Filter => ["<=", ["get", "minLevel"], level];
const HAS_HEADING: Filter = ["has", "heading"];
const INDEX_ONLY: Filter = [">=", ["get", "index"], INDEX_CONTOUR];

export const MapboxMap = memo(function MapboxMap({
  markers,
  selectedMarkerId,
  onSelectMarker,
  cameraTarget,
  center = MAP_CENTER,
  onMapPress,
  focusCoord,
  focusZoomIn = false,
  styleURL,
  lightPreset = "day",
  terrain = false,
  ornamentBottom = 8,
  darkBasemap = false,
  focusPadding,
  onReady,
  initialFocus = null,
  searchActive = false,
  frameRequest = 0,
  frameGoal = "few",
  onCameraIdle,
  compassTop,
}: {
  markers: DiscoveryItem[];
  selectedMarkerId?: string | null;
  /** Returns true when the screen took the selection (a pin of the list):
   *  the ring the press drew natively stays; otherwise it is put back. */
  onSelectMarker?: (markerId: string) => boolean;
  /** Where to fly next (Posisjon, a picked area): hooks/useMapCamera.ts. */
  cameraTarget?: CameraTarget | null;
  /** Where the map opens (read once; then the camera is the user's). */
  center?: [number, number];
  onMapPress?: () => void;
  focusCoord?: [number, number] | null;
  /** The pick came from the list or a link (not a pin): zoom in far enough
   *  that its pin and the pins around it show. */
  focusZoomIn?: boolean;
  styleURL?: string;
  /** Light preset of the base map (Kartstil), applied via the basemap config. */
  lightPreset?: MapStylePeriod;
  /** Terreng: hill shading + contour lines over the style. */
  terrain?: boolean;
  /** Distance of the Mapbox logo and ⓘ from the map's bottom edge, so the
   *  browse sheet's peek never covers them (Mapbox attribution terms). */
  ornamentBottom?: number;
  darkBasemap?: boolean;
  /** Room around a centred pin: below the top controls, above the detail
   *  sheet's peek (services/pinCamera.ts, measured by the map screen). */
  focusPadding?: FocusPadding;
  /** Called when a style has loaded (the screen waits for the first). */
  onReady?: () => void;
  /** A linked item the map opens on (read once): the first view starts at
   *  it, zoomed in as a pick from a link would be, instead of the fitted
   *  view, so the tiles load once (0720). */
  initialFocus?: [number, number] | null;
  /** A search is typed: results with no room for a pin show as dots. */
  searchActive?: boolean;
  /** Bumped with a submitted search, applied filters or a new mode: when
   *  too few of the new results are in view, the camera frames them once
   *  (services/bounds.ts, needsResultsFrame). */
  frameRequest?: number;
  /** What that request asks for (services/bounds.ts FrameGoal). */
  frameGoal?: FrameGoal;
  /** The camera's centre each time it comes to rest: Posisjon is filled
   *  only while that is the person (controls review 2026-12-24, item 35). */
  onCameraIdle?: (center: [number, number]) => void;
  /** Where the compass sits from the map's top edge: below the search bar
   *  and mode chips (item 31). */
  compassTop?: number;
}) {
  const paint = useMemo(() => pinPaint(pin, darkBasemap), [darkBasemap]);
  const relief = useMemo(() => terrainPaint(darkBasemap), [darkBasemap]);
  const cameraRef = useRef<Camera>(null);
  const mapRef = useRef<MapView>(null);
  // The camera's zoom level (services/pinReveal.ts): written on every camera
  // change, the pins render only when the level changes.
  // Zoom of the first view: a linked item's pick zoom, else the fit's start.
  const [startZoom] = useState(() =>
    initialFocus ? (selectionZoom(null) ?? 13) : 13,
  );
  const [levels] = useState(() => createLevelStore(startZoom));
  // The four layers that draw the selected pin, for a filter set from the
  // press itself (setSelectedFilter).
  const [selectedLayers] = useState<SelectedLayers>(() => ({
    ring: createRef(),
    point: createRef(),
    icon: createRef(),
    cardRing: createRef(),
    title: createRef(),
    baseTitle: createRef(),
    titleFilter: { current: NO_PIN },
  }));
  // The latest callbacks and values, for handlers that stay the same between
  // renders.
  const onSelectRef = useRef(onSelectMarker);
  const onMapPressRef = useRef(onMapPress);
  const onIdleRef = useRef(onCameraIdle);
  const selectedRef = useRef(selectedMarkerId ?? null);
  const paddingRef = useRef(focusPadding ?? windowPadding());
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);
  useEffect(() => {
    onSelectRef.current = onSelectMarker;
    onMapPressRef.current = onMapPress;
    onIdleRef.current = onCameraIdle;
    selectedRef.current = selectedMarkerId ?? null;
    paddingRef.current = focusPadding ?? windowPadding();
    reducedRef.current = reduced;
  });
  // The camera's zoom when it last came to rest (onMapIdle): a pin tap reads
  // it without asking the native side (no await, no render).
  const zoomRef = useRef(startZoom);
  // The pin a tap has just flown to: the selection's focus effect then has
  // nothing left to do for it.
  const flownRef = useRef<[number, number] | null>(null);
  // The basemap config (POIs off) mounts once the current style has loaded,
  // and repeats the light preset: the ThirdPlace Studio styles and Mapbox
  // Standard Satellite take dawn/day/dusk/night presets, and a config without
  // lightPreset reset every style to day (the night basemap never showed).
  const [loadedStyle, setLoadedStyle] = useState<string | null>(null);
  const currentStyle = styleURL ?? Mapbox.StyleURL.Street;
  // Where the map opens (then the camera is the user's): north up, flat.
  // A map opened on a linked item starts at it and skips the fitted first
  // view (the camera then belongs to the user, as after the fit).
  const [firstView] = useState(() => {
    if (initialFocus) fittedThisSession = true;
    return {
      centerCoordinate: initialFocus ?? center,
      zoomLevel: startZoom,
      heading: 0,
      pitch: 0,
    };
  });

  // Fly only when asked (Posisjon, an area), once per request, to the point
  // the request names. A camera that followed a centre prop kept flying back
  // to the user on every GPS fix (Phase 16). A follow-up (Posisjon's fresh
  // fix) is dropped once the user has touched the map since the fly it
  // refines, so the camera never pulls them back either.
  const touchedAt = useRef(0);
  const flownAt = useRef(new Map<number, number>());
  const handleTouchStart = useCallback(() => {
    touchedAt.current = Date.now();
    levels.release();
  }, [levels]);
  useEffect(() => {
    if (!cameraTarget) return;
    const flown = flownAt.current;
    if (!followUpAllowed(cameraTarget.followUp, flown, touchedAt.current))
      return;
    flown.set(cameraTarget.seq, Date.now());
    if (flown.size > 8) flown.delete(flown.keys().next().value as number);
    const { zoom } = cameraTarget;
    if (zoom !== undefined) levels.aim(zoom);
    cameraRef.current?.setCamera({
      centerCoordinate: cameraTarget.coord,
      ...(zoom !== undefined ? { zoomLevel: zoom } : {}),
      ...(cameraTarget.padding ? { padding: cameraTarget.padding } : {}),
      animationMode:
        cameraTarget.followUp !== undefined || zoom === undefined
          ? "easeTo"
          : "flyTo",
      animationDuration: reducedRef.current ? 0 : motion.duration.recenter,
    });
  }, [cameraTarget, levels]);

  useEffect(() => {
    if (fittedThisSession || loadedStyle === null) return;
    if (markers.length === 0) return;
    fittedThisSession = true;
    const { width, height } = Dimensions.get("window");
    const cam = firstViewCamera(
      getOrigin().coord,
      markers.map((m) => m.coord),
      { width, height },
      FIT_PADDING,
    );
    zoomRef.current = cam.zoom;
    levels.aim(cam.zoom);
    cameraRef.current?.setCamera({
      centerCoordinate: cam.center,
      zoomLevel: cam.zoom,
      padding: {
        paddingTop: FIT_PADDING.top,
        paddingRight: FIT_PADDING.right,
        paddingBottom: FIT_PADDING.bottom,
        paddingLeft: FIT_PADDING.left,
      },
      animationDuration: motion.duration.recenter,
    });
  }, [loadedStyle, markers, levels]);

  // The zoom at rest, for the next pin tap.
  const handleMapIdle = useCallback(
    (s: MapIdle) => {
      const z = s?.properties?.zoom;
      if (typeof z === "number" && Number.isFinite(z)) {
        zoomRef.current = z;
        levels.settle(z);
      } else levels.release();
      const c = s?.properties?.center;
      if (
        Array.isArray(c) &&
        typeof c[0] === "number" &&
        typeof c[1] === "number"
      )
        onIdleRef.current?.([c[0], c[1]]);
    },
    [levels],
  );

  // Every camera frame: the level follows the zoom while it moves, so pins
  // come and go during a pinch, not after it.
  const handleCameraChanged = useCallback(
    (s: CameraChange) => {
      const z = s?.properties?.zoom;
      if (typeof z === "number") levels.update(z);
    },
    [levels],
  );

  // The map engine's own position updates (OS permission granted) go to the
  // location store; only the puck reads them (speed pass 0346).
  const handleNativeLocation = useCallback(
    (l: NativeLocation) =>
      setNativeCoord([l.coords.longitude, l.coords.latitude]),
    [],
  );

  // Selecting a marker pans the camera so the pin sits centred in the map
  // left in view: below the top controls, above the detail sheet's peek
  // (services/pinCamera.ts), Google-Maps style. A pick from the list or a link
  // also zooms in below street level, so the pins around it show too (Phase
  // 19 S4b). A pin tap moves the camera from the press itself (handlePinPress),
  // so this effect skips the pin it has just flown to.
  const focusKey = focusCoord ? `${focusCoord[0]},${focusCoord[1]}` : null;
  useEffect(() => {
    if (!focusCoord) return;
    if (flownRef.current) {
      // This pin's tap already moved the camera.
      if (sameCoord(flownRef.current, focusCoord)) {
        flownRef.current = null;
        return;
      }
      // A newer pin tap is on its way and has moved the camera; only a pick
      // from the list or a link goes ahead.
      if (!focusZoomIn) return;
      flownRef.current = null;
    }
    let cancelled = false;
    const go = (zoomLevel?: number) => {
      if (zoomLevel !== undefined) levels.aim(zoomLevel);
      cameraRef.current?.setCamera({
        centerCoordinate: focusCoord,
        ...(zoomLevel !== undefined ? { zoomLevel } : {}),
        padding: paddingRef.current,
        animationDuration: reducedRef.current ? 0 : motion.duration.recenter,
      });
    };
    if (!focusZoomIn) {
      go();
      return;
    }
    void (async () => {
      const z = await mapRef.current?.getZoom().catch(() => undefined);
      if (!cancelled) go(selectionZoom(z));
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- focusZoomIn is read with the pick
  }, [focusKey, focusCoord]);

  // Each pin: fill by its interest's category, ring by kind, and the
  // interest's glyph (markerIcon) in white or ink, whichever reads on the
  // fill. The tier (experiences, city spaces, organisations, businesses:
  // pinTier) and then the list order give `rank` (pinPriorities), which
  // decides which title wins a collision; the reveal places tier by tier
  // (services/pinReveal.ts): `minLevel` is the level it first shows at.
  const tiers = useMemo(() => markers.map(pinTier), [markers]);
  const ranks = useMemo(() => pinPriorities(tiers), [tiers]);
  const reveal = useMemo(
    () =>
      revealFor(
        markers.map((m, i) => ({
          id: m.markerId,
          lng: m.coord[0],
          lat: m.coord[1],
          priority: ranks[i] ?? i,
          tier: tiers[i],
          title: m.title,
          card: m.kind === "experience" && !!mapCardName(m.id),
        })),
      ),
    [markers, ranks, tiers],
  );
  const shape = useMemo(() => {
    const fc: FeatureCollection<Point> = {
      type: "FeatureCollection",
      features: markers.map((m, i) => {
        const glyph = markerIcon(m);
        const look = markerPaint(m, pin);
        const icon = `${glyph}:${look.glyphTone}`;
        const card = m.kind === "experience" ? mapCardName(m.id) : undefined;
        return {
          type: "Feature",
          id: m.markerId,
          properties: {
            markerId: m.markerId,
            category: m.category,
            kind: m.kind,
            title: m.title,
            icon,
            fill: look.fill,
            ring: look.ring,
            rank: ranks[i] ?? i,
            minLevel: reveal.minLevel.get(m.markerId),
            ...(card ? { card } : {}),
          },
          geometry: { type: "Point", coordinates: m.coord },
        };
      }),
    };
    return fc;
  }, [markers, ranks, reveal]);

  // New results (a search, filters, a mode) that draw too few pins in view:
  // frame them once, around the person, as Google Maps does with a new
  // search. Only results drawn at the current level count (a pin with no
  // room draws nothing while browsing; a search draws it as a dot). The
  // screen asks in the same commit as the new markers, so this effect sees
  // them; a mode over the same places leaves the camera where it is.
  const framedRef = useRef(frameRequest);
  useEffect(() => {
    if (frameRequest === framedRef.current) return;
    framedRef.current = frameRequest;
    const pins = markers.map((m) => ({
      coord: m.coord,
      minLevel: reveal.minLevel.get(m.markerId) ?? LEAF_LEVEL,
    }));
    const goal = frameGoal;
    // A new area with nothing to show: its centre, as before.
    if (pins.length === 0 && goal === "here") {
      levels.aim(AREA_ZOOM);
      cameraRef.current?.setCamera({
        centerCoordinate: getOrigin().coord,
        zoomLevel: AREA_ZOOM,
        animationMode: "flyTo",
        animationDuration: reducedRef.current ? 0 : motion.duration.recenter,
      });
      return;
    }
    if (pins.length === 0) return;
    const map = mapRef.current;
    if (!map) return;
    const touched = touchedAt.current;
    const dots = searchActive;
    map
      .getVisibleBounds()
      .then((b) => {
        // A newer request, or the user took the map meanwhile.
        if (framedRef.current !== frameRequest) return;
        if (touchedAt.current !== touched) return;
        const { width, height } = Dimensions.get("window");
        const level = levels.get();
        const drawn = pins
          .filter((p) => dots || p.minLevel <= level)
          .map((p) => p.coord);
        const inView = countInView(
          drawn,
          b as [[number, number], [number, number]],
          {
            top: RESULTS_PADDING.top / height,
            bottom: RESULTS_PADDING.bottom / height,
            left: RESULTS_PADDING.left / width,
            right: RESULTS_PADDING.right / width,
          },
        );
        if (!needsResultsFrame(inView, pins.length, goal)) return;
        const cam = resultsCamera(
          getOrigin().coord,
          pins,
          { width, height },
          RESULTS_PADDING,
          dots,
          goal,
        );
        // No frame draws more than the view already does: stay (a new
        // area always goes there).
        if (goal !== "here" && cam.drawn <= inView) return;
        levels.aim(cam.zoom);
        cameraRef.current?.setCamera({
          centerCoordinate: cam.center,
          zoomLevel: cam.zoom,
          padding: {
            paddingTop: RESULTS_PADDING.top,
            paddingRight: RESULTS_PADDING.right,
            paddingBottom: RESULTS_PADDING.bottom,
            paddingLeft: RESULTS_PADDING.left,
          },
          animationMode: "flyTo",
          animationDuration: reducedRef.current ? 0 : motion.duration.recenter,
        });
      })
      .catch(() => {});
  }, [frameRequest, frameGoal, markers, levels, reveal, searchActive]);

  // A pin tap. Stable, so the pins source never re-renders for it.
  const handlePinPress = useCallback(
    (e: PinPress) => {
      const f = e.features?.[0];
      if (!f) return;
      const props = f.properties ?? {};
      if (props.markerId) {
        const id = String(props.markerId);
        // The ring first (user 2026-11-11: "the red focus on the marker must
        // be instant on click"): set natively now, it shows before the
        // selection's render (which also mounts the sheet) has run.
        setSelectedFilter(selectedLayers, selectionFilter(id));
        const coords = (f.geometry as Point | undefined)?.coordinates;
        // The camera moves from the press itself, before the selection
        // renders the sheet (user 2026-11-10: centre the tapped marker,
        // smoothly). It zooms in to FOCUS_ZOOM once and then only pans (user
        // 2026-11-11, pinTapZoom). A tap on the pin already open moves nothing.
        if (coords && id !== selectedRef.current) {
          const target: [number, number] = [coords[0]!, coords[1]!];
          const from = zoomRef.current;
          const zoom = pinTapZoom(from);
          flownRef.current = target;
          levels.aim(zoom);
          cameraRef.current?.setCamera({
            centerCoordinate: target,
            zoomLevel: zoom,
            padding: paddingRef.current,
            animationMode: "easeTo",
            animationDuration: pinTapDuration(from, zoom, reducedRef.current),
          });
          // Where the camera is going: a second tap before it comes to rest
          // (onMapIdle) reads the destination, not the zoom it left.
          zoomRef.current = zoom;
        }
        const accepted = onSelectRef.current?.(id) === true;
        if (!accepted)
          setSelectedFilter(
            selectedLayers,
            filterAfterPress(false, id, selectedRef.current),
          );
      }
    },
    [selectedLayers, levels],
  );

  // Tap on empty map (a marker tap is consumed by the ShapeSource below and
  // does not fire this) — collapses the sheet + dismisses the keyboard.
  const handleMapPress = useCallback(() => onMapPressRef.current?.(), []);

  // The Studio styles carry the camera they were saved with (bearing
  // 13.6°, pitch 14°), which the map took over on every style load; the
  // reset below opens each style north up and flat. Rotate and tilt
  // gestures stay on (founder 2026-11-07).
  const handleStyleLoaded = useCallback(() => {
    setLoadedStyle(currentStyle);
    cameraRef.current?.setCamera({
      heading: 0,
      pitch: 0,
      animationDuration: 0,
    });
    onReady?.();
  }, [currentStyle, onReady]);

  const logoPosition = useMemo(
    () => ({ bottom: ornamentBottom, left: 8 }),
    [ornamentBottom],
  );
  const attributionPosition = useMemo(
    () => ({ bottom: ornamentBottom, left: 92 }),
    [ornamentBottom],
  );
  // Rotate and tilt stay on, so a turned map shows Mapbox's compass (it
  // fades out pointing north; a tap turns the map north again), top right
  // under the search bar and mode chips, clear of Kartlag and Posisjon at
  // the bottom (controls review 2026-12-24, item 31).
  const compassPosition = useMemo(
    () => ({ top: compassTop ?? 120, right: 16 }),
    [compassTop],
  );
  const basemapConfig = useMemo(
    () => ({ showPointOfInterestLabels: false, lightPreset }),
    [lightPreset],
  );

  return (
    // A plain wrapper hears every touch on the map (rnmapbox's MapView keeps
    // its own layout and touch props), for the follow-up rule above.
    <View style={MAP_STYLE} onTouchStart={handleTouchStart}>
      <MapView
        ref={mapRef}
        style={MAP_STYLE}
        // The pins are map layers a screen reader cannot reach; the list
        // holds the same places (HIG review MAP-10, 0841).
        accessibilityLabel="Kart"
        accessibilityHint="Stedene på kartet står også i listen under."
        styleURL={currentStyle}
        scaleBarEnabled={false}
        compassEnabled
        compassFadeWhenNorth
        compassPosition={compassPosition}
        // Android: a TextureView, drawn with the other views (user
        // 2026-11-29, 0607: Varsler "should slide in from the right"). The
        // GLSurfaceView drew on its own layer, so a page pushed from the map
        // was hidden behind it until the slide had ended.
        surfaceView={false}
        logoPosition={logoPosition}
        attributionPosition={attributionPosition}
        onPress={handleMapPress}
        onMapIdle={handleMapIdle}
        onCameraChanged={handleCameraChanged}
        onDidFinishLoadingStyle={handleStyleLoaded}
      >
        {/* Hide the basemap's own POI icons/labels (hospital crosses, theatre
          masks …): in the same colours as our pins they competed with them
          (review M20). The ThirdPlace Studio styles and Standard Satellite
          import Mapbox Standard as "basemap"; if a style does not, the
          config is ignored. Keyed by style + preset: Satellitt keeps one URL
          for every time of day. */}
        {loadedStyle === currentStyle ? (
          <StyleImport
            key={`${currentStyle}:${lightPreset}`}
            id="basemap"
            existing
            config={basemapConfig}
          />
        ) : null}
        {/* Terreng: hill shading and contour lines in the style's bottom slot
          (above land and water, under roads, labels and our pins). Re-added
          after every style load, since a new style drops custom layers. */}
        {loadedStyle === currentStyle && terrain ? (
          <TerrainSources styleKey={currentStyle} relief={relief} />
        ) : null}
        {/* The native puck follows each style's light preset (it looked
          different on every basemap), so it only reports the position here;
          the puck itself is our own emissive layers below (userPuck.ts). */}
        <UserLocation
          visible={false}
          minDisplacement={5}
          onUpdate={handleNativeLocation}
        />
        {/* The first view only (defaultSettings). As controlled props, a
          new centre array re-applied the camera: the GPS watch makes one
          per fix, so after Posisjon the map kept jumping back to the user
          (found in Phase 16). Moves go through cameraRef. */}
        <Camera ref={cameraRef} defaultSettings={firstView} />
        {/* The pin images and layers mount once the first style has loaded:
          mounted with the map, their ~90 image snapshots and layer styles
          rode the same commit as the native map view, so the basemap could
          only start loading after them (first map after onboarding froze
          for seconds, emulator 2026-12-11). Nothing can draw them before
          the style anyway. */}
        {loadedStyle !== null ? (
          <>
            <PinImages />
            <PinsSource
              levels={levels}
              reveal={reveal}
              searchActive={searchActive}
              shape={shape}
              paint={paint}
              selectedMarkerId={selectedMarkerId ?? null}
              selectedLayers={selectedLayers}
              onPress={handlePinPress}
              reduced={reduced}
              ready
            />
          </>
        ) : null}
        <UserPuck />
      </MapView>
      {/* Until the first style has loaded, the native surface shows a black
          frame and then Mapbox's white background (0462: a flash on the
          first map in dark mode). Cover it in the placeholder's colour
          (MapCanvas's) so the map appears in one step. The placeholder
          follows the basemap, not the app theme: a near-white cover before
          a dusk or night map read as a white flash at onboarding's hand-over
          (walk 2026-12-12 S12). */}
      {loadedStyle === null ? (
        <View
          pointerEvents="none"
          className="absolute inset-0"
          style={{ backgroundColor: basemapPlaceholder(darkBasemap) }}
        />
      ) : null}
    </View>
  );
});

// Terreng's relief: hill shading and contour lines with metre labels.
const TerrainSources = memo(function TerrainSources({
  styleKey,
  relief,
}: {
  styleKey: string;
  relief: TerrainPaint;
}) {
  const hillshade = useMemo<HillshadeStyle>(
    () => ({
      hillshadeExaggeration: 0.65,
      hillshadeShadowColor: relief.hillShadow,
      hillshadeHighlightColor: relief.hillHighlight,
      hillshadeAccentColor: relief.hillAccent,
    }),
    [relief],
  );
  const contour = useMemo<LineStyle>(
    () => ({
      lineColor: relief.contour,
      lineOpacity: ["case", [">=", ["get", "index"], INDEX_CONTOUR], 0.75, 0.4],
      lineWidth: ["case", [">=", ["get", "index"], INDEX_CONTOUR], 1.1, 0.6],
    }),
    [relief],
  );
  const contourLabel = useMemo<SymbolStyle>(
    () => ({
      symbolPlacement: "line",
      textField: ["concat", ["to-string", ["get", "ele"]], " m"],
      textSize: 10,
      textColor: relief.labelText,
      textHaloColor: relief.labelHalo,
      textHaloWidth: 1,
      textEmissiveStrength: 1,
      textMaxAngle: 30,
    }),
    [relief],
  );
  return (
    <>
      <RasterDemSource
        key={`dem:${styleKey}`}
        id="tp-dem"
        url={TERRAIN_DEM_URL}
        tileSize={512}
        maxZoomLevel={14}
      >
        <HillshadeLayer id="tp-hillshade" slot="bottom" style={hillshade} />
      </RasterDemSource>
      <VectorSource
        key={`contours:${styleKey}`}
        id="tp-contours"
        url={TERRAIN_VECTOR_URL}
      >
        <LineLayer
          id="tp-contour"
          sourceLayerID="contour"
          slot="bottom"
          minZoomLevel={11}
          style={contour}
        />
        <SymbolLayer
          id="tp-contour-label"
          sourceLayerID="contour"
          slot="bottom"
          minZoomLevel={13}
          filter={INDEX_ONLY}
          style={contourLabel}
        />
      </VectorSource>
    </>
  );
});

// Every pin image, registered once for the whole session (no props, so it
// never renders again).
const PinImages = memo(function PinImages() {
  // A pin image is a copy of a view; copy again once the glyphs have surely
  // drawn (the yarn glyph is an SVG), so no pin keeps a blank glyph.
  const imageRefs = useRef(new Map<string, { refresh: () => void } | null>());
  useEffect(() => {
    const t = setTimeout(() => {
      imageRefs.current.forEach((r) => r?.refresh());
    }, 400);
    return () => clearTimeout(t);
  }, []);
  return (
    <Images images={CARD_IMAGES}>
      <MapImage name="user-heading">
        <View
          style={{
            width: 44,
            height: 44,
            alignItems: "center",
          }}
        >
          <View
            style={{
              width: 0,
              height: 0,
              borderLeftWidth: 6,
              borderRightWidth: 6,
              borderBottomWidth: 9,
              borderLeftColor: "transparent",
              borderRightColor: "transparent",
              borderBottomColor: USER_PUCK.dot,
            }}
          />
        </View>
      </MapImage>
      {PIN_IMAGES.map((g) => (
        <MapImage
          key={g.key}
          name={g.key}
          ref={(r) => {
            imageRefs.current.set(g.key, r);
          }}
        >
          <View
            // As wide as the pin circle: the image is the pin's
            // collision box, which keeps titles off neighbouring pins.
            style={{
              width: PIN_GLYPH.box,
              height: PIN_GLYPH.box,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <PinGlyph name={g.glyph} size={PIN_GLYPH.size} color={g.color} />
          </View>
        </MapImage>
      ))}
    </Images>
  );
});

// Invisible enlarged hit target (48 dp) for the pins shown, so taps NEAR a
// pin still register (the visible pin is 26 dp). ShapeSource.onPress
// hit-tests this layer too.
const HIT_STYLE: CircleStyle = {
  circleColor: pin.ink,
  circleRadius: 24,
  circleOpacity: 0,
};

// A search dot's tap target (32 dp across).
const DOT_HIT_STYLE: CircleStyle = { ...HIT_STYLE, circleRadius: 16 };

type PinStyles = {
  title: SymbolStyle;
  selectedRing: CircleStyle;
  selectedPoint: CircleStyle;
  selectedIcon: SymbolStyle;
  selectedTitle: SymbolStyle;
};

// A pin's body (shadow, white edge, circle, glyph) at a size: the main
// layers draw it at 1, the twin layers at the pop's size (services/pinPop.ts).
type PinBody = {
  shadow: CircleStyle;
  edge: CircleStyle;
  points: CircleStyle;
  icon: SymbolStyle;
};
type Transition = { duration: number; delay: number };
const NO_TRANSITION: Transition = { duration: 0, delay: 0 };

function pinBodyStyles(
  paint: PinPaint,
  size: number,
  move: Transition,
): PinBody {
  return {
    // A soft dark edge under every pin, so light fills (yellow, sky blue)
    // stand off pale map areas (user 2026-11-11). Self-lit like the pins.
    shadow: {
      circleColor: paint.shadow,
      circleRadius: byZoom(PIN_EDGE_RADIUS.shadow),
      circleOpacity: PIN_SHADOW.opacity * size,
      circleOpacityTransition: move,
      circleBlur: PIN_SHADOW.blur,
      circleEmissiveStrength: 1,
    },
    // Experiences: a thin white edge outside their ink ring, which alone
    // vanished on the night basemap (user 2026-11-11).
    edge: {
      circleColor: paint.edge,
      circleRadius: byZoom(PIN_EDGE_RADIUS.edge),
      circleOpacity: size,
      circleOpacityTransition: move,
      circleStrokeWidth: byZoom(PIN_SIZE.edge),
      circleStrokeColor: paint.edge,
      circleStrokeOpacity: size,
      circleStrokeOpacityTransition: move,
      circleEmissiveStrength: 1,
    },
    // The pins, filled by pin group (what the pin is). A thick
    // white stroke keeps every pin legible on any basemap
    // (light/dark/satellite) — the fill is a fixed value and never derives
    // from the map. circleEmissiveStrength:1 makes the pin fully self-lit
    // so the Mapbox Standard light preset (day/dusk/night) can"t dim it
    // toward the dark basemap — without it, circle layers default to
    // emissive 0 and the night preset renders them near-black.
    points: {
      circleColor: paint.pointFill,
      // Small dots when zoomed far out (Phase 19: pins across Akershus),
      // full pins from zoom 11.
      circleRadius: byZoom(PIN_SIZE.radius),
      circleOpacity: size,
      circleOpacityTransition: move,
      circleStrokeWidth: byZoom(PIN_SIZE.ring),
      circleStrokeColor: paint.pointStroke,
      circleStrokeOpacity: size,
      circleStrokeOpacityTransition: move,
      circleEmissiveStrength: 1,
    },
    // The pin"s glyph, centred on its circle. Emissive like the circles
    // so dusk/night presets never dim it.
    icon: {
      iconImage: ["get", "icon"],
      iconAllowOverlap: true,
      // Pins claim their space, so titles never draw over another pin.
      iconIgnorePlacement: false,
      iconEmissiveStrength: 1,
      // A glyph"s size is a layout value (no transition): it fades, and
      // comes in with the zoom as the pin reaches full size.
      iconOpacity: detailOpacity(size),
      iconOpacityTransition: move,
    },
  };
}

// A search result's dot (PIN_DOT): self-lit like the pins.
function dotStyle(paint: PinPaint): CircleStyle {
  return {
    circleColor: paint.pointFill,
    circleRadius: PIN_DOT.radius,
    circleStrokeWidth: PIN_DOT.edge,
    circleStrokeColor: paint.edge,
    circleEmissiveStrength: 1,
  };
}

// Which pins each layer draws. The main layers draw the pins shown at
// `mainLevel` (below a fade's pins) less the popping ones; the twins draw only
// the moving pins; titles and taps follow the level drawn. A pin the selected
// pin's room covers (`suppressed`) draws nowhere until the selection ends.
type PinFilters = {
  hit: Filter;
  dots: Filter;
  titles: Filter;
  main: Filter;
  mainEdge: Filter;
  twin: Filter;
  twinEdge: Filter;
  icon: Filter;
  cards: Filter;
};
const IS_EXPERIENCE: Filter = ["==", ["get", "kind"], "experience"];

function pinFilters({
  level,
  mainLevel,
  iconLevel,
  iconHidden,
  twin,
  hidden,
  gone,
  suppressed,
  dots,
}: {
  level: number;
  mainLevel: number;
  /** A level's fade: the glyphs drawn (all the arriving ones, none of the
   *  leaving ones). Null while no fade runs. */
  iconLevel: number | null;
  /** The glyphs left out: a pop's leaving ones once their circles fade. The
   *  arriving ones are in from the start (Mapbox fades a glyph in itself). */
  iconHidden: readonly string[];
  twin: Filter;
  hidden: readonly string[];
  gone: readonly string[];
  suppressed: readonly string[];
  /** A search is typed: the pins with no room at the level are dots. */
  dots: boolean;
}): PinFilters {
  const notIn = (ids: readonly string[]): Filter => [
    "!",
    ["in", ["get", "markerId"], ["literal", [...ids]]],
  ];
  const except = (base: Filter, ids: readonly string[]): Filter =>
    ids.length === 0 ? base : ["all", base, notIn(ids)];
  const main = except(shownAt(mainLevel), [...hidden, ...suppressed]);
  const twins = except(twin, suppressed);
  // Leaving pins take no taps and lose their titles; arriving ones have both.
  const drawn = except(shownAt(level), [...gone, ...suppressed]);
  // Names come and go with the glyphs, as the circles start to fade.
  const named = except(shownAt(iconLevel ?? level), [
    ...gone,
    ...iconHidden,
    ...suppressed,
  ]);
  const dotted = except(
    [">", ["get", "minLevel"], level],
    [...gone, ...suppressed],
  );
  // Cards come and go like the glyphs (one layer, faded in by Mapbox);
  // the round pin layers leave them out.
  const glyphs = except(shownAt(iconLevel ?? mainLevel), [
    ...iconHidden,
    ...suppressed,
  ]);
  return {
    hit: drawn,
    dots: dots ? dotted : NO_PIN,
    titles: named,
    main: ["all", main, NO_CARD],
    mainEdge: ["all", main, IS_EXPERIENCE, NO_CARD],
    twin: ["all", twins, NO_CARD],
    twinEdge: ["all", twins, IS_EXPERIENCE, NO_CARD],
    // Fades and pops keep every glyph in the one icon layer: Mapbox fades a
    // symbol in when a filter adds it and keeps the ones it already shows,
    // while a glyph moved between layers counted as new and blinked when its
    // fade ended (0967). Glyphs come and go as their circles start to fade.
    icon: ["all", glyphs, NO_CARD],
    cards: ["all", glyphs, HAS_CARD],
  };
}

// The layers that draw the selected pin (the ring, then the pin, its glyph
// and its title again on top).
type SelectedLayers = {
  ring: RefObject<CircleLayer | null>;
  point: RefObject<CircleLayer | null>;
  icon: RefObject<SymbolLayer | null>;
  cardRing: RefObject<SymbolLayer | null>;
  title: RefObject<SymbolLayer | null>;
  /** Every pin's own name: it leaves the selected pin out, whose bold name
   *  draws in `title` (two names on one pin otherwise). */
  baseTitle: RefObject<SymbolLayer | null>;
  /** The names' filter as last rendered, less the selection. */
  titleFilter: { current: Filter };
};

// Sets the selected layers' filter on the native side, without a render
// (services/pinSelection.ts). Fabric keeps the value until React's own filter
// prop changes, so React's `selectedMarkerId` stays the source of truth.
function setSelectedFilter(layers: SelectedLayers, filter: Filter): void {
  for (const layer of [
    layers.ring,
    layers.point,
    layers.icon,
    layers.cardRing,
    layers.title,
  ])
    layer.current?.setNativeProps?.({ filter });
  layers.baseTitle.current?.setNativeProps?.({
    filter: withoutSelected(layers.titleFilter.current, filter),
  });
}

/** `base` less the pin `selected` draws. */
function withoutSelected(base: Filter, selected: Filter): Filter {
  return ["all", base, ["!", selected]];
}

// The pins: one source with its layers. Renders when the pins, their paint,
// the selection or the zoom level change.
const PinsSource = memo(function PinsSource({
  levels,
  reveal,
  searchActive,
  shape,
  paint,
  selectedMarkerId,
  selectedLayers,
  onPress,
  reduced,
  ready,
}: {
  levels: LevelStore;
  reveal: Reveal;
  searchActive: boolean;
  shape: FeatureCollection<Point>;
  paint: PinPaint;
  selectedMarkerId: string | null;
  selectedLayers: SelectedLayers;
  onPress: (e: PinPress) => void;
  reduced: boolean;
  /** The style has loaded, so the pins are drawn: the first pop waits for
   *  it (it ran unseen behind the loading map before). */
  ready: boolean;
}) {
  // The level the map draws, and the fade of its last change (pins growing
  // in as the zoom gives them room, shrinking out as it takes it).
  const level = useSyncExternalStore(levels.subscribe, levels.get);
  const [drawnLevel, setDrawnLevel] = useState(level);
  const [fade, setFade] = useState<Fade | null>(null);
  // The twin layers' opacity while nothing moves: where the last fade or pop
  // ended. Mapbox can apply two changes sent in one update a frame apart, so
  // no step changes two things that must land together (0967): the twins
  // never change their filter and their opacity at once, and pins pass
  // between the main and twin layers only while both draw them alike.
  const [restSize, setRestSize] = useState(1);
  const drawnRef = useRef(drawnLevel);
  useEffect(() => {
    drawnRef.current = drawnLevel;
  });
  // The pins of a shape on screen at the level drawn: a pop compares those.
  const shownIds = useCallback(
    (s: FeatureCollection<Point>, at: number) =>
      s.features
        .filter((f) => Number(f.properties?.minLevel ?? 0) <= at)
        .map((f) => String(f.id)),
    [],
  );

  // Pins pop in and out with new data (0584, 0588, services/pinPop.ts): a pin
  // that stays never moves; the twin layers below draw only the moving ones,
  // growing the new pins in after shrinking the leaving ones out.
  const [pop, setPop] = useState(() => firstPop(shape));
  const [popFor, setPopFor] = useState(shape);
  if (popFor !== shape) {
    setPopFor(shape);
    setPop((s) => popNewPins(s, shape, reduced, (x) => shownIds(x, level)));
    setFade(null);
  }
  // A new level: the pins it adds fade in, the ones it drops fade out
  // (Mapbox's symbol fade, timed: Mapbox lets a style follow the zoom only as
  // a whole layer, so a per-pin fade cannot follow the pinch). While a pop
  // runs, or with Reduser bevegelse, the level swaps at once.
  //
  // A change in the middle of a fade never snaps a pin (0967): one that
  // turns the fade back (zooming out again before the pins are in) runs it
  // backwards from where they are, since Mapbox starts a transition from the
  // value it draws, or drops it if nothing has moved yet; any other waits for
  // the fade to end, and the next fade then goes straight to the level the
  // camera is at.
  if (level !== drawnLevel) {
    if (!ready || reduced || pop.step !== "idle") {
      setDrawnLevel(level);
      setFade(null);
    } else if (!fade) {
      const next = levelFade(drawnLevel, level);
      setDrawnLevel(level);
      setFade(
        next && {
          lo: next.lo,
          hi: next.hi,
          dir: next.dir,
          // Already at the start opacity: nothing to prepare.
          step: restSize === (next.dir === "in" ? 0 : 1) ? "cover" : "prep",
        },
      );
    } else if (level === (fade.dir === "in" ? fade.lo : fade.hi)) {
      setDrawnLevel(level);
      if (fade.step === "prep" || fade.step === "cover") setFade(null);
      else if (fade.step !== "done")
        setFade({
          ...fade,
          dir: fade.dir === "in" ? "out" : "in",
          step: "move",
        });
    }
  }
  // Each step goes prep → cover → move (→ hand), a change at a time; its end
  // swaps (out) or settles (in). The first view's fade waits for the style
  // (`ready`): the pins sit at 0 until then and fade in in the render that
  // sees it (a timer there fired over a second late, the JS thread busy with
  // the map's start).
  useEffect(() => {
    if (pop.step === "idle") return;
    const settle = () =>
      setPop((s) => popSettle(s, (x) => shownIds(x, drawnRef.current)));
    let t: ReturnType<typeof setTimeout>;
    if (pop.phase === "prep") t = setTimeout(() => setPop(popCover), FRAME_MS);
    else if (pop.phase === "cover")
      t = setTimeout(() => setPop(popMove), POP_DELAY_MS);
    else if (pop.phase === "hand") t = setTimeout(settle, FRAME_MS);
    else if (pop.step === "out") t = setTimeout(settle, EXIT_MS + SETTLE_MS);
    else if (!ready) return;
    else t = setTimeout(() => setPop(popHand), POP_MS + SETTLE_MS);
    return () => clearTimeout(t);
  }, [pop.step, pop.phase, ready, shownIds]);
  // The same for a level's fade.
  useEffect(() => {
    if (!fade) return;
    const next = nextFadeStep(fade);
    const t = setTimeout(
      () => setFade((f) => (f === fade ? next && { ...fade, step: next } : f)),
      fade.step === "move" ? fadeMs(fade.dir) + SETTLE_MS : FRAME_MS,
    );
    return () => clearTimeout(t);
  }, [fade]);

  // What the twin layers draw, at what size: the pop's pins, else the
  // fade's, else nothing.
  const popping = useMemo(() => popTwin(pop, ready), [pop, ready]);
  const twin = useMemo(() => {
    if (pop.step !== "idle")
      return {
        filter: [
          "all",
          ["in", ["get", "markerId"], ["literal", [...popping.ids]]],
          shownAt(drawnLevel),
        ] as Filter,
        size: popping.size,
        duration: popping.duration,
      };
    if (fade) {
      const end = fade.dir === "in" ? 1 : 0;
      const moved = fade.step === "move" || fade.step === "hand";
      return {
        filter:
          fade.step === "prep" || fade.step === "done"
            ? NO_PIN
            : ([
                "all",
                [">", ["get", "minLevel"], fade.lo],
                shownAt(fade.hi),
              ] as Filter),
        size: moved || fade.step === "done" ? end : 1 - end,
        // Set a step before the opacity moves: a transition sent with its
        // value can reach the map after it, and the pins jumped (0967).
        duration: fade.step === "prep" ? 0 : fadeMs(fade.dir),
      };
    }
    return { filter: NO_PIN, size: restSize, duration: 0 };
  }, [pop.step, popping, fade, drawnLevel, restSize]);
  if ((pop.step !== "idle" || fade) && restSize !== twin.size)
    setRestSize(twin.size);
  // Google's "required and hides optional": the selected pin always shows,
  // and the shown pins its room covers step aside until it is closed.
  const suppressed = useMemo(
    () =>
      selectedMarkerId
        ? reveal.visibleAt(drawnLevel, selectedMarkerId).suppressed
        : NONE,
    [reveal, drawnLevel, selectedMarkerId],
  );
  const hidden = useMemo(() => popHidden(pop), [pop]);
  const filters = useMemo(
    () =>
      pinFilters({
        level: drawnLevel,
        mainLevel: fade ? fadeMainLevel(fade) : drawnLevel,
        // A glyph comes and goes as its circle starts to fade: Mapbox fades
        // a glyph in itself, and a glyph moved between layers blinked.
        iconLevel: fade ? fadeIconLevel(fade) : null,
        // Arriving glyphs come in as their circles start to fade in.
        iconHidden:
          pop.step === "in" && (pop.phase === "move" || pop.phase === "hand")
            ? pop.leave
            : hidden,
        twin: twin.filter,
        hidden,
        gone: pop.leave,
        suppressed,
        dots: searchActive,
      }),
    [
      drawnLevel,
      fade,
      twin.filter,
      hidden,
      pop.leave,
      pop.step,
      pop.phase,
      suppressed,
      searchActive,
    ],
  );
  const grow = useMemo(
    () => ({ duration: twin.duration, delay: 0 }),
    [twin.duration],
  );
  // Titles fade in on the first view (then Mapbox fades them itself).
  const appear = useMemo(
    () => ({ duration: ready && !reduced ? POP_MS : 0, delay: 0 }),
    [ready, reduced],
  );
  const shown = ready ? 1 : 0;
  const isSelected = useMemo<Filter>(
    () => selectionFilter(selectedMarkerId),
    [selectedMarkerId],
  );
  // The press sets the names' filter natively too; it starts from these.
  selectedLayers.titleFilter.current = filters.titles;
  const titleFilter = useMemo(
    () => withoutSelected(filters.titles, isSelected),
    [filters.titles, isSelected],
  );
  // The main pins at full size: built from the paint only, so a fade never
  // rebuilds them.
  const full = useMemo(() => pinBodyStyles(paint, 1, NO_TRANSITION), [paint]);
  const dot = useMemo(() => dotStyle(paint), [paint]);
  // The moving pins, at the twin's size.
  const moving = useMemo(
    () => pinBodyStyles(paint, twin.size, grow),
    [paint, twin.size, grow],
  );
  const styles = useMemo<PinStyles>(
    () => ({
      // Per-marker title under each pin: ink on a white halo by day, light on
      // a dark halo at dusk/night (founder: easier to read at night). Self-lit
      // so the light preset never dims it. The reveal keeps room for it;
      // Mapbox still drops a title that would hit the basemap's own labels.
      title: {
        // The nearer item (list order) wins a title collision.
        symbolSortKey: ["get", "rank"],
        textField: ["get", "title"],
        textSize: 13,
        textColor: paint.labelText,
        textHaloColor: paint.labelHalo,
        textHaloWidth: 1.5,
        textHaloBlur: 0,
        textEmissiveStrength: 1,
        textAnchor: "top",
        textFont: TITLE_FONT,
        // Below the selection ring (a card's: the front card), so a title
        // never sits on the selected pin.
        textOffset: TITLE_OFFSET,
        textAllowOverlap: false,
        textOptional: true,
        textOpacity: detailOpacity(shown),
        textOpacityTransition: appear,
      },
      // Selected-point highlight ring
      selectedRing: {
        circleColor: "transparent",
        circleRadius: PIN_SELECTED_RING.radius,
        circleStrokeWidth: PIN_SELECTED_RING.width,
        circleStrokeColor: pin.ember,
        // A card has its own ring (cardRing).
        circleStrokeOpacity: ["case", HAS_CARD, 0, 1] as unknown as number,
        circleEmissiveStrength: 1,
      },
      // The selected pin is drawn again at full size; its edges come from the
      // layers under the pins, framed by the ember ring outside them.
      selectedPoint: {
        circleColor: paint.pointFill,
        circleRadius: PIN_SIZE.radius[1],
        circleStrokeWidth: PIN_SIZE.ring[1],
        circleStrokeColor: paint.pointStroke,
        circleOpacity: ["case", HAS_CARD, 0, 1] as unknown as number,
        circleStrokeOpacity: ["case", HAS_CARD, 0, 1] as unknown as number,
        circleEmissiveStrength: 1,
      },
      selectedIcon: {
        iconImage: ["case", HAS_CARD, ["get", "card"], ["get", "icon"]],
        iconSize: SELECTED_ICON_SIZE,
        iconAllowOverlap: true,
        iconIgnorePlacement: true,
        iconEmissiveStrength: 1,
      },
      selectedTitle: {
        textField: ["get", "title"],
        textSize: 13,
        textColor: paint.labelText,
        textHaloColor: paint.labelHalo,
        textHaloWidth: 1.5,
        textHaloBlur: 0,
        textEmissiveStrength: 1,
        textAnchor: "top",
        textFont: SELECTED_TITLE_FONT,
        textOffset: SELECTED_TITLE_OFFSET,
        textAllowOverlap: true,
        textIgnorePlacement: true,
      },
    }),
    [paint, shown, appear],
  );

  return (
    <ShapeSource
      id="discovery"
      // Every pin; each layer's filter picks the ones its level shows
      // (minLevel, services/pinReveal.ts), so a zoom never re-sends the
      // shape. New data is drawn once its pop has let the leaving pins fade
      // and left the arriving ones out (pop.drawn): drawn at once, it showed
      // the new pins whole before they faded in (0967).
      shape={pop.drawn}
      onPress={onPress}
    >
      {/* Taps: a dot's target is smaller and sits under the pins', so a
          dot never takes a tap meant for a pin beside it. */}
      {/* While searching, the results with no room for a pin are dots under
          the pins (Google Maps' search map); a tap opens one like a pin. */}
      <CircleLayer
        id="points-dot-hit"
        filter={filters.dots}
        style={DOT_HIT_STYLE}
      />
      <CircleLayer id="points-dot" filter={filters.dots} style={dot} />
      <CircleLayer id="points-hit" filter={filters.hit} style={HIT_STYLE} />
      {/* Each pin layer has a twin (-pop) that draws only the pins growing in
          or shrinking out (a level's fade or new data); the main one leaves
          them out. */}
      <CircleLayer
        id="points-shadow"
        filter={filters.main}
        style={full.shadow}
      />
      <CircleLayer
        id="points-shadow-pop"
        filter={filters.twin}
        style={moving.shadow}
      />
      <CircleLayer
        id="points-edge"
        filter={filters.mainEdge}
        style={full.edge}
      />
      <CircleLayer
        id="points-edge-pop"
        filter={filters.twinEdge}
        style={moving.edge}
      />
      <CircleLayer id="points" filter={filters.main} style={full.points} />
      <CircleLayer
        id="points-pop"
        filter={filters.twin}
        style={moving.points}
      />
      <SymbolLayer
        ref={selectedLayers.baseTitle}
        id="point-title"
        filter={titleFilter}
        // Titles fade in as the pins reach full size.
        minZoomLevel={PIN_DETAIL_ZOOMS[0]}
        style={styles.title}
      />
      <SymbolLayer
        id="point-icon"
        filter={filters.icon}
        // Glyphs fade in as the pins reach full size.
        minZoomLevel={PIN_DETAIL_ZOOMS[0]}
        style={full.icon}
      />
      <SymbolLayer id="point-card" filter={filters.cards} style={CARD_STYLE} />
      <CircleLayer
        ref={selectedLayers.ring}
        id="selected"
        filter={isSelected}
        style={styles.selectedRing}
      />
      {/* The selected pin, its glyph and its title drawn again on top, so
          neighbours never hide them (Phase 19: dense maps), at any level. */}
      <CircleLayer
        ref={selectedLayers.point}
        id="selected-point"
        filter={isSelected}
        style={styles.selectedPoint}
      />
      <SymbolLayer
        ref={selectedLayers.icon}
        id="selected-icon"
        filter={isSelected}
        style={styles.selectedIcon}
      />
      <SymbolLayer
        ref={selectedLayers.cardRing}
        id="selected-card-ring"
        filter={isSelected}
        style={CARD_RING_STYLE}
      />
      <SymbolLayer
        ref={selectedLayers.title}
        id="selected-title"
        filter={isSelected}
        style={styles.selectedTitle}
      />
    </ShapeSource>
  );
});

// The selected card's ember frame over its white border (round pins have
// their own ring).
const CARD_RING_STYLE: SymbolStyle = {
  iconImage: MAP_CARD_RING_NAME,
  iconSize: SELECTED_ICON_SIZE,
  iconOpacity: ["case", HAS_CARD, 1, 0] as unknown as number,
  iconAllowOverlap: true,
  iconIgnorePlacement: true,
  iconEmissiveStrength: 1,
};

const PUCK_HALO: CircleStyle = {
  circleColor: USER_PUCK.halo,
  circleOpacity: USER_PUCK.haloOpacity,
  circleRadius: USER_PUCK.haloRadius,
  circlePitchAlignment: "map",
  circleEmissiveStrength: 1,
};
const PUCK_HEADING: SymbolStyle = {
  iconImage: "user-heading",
  iconRotate: ["get", "heading"],
  iconRotationAlignment: "map",
  iconAllowOverlap: true,
  iconIgnorePlacement: true,
  iconEmissiveStrength: 1,
};
const PUCK_DOT: CircleStyle = {
  circleColor: USER_PUCK.dot,
  circleRadius: USER_PUCK.dotRadius,
  circleStrokeWidth: USER_PUCK.ringWidth,
  circleStrokeColor: USER_PUCK.ring,
  circlePitchAlignment: "map",
  circleEmissiveStrength: 1,
};

// The user's location: the same look on every basemap (fixed colours, fully
// emissive), above the pins. The only part of the map that follows the GPS
// and the compass (src/lib/userLocation.ts, speed pass 0346): the app's own
// fix (after "Posisjon") or, before that, the map engine's position.
const UserPuck = memo(function UserPuck() {
  const { coord, nativeCoord, heading } = useUserLocation();
  const puckCoord = coord ?? nativeCoord;
  const shape = useMemo<FeatureCollection<Point>>(
    () => ({
      type: "FeatureCollection",
      features: puckCoord
        ? [
            {
              type: "Feature",
              // heading only when known: the wedge layer filters on it.
              properties: heading != null ? { heading } : {},
              geometry: { type: "Point", coordinates: puckCoord },
            },
          ]
        : [],
    }),
    [puckCoord, heading],
  );
  return (
    <ShapeSource id="user-location" shape={shape}>
      <CircleLayer id="user-halo" style={PUCK_HALO} />
      <SymbolLayer
        id="user-heading"
        filter={HAS_HEADING}
        style={PUCK_HEADING}
      />
      <CircleLayer id="user-dot" style={PUCK_DOT} />
    </ShapeSource>
  );
});
