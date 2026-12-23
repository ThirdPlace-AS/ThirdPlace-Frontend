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
import { PinGlyph } from "@/components/ui";
import { motion, palette } from "@/theme";

import { basemapPlaceholder, type MapStylePeriod } from "./mapStyles";
import {
  CLUSTER_RADIUS,
  CLUSTER_TEXT,
  CLUSTER_SHADOW,
  markerPaint,
  PIN_EDGE_RADIUS,
  PIN_SELECTED_RING,
  PIN_SHADOW,
  PIN_GLYPH,
  PIN_SIZE,
  PIN_TITLE_OFFSET,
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
import { clusterZoom, firstViewCamera, selectionZoom } from "./services/bounds";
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
  popHidden,
  popMove,
  popNewPins,
  popSettle,
  popSize,
  popTwin,
} from "./services/pinPop";
import { allPinGlyphs, markerIcon } from "./services/markerIcon";
import type { DiscoveryItem } from "./types/mapPresentation";
import {
  buildClusterIndex,
  createLevelStore,
  slidePlan,
  moversAt,
  newClusters,
  SPLIT_MARGIN,
  SLIDE_DELAY_MS,
  SLIDE_SETTLE_MS,
  type ClusterIndex,
  type LevelStore,
  type Mover,
} from "./services/clusterSlide";

// Real Mapbox map. ONLY required from MapCanvas in a native dev/EAS build with a
// token — never in Expo Go / web. Markers come from MOCK DiscoveryItems,
// clustered per zoom level in JS so clusters can slide apart and together
// (services/clusterSlide.ts, 0623).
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

// A cluster bubble's radius by its count (CLUSTER_RADIUS), plus `extra` dp
// for the shadow drawn around it.
const clusterRadius = (extra = 0, scale = 1) =>
  [
    "interpolate",
    ["linear"],
    ["get", "point_count"],
    ...CLUSTER_RADIUS.flatMap(([n, r]) => [n, (r + extra) * scale]),
  ] as unknown as number;
type Filter = NonNullable<ComponentProps<typeof CircleLayer>["filter"]>;
type CircleStyle = NonNullable<ComponentProps<typeof CircleLayer>["style"]>;
type SymbolStyle = NonNullable<ComponentProps<typeof SymbolLayer>["style"]>;
type LineStyle = NonNullable<ComponentProps<typeof LineLayer>["style"]>;
type HillshadeStyle = NonNullable<
  ComponentProps<typeof HillshadeLayer>["style"]
>;

const MAP_STYLE = { flex: 1 } as const;
const UNCLUSTERED: Filter = ["!", ["has", "point_count"]];
// Experience pins: their ink ring gets a thin white edge (pinStyle.ts).
const EXPERIENCE_PINS: Filter = [
  "all",
  ["!", ["has", "point_count"]],
  ["==", ["get", "kind"], "experience"],
];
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
const CLUSTERED: Filter = ["has", "point_count"];
// Nothing hidden, no movers (stable values for the slide state).
const NONE: readonly string[] = [];
const NO_FEATURES: FeatureCollection<Point> = {
  type: "FeatureCollection",
  features: [],
};
const NO_FEATURES_JSON = JSON.stringify(NO_FEATURES);
const MOVING_ID = "discovery-moving";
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
   *  that its pin leaves the cluster. */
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
}) {
  const paint = useMemo(() => pinPaint(pin, darkBasemap), [darkBasemap]);
  const relief = useMemo(() => terrainPaint(darkBasemap), [darkBasemap]);
  const cameraRef = useRef<Camera>(null);
  const mapRef = useRef<MapView>(null);
  // The pins' cluster index (services/clusterSlide.ts), for a cluster tap.
  const indexRef = useRef<ClusterIndex | null>(null);
  // The camera's cluster level and view: written on every camera change, the
  // pins render only when the level changes.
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
    title: createRef(),
  }));
  // The latest callbacks and values, for handlers that stay the same between
  // renders.
  const onSelectRef = useRef(onSelectMarker);
  const onMapPressRef = useRef(onMapPress);
  const selectedRef = useRef(selectedMarkerId ?? null);
  const paddingRef = useRef(focusPadding ?? windowPadding());
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);
  useEffect(() => {
    onSelectRef.current = onSelectMarker;
    onMapPressRef.current = onMapPress;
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
    levels.aim(cameraTarget.zoom);
    cameraRef.current?.setCamera({
      centerCoordinate: cameraTarget.coord,
      zoomLevel: cameraTarget.zoom,
      ...(cameraTarget.padding ? { padding: cameraTarget.padding } : {}),
      animationMode: cameraTarget.followUp !== undefined ? "easeTo" : "flyTo",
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
      if (typeof z === "number" && Number.isFinite(z)) zoomRef.current = z;
      levels.release();
    },
    [levels],
  );

  // Every camera frame: the cluster level follows the zoom while it moves, so
  // clusters split and merge during a pinch, not after it.
  const handleCameraChanged = useCallback(
    (s: CameraChange) => {
      const p = s?.properties;
      if (!p) return;
      const ne = p.bounds?.ne;
      const sw = p.bounds?.sw;
      levels.update(
        p.zoom,
        ne && sw
          ? { west: sw[0]!, south: sw[1]!, east: ne[0]!, north: ne[1]! }
          : null,
      );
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
  // also zooms in below street level, so the pin leaves its cluster (Phase 19
  // S4b). A pin tap moves the camera from the press itself (handlePinPress),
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
  // fill. `rank` (list order) decides which title wins a collision.
  const shape = useMemo(() => {
    const fc: FeatureCollection<Point> = {
      type: "FeatureCollection",
      features: markers.map((m, rank) => {
        const glyph = markerIcon(m);
        const look = markerPaint(m, pin);
        const icon = `${glyph}:${look.glyphTone}`;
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
            rank,
          },
          geometry: { type: "Point", coordinates: m.coord },
        };
      }),
    };
    return fc;
  }, [markers]);

  // A pin or cluster tap. Stable, so the pins source never re-renders for it.
  const handlePinPress = useCallback(
    (e: PinPress) => {
      const f = e.features?.[0];
      if (!f) return;
      const props = f.properties ?? {};
      if (props.point_count) {
        // Cluster: zoom to where it splits (Phase 19 S4b: from county
        // zoom a fixed 15 jumped past whole towns).
        const coords = (f.geometry as Point | undefined)?.coordinates;
        if (coords) {
          void (async () => {
            const expansion = indexRef.current?.expansionZoom(
              Number(props.cluster_id),
            );
            const current =
              expansion === undefined
                ? await mapRef.current?.getZoom().catch(() => undefined)
                : undefined;
            // An ease into the split (user 2026-11-29: smoother clusters),
            // not the short jump it was.
            const zoomLevel = clusterZoom(expansion, current) + SPLIT_MARGIN;
            levels.aim(zoomLevel);
            cameraRef.current?.setCamera({
              centerCoordinate: coords as [number, number],
              zoomLevel,
              animationMode: "easeTo",
              animationDuration: reducedRef.current
                ? 0
                : motion.duration.cluster,
            });
          })();
        }
      } else if (props.markerId) {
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
              indexRef={indexRef}
              levels={levels}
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
    <Images>
      <MapImage name="cluster-box">
        <View style={{ width: 28, height: 28 }} />
      </MapImage>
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
            // As wide as the pin with its ring: the image is the pin's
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

// Invisible enlarged hit target for unclustered points so taps NEAR a pin
// still register (the visible dot is only 8px). ShapeSource.onPress
// hit-tests this layer too.
const HIT_STYLE: CircleStyle = {
  circleColor: pin.ink,
  circleRadius: 24,
  circleOpacity: 0,
};

type PinStyles = {
  title: SymbolStyle;
  clusterShadow: CircleStyle;
  clusters: CircleStyle;
  clusterCount: SymbolStyle;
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
      circleRadius: byZoom(popSize(PIN_EDGE_RADIUS.shadow, size)),
      circleRadiusTransition: move,
      circleOpacity: PIN_SHADOW.opacity,
      circleBlur: PIN_SHADOW.blur,
      circleEmissiveStrength: 1,
    },
    // Experiences: a thin white edge outside their ink ring, which alone
    // vanished on the night basemap (user 2026-11-11).
    edge: {
      circleColor: paint.edge,
      circleRadius: byZoom(popSize(PIN_EDGE_RADIUS.edge, size)),
      circleRadiusTransition: move,
      circleStrokeWidth: byZoom(popSize(PIN_SIZE.edge, size)),
      circleStrokeWidthTransition: move,
      circleStrokeColor: paint.edge,
      circleEmissiveStrength: 1,
    },
    // Unclustered points, filled by pin group (what the pin is). A thick
    // white stroke keeps every pin legible on any basemap
    // (light/dark/satellite) — the fill is a fixed value and never derives
    // from the map. circleEmissiveStrength:1 makes the pin fully self-lit
    // so the Mapbox Standard light preset (day/dusk/night) can't dim it
    // toward the dark basemap — without it, circle layers default to
    // emissive 0 and the night preset renders them near-black.
    points: {
      circleColor: paint.pointFill,
      // Small dots when zoomed far out (Phase 19: pins across Akershus),
      // full pins from zoom 11.
      circleRadius: byZoom(popSize(PIN_SIZE.radius, size)),
      circleRadiusTransition: move,
      circleStrokeWidth: byZoom(popSize(PIN_SIZE.ring, size)),
      circleStrokeWidthTransition: move,
      circleStrokeColor: paint.pointStroke,
      circleEmissiveStrength: 1,
    },
    // The pin's glyph, centred on its circle. Emissive like the circles
    // so dusk/night presets never dim it.
    icon: {
      iconImage: ["get", "icon"],
      iconAllowOverlap: true,
      // Pins claim their space, so titles never draw over another pin.
      iconIgnorePlacement: false,
      iconEmissiveStrength: 1,
      // A glyph's size is a layout value (no transition): it fades.
      iconOpacity: size,
      iconOpacityTransition: move,
    },
  };
}

// Which pins the main and twin layers draw: the main ones leave the moving
// pins out by id, the twins draw only them.
type PinFilters = {
  hit: Filter;
  main: Filter;
  mainEdge: Filter;
  twin: Filter;
  twinEdge: Filter;
};
const IS_EXPERIENCE: Filter = ["==", ["get", "kind"], "experience"];

function pinFilters(
  hidden: readonly string[],
  moving: readonly string[],
  gone: readonly string[],
): PinFilters {
  const inList = (ids: readonly string[]): Filter => [
    "in",
    ["get", "markerId"],
    ["literal", [...ids]],
  ];
  const main: Filter =
    hidden.length === 0
      ? UNCLUSTERED
      : ["all", UNCLUSTERED, ["!", inList(hidden)]];
  const twin: Filter = ["all", UNCLUSTERED, inList(moving)];
  return {
    // Leaving pins take no taps; arriving ones do.
    hit:
      gone.length === 0
        ? UNCLUSTERED
        : ["all", UNCLUSTERED, ["!", inList(gone)]],
    main,
    mainEdge:
      hidden.length === 0 ? EXPERIENCE_PINS : ["all", main, IS_EXPERIENCE],
    twin,
    twinEdge: ["all", twin, IS_EXPERIENCE],
  };
}

// The layers that draw the selected pin (the ring, then the pin, its glyph
// and its title again on top).
type SelectedLayers = {
  ring: RefObject<CircleLayer | null>;
  point: RefObject<CircleLayer | null>;
  icon: RefObject<SymbolLayer | null>;
  title: RefObject<SymbolLayer | null>;
};

// Sets the selected layers' filter on the native side, without a render
// (services/pinSelection.ts). Fabric keeps the value until React's own filter
// prop changes, so React's `selectedMarkerId` stays the source of truth.
function setSelectedFilter(layers: SelectedLayers, filter: Filter): void {
  for (const layer of [layers.ring, layers.point, layers.icon, layers.title])
    layer.current?.setNativeProps?.({ filter });
}

// The pins: one clustered source with its layers. Renders only when the pins,
// their paint or the selection change.
const PinsSource = memo(function PinsSource({
  indexRef,
  levels,
  shape,
  paint,
  selectedMarkerId,
  selectedLayers,
  onPress,
  reduced,
  ready,
}: {
  indexRef: RefObject<ClusterIndex | null>;
  levels: LevelStore;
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
  // Pins pop in and out (0584, 0588, services/pinPop.ts): a pin that stays
  // never moves; the twin layers below draw only the moving ones, growing
  // the new pins in after shrinking the leaving ones out.
  const [pop, setPop] = useState(() => firstPop(shape));
  const [popFor, setPopFor] = useState(shape);
  if (popFor !== shape) {
    setPopFor(shape);
    setPop((s) => popNewPins(s, shape, reduced));
  }
  // Each step starts from a still frame, then moves; its end swaps (out) or
  // settles (in). The first view's grow waits for the style (`ready`): the
  // pins sit at 0 until then and grow in the render that sees it (a timer
  // there fired over a second late, the JS thread busy with the map's start).
  useEffect(() => {
    if (pop.step === "idle") return;
    if (!pop.moving) {
      const t = setTimeout(() => setPop(popMove), POP_DELAY_MS);
      return () => clearTimeout(t);
    }
    if (pop.step === "in" && !ready) return;
    const t = setTimeout(
      () => setPop(popSettle),
      (pop.step === "out" ? EXIT_MS : POP_MS) + SETTLE_MS,
    );
    return () => clearTimeout(t);
  }, [pop.step, pop.moving, ready]);
  // Clusters slide in and out of each other with the zoom
  // (services/clusterSlide.ts): the pins are clustered here, per level, and
  // the ones that split or merge are drawn by the moving source below.
  const index = useMemo(() => buildClusterIndex(pop.drawn), [pop.drawn]);
  useEffect(() => {
    indexRef.current = index;
  }, [index, indexRef]);
  const level = useSyncExternalStore(levels.subscribe, levels.get);
  // The level drawn, and the elements the main layers leave out while a
  // slide runs.
  const [drawnLevel, setDrawnLevel] = useState(level);
  const [slideHidden, setSlideHidden] = useState<readonly string[]>(NONE);
  // Bumped when a slide lands: the movers go after the render that shows the
  // main layers again has committed, not on a timer racing it.
  const [landed, setLanded] = useState(0);
  const movingRef = useRef<ShapeSource>(null);
  // When the level last changed.
  const lastLevelAt = useRef(0);
  // The running slide. A new level cuts it short (user 2026-11-29: the
  // queued slides lagged behind a pinch and read as glitches): its movers
  // land at once and the next slide starts from there.
  const slide = useRef<{
    raf: number;
    timer?: ReturnType<typeof setTimeout>;
    landed?: boolean;
  } | null>(null);
  const endSlide = useCallback(() => {
    const run = slide.current;
    if (!run) return;
    cancelAnimationFrame(run.raf);
    if (run.timer) clearTimeout(run.timer);
    slide.current = null;
    movingRef.current?.setNativeProps({
      id: MOVING_ID,
      shape: NO_FEATURES_JSON,
    });
  }, []);
  useEffect(() => {
    // A slide still waiting to start (its level not drawn yet) is dropped
    // here too, so a level that comes back during the wait draws nothing.
    // A cut slide's elements show again in the main layers at once.
    endSlide();
    setSlideHidden(NONE);
    const now = Date.now();
    const sinceLast = now - lastLevelAt.current;
    lastLevelAt.current = now;
    if (level === drawnLevel) return;
    // No slide while the pins pop or before the style is up (the first
    // view's fit moves the level while every pin is still growing in), nor
    // while the levels come faster than a slide: on a quick pinch each slide
    // was cut before it moved and its movers sat stacked on their parent
    // (0631); there the level swaps, as with Reduser bevegelse.
    const still =
      reduced ||
      !ready ||
      pop.step !== "idle" ||
      sinceLast < SLIDE_DELAY_MS + motion.duration.clusterSlide;
    const plan = slidePlan(index, drawnLevel, level, levels.view(), still);
    if (plan.movers.length === 0) {
      setDrawnLevel(level);
      return;
    }
    const movers: readonly Mover[] = plan.movers;
    const total = motion.duration.clusterSlide;
    const draw = (k: number) =>
      movingRef.current?.setNativeProps({
        id: MOVING_ID,
        shape: JSON.stringify(moversAt(movers, k, plan.zoomIn)),
      });
    const run: {
      raf: number;
      timer?: ReturnType<typeof setTimeout>;
      landed?: boolean;
    } = { raf: 0 };
    slide.current = run;
    let start = 0;
    draw(0);
    const step = (t: number) => {
      if (!start) start = t;
      const k = Math.min(1, (t - start) / total);
      draw(k);
      if (k < 1) {
        run.raf = requestAnimationFrame(step);
        return;
      }
      // Landed: the main layers show them again first, then the movers go
      // (an overlap, not a blink; the effect below).
      run.landed = true;
      setSlideHidden(NONE);
      setLanded((n) => n + 1);
    };
    // A still frame first, then the slide. The movers are drawn before the
    // main layers swap to the new level and hide them (an overlap, not a
    // gap): the moving source's data lands a beat after a filter change, and
    // on a fast pinch the map went empty for ~200 ms in between.
    run.timer = setTimeout(() => {
      run.timer = undefined;
      setDrawnLevel(level);
      setSlideHidden(plan.hidden);
      run.raf = requestAnimationFrame(step);
    }, SLIDE_DELAY_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs per level change
  }, [level]);
  useEffect(() => {
    const run = slide.current;
    if (!run?.landed) return;
    run.timer = setTimeout(() => {
      if (slide.current === run) endSlide();
    }, SLIDE_SETTLE_MS);
  }, [landed, endSlide]);
  // A filter switch (new pins) or unmount ends a running slide: its movers
  // belong to the old set. The level a cut slide was waiting to draw is
  // drawn at once.
  useEffect(() => {
    endSlide();
    setSlideHidden(NONE);
    setDrawnLevel(levels.get());
  }, [index, endSlide, levels]);
  useEffect(() => endSlide, [endSlide]);
  // Clusters pop with the pins on a filter switch (user 2026-11-29: "make it
  // work well with the filtering pills"): a cluster whose pins change shrinks
  // out with the leaving pins and the new ones grow in with the arriving
  // ones; a cluster of the same pins stays put. Matched by their pins (sig).
  const latestIndex = useMemo(
    () => (pop.latest === pop.drawn ? index : buildClusterIndex(pop.latest)),
    [pop.latest, pop.drawn, index],
  );
  const [indexes, setIndexes] = useState<{
    now: ClusterIndex;
    before: ClusterIndex | null;
  }>({ now: index, before: null });
  if (indexes.now !== index) setIndexes({ now: index, before: indexes.now });
  const clusterPop = useMemo(() => {
    if (pop.step === "out") {
      const sigs = newClusters(
        latestIndex.at(drawnLevel),
        index.at(drawnLevel),
      );
      return {
        sigs,
        size: pop.moving ? 0 : 1,
        duration: pop.moving ? EXIT_MS : 0,
      };
    }
    if (pop.step === "in") {
      const sigs = newClusters(
        indexes.before?.at(drawnLevel) ?? null,
        index.at(drawnLevel),
      );
      const size = ready && pop.moving ? 1 : 0;
      return { sigs, size, duration: size === 1 ? POP_MS : 0 };
    }
    return { sigs: NONE, size: 1, duration: 0 };
  }, [pop.step, pop.moving, ready, latestIndex, index, indexes, drawnLevel]);
  // The level's whole set: its shape changes once per level, a slide hides
  // its elements by filter.
  const drawnShape = useMemo<FeatureCollection<Point>>(
    () => ({ type: "FeatureCollection", features: index.at(drawnLevel) }),
    [index, drawnLevel],
  );
  const twin = useMemo(() => popTwin(pop, ready), [pop, ready]);
  const hidden = useMemo(() => {
    const popping = popHidden(pop);
    return slideHidden.length === 0 ? popping : [...popping, ...slideHidden];
  }, [pop, slideHidden]);
  const slideFilters = useMemo(() => {
    const popping: Filter = ["literal", [...clusterPop.sigs]];
    const waiting: Filter = ["literal", [...slideHidden]];
    const clusters: Filter[] = [CLUSTERED];
    if (slideHidden.length > 0)
      clusters.push(["!", ["in", ["get", "fid"], waiting]] as Filter);
    if (clusterPop.sigs.length > 0)
      clusters.push(["!", ["in", ["get", "sig"], popping]] as Filter);
    return {
      clusters:
        clusters.length === 1 ? CLUSTERED : (["all", ...clusters] as Filter),
      clusterPop: ["all", CLUSTERED, ["in", ["get", "sig"], popping]] as Filter,
      titles:
        slideHidden.length === 0
          ? UNCLUSTERED
          : ([
              "all",
              UNCLUSTERED,
              ["!", ["in", ["get", "markerId"], waiting]],
            ] as Filter),
    };
  }, [slideHidden, clusterPop.sigs]);
  const grow = useMemo(
    () => ({ duration: twin.duration, delay: 0 }),
    [twin.duration],
  );
  // Clusters and titles fade in on the first view only (they swap with the
  // data on a switch; Mapbox fades titles itself).
  const appear = useMemo(
    () => ({ duration: ready && !reduced ? POP_MS : 0, delay: 0 }),
    [ready, reduced],
  );
  const shown = ready ? 1 : 0;
  const filters = useMemo(
    () => pinFilters(hidden, twin.ids, pop.leave),
    [hidden, twin.ids, pop.leave],
  );
  const isSelected = useMemo<Filter>(
    () => selectionFilter(selectedMarkerId),
    [selectedMarkerId],
  );
  // The main pins at full size: built from the paint only, so a pop never
  // rebuilds them.
  const full = useMemo(() => pinBodyStyles(paint, 1, NO_TRANSITION), [paint]);
  // The moving pins, at the pop's size.
  const moving = useMemo(
    () => pinBodyStyles(paint, twin.size, grow),
    [paint, twin.size, grow],
  );
  // The movers' glyphs and counts ignore placement: they neither push the
  // titles around while they slide nor wait on symbol placement.
  const moverIcon = useMemo<SymbolStyle>(
    () => ({ ...full.icon, iconIgnorePlacement: true }),
    [full.icon],
  );
  const styles = useMemo<PinStyles>(
    () => ({
      // Per-marker title under each un-clustered pin: ink on a white halo by
      // day, light on a dark halo at dusk/night (founder: easier to read at
      // night). Self-lit so the light preset never dims it; Mapbox drops a
      // title that would collide with another pin or title.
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
        // Below the selection ring, so a title never sits on the selected
        // pin.
        textOffset: [0, PIN_TITLE_OFFSET],
        textAllowOverlap: false,
        textOptional: true,
        textOpacity: shown,
        textOpacityTransition: appear,
      },
      // Under the bubble: a soft dark shadow like the pins' edge (its halo
      // read as a gray ring and went, user 2026-11-29).
      clusterShadow: {
        circleColor: paint.shadow,
        circleRadius: clusterRadius(CLUSTER_SHADOW.extra),
        circleOpacity: shown * CLUSTER_SHADOW.opacity,
        circleOpacityTransition: appear,
        circleBlur: CLUSTER_SHADOW.blur,
        circleEmissiveStrength: 1,
      },
      clusters: {
        circleColor: paint.clusterFill,
        // Grows smoothly with the count (CLUSTER_RADIUS).
        circleRadius: clusterRadius(),
        circleStrokeWidth: CLUSTER_TEXT.stroke,
        circleStrokeColor: paint.clusterStroke,
        // The bubble's size depends on its count, which Mapbox cannot
        // transition: clusters fade in on the first view instead.
        circleOpacity: shown,
        circleOpacityTransition: appear,
        circleStrokeOpacity: shown,
        circleStrokeOpacityTransition: appear,
        // Fully self-emissive so the Mapbox Standard light preset
        // (day/dusk/night) never dims the bubble — see `points` below.
        circleEmissiveStrength: 1,
      },
      clusterCount: {
        textField: ["get", "point_count_abbreviated"],
        textSize: CLUSTER_TEXT.size,
        textColor: paint.clusterText,
        // Self-lit like the bubble, so dusk/night never dims the count.
        textEmissiveStrength: 1,
        textOpacity: shown,
        textOpacityTransition: appear,
        // Always draw the count: label collision dropped it when a pin
        // title ran into the bubble, leaving an empty circle.
        textAllowOverlap: true,
        // An invisible bubble-sized icon claims the bubble's space, so a
        // pin title never draws across a cluster.
        iconImage: "cluster-box",
        iconAllowOverlap: true,
        iconIgnorePlacement: false,
      },
      // Selected-point highlight ring
      selectedRing: {
        circleColor: "transparent",
        circleRadius: PIN_SELECTED_RING.radius,
        circleStrokeWidth: PIN_SELECTED_RING.width,
        circleStrokeColor: pin.ember,
        circleEmissiveStrength: 1,
      },
      // The selected pin is drawn again at full size; its edges come from the
      // layers under the pins, framed by the ember ring outside them.
      selectedPoint: {
        circleColor: paint.pointFill,
        circleRadius: PIN_SIZE.radius[1],
        circleStrokeWidth: PIN_SIZE.ring[1],
        circleStrokeColor: paint.pointStroke,
        circleEmissiveStrength: 1,
      },
      selectedIcon: {
        iconImage: ["get", "icon"],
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
        textOffset: [0, PIN_TITLE_OFFSET],
        textAllowOverlap: true,
        textIgnorePlacement: true,
      },
    }),
    [paint, shown, appear],
  );

  const moverCount = useMemo<SymbolStyle>(() => {
    const { iconImage: _box, ...count } = styles.clusterCount;
    return {
      ...count,
      textIgnorePlacement: true,
      textOpacity: ["get", "countOpacity"] as unknown as number,
    };
  }, [styles.clusterCount]);
  // The clusters popping with a filter switch, at the pop's size.
  const clusterTwin = useMemo(() => {
    const move = { duration: clusterPop.duration, delay: 0 };
    const k = clusterPop.size;
    return {
      shadow: {
        ...styles.clusterShadow,
        circleRadius: clusterRadius(CLUSTER_SHADOW.extra, k),
        circleRadiusTransition: move,
      },
      clusters: {
        ...styles.clusters,
        circleRadius: clusterRadius(0, k),
        circleRadiusTransition: move,
        circleStrokeWidth: 2.5 * k,
        circleStrokeWidthTransition: move,
      },
      count: {
        ...styles.clusterCount,
        textOpacity: k,
        textOpacityTransition: move,
      },
    } satisfies Record<string, CircleStyle | SymbolStyle>;
  }, [styles, clusterPop.size, clusterPop.duration]);

  return (
    <>
      <ShapeSource
        id="discovery"
        // Clustered here per level (services/clusterSlide.ts, the radius and
        // last cluster zoom Mapbox had: only pins that would overlap merge).
        shape={drawnShape}
        onPress={onPress}
      >
        <CircleLayer id="points-hit" filter={filters.hit} style={HIT_STYLE} />
        {/* Each pin layer has a twin (-pop) that draws only the pins popping
          in or out (services/pinPop.ts); the main one leaves them out. */}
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
          id="point-title"
          filter={slideFilters.titles}
          // Titles from street level only; earlier they only collide.
          minZoomLevel={13}
          style={styles.title}
        />
        {/* Cluster bubbles, above the titles (placed first, see point-title). */}
        <CircleLayer
          id="clusters-shadow"
          filter={slideFilters.clusters}
          style={styles.clusterShadow}
        />
        <CircleLayer
          id="clusters"
          filter={slideFilters.clusters}
          style={styles.clusters}
        />
        <SymbolLayer
          id="cluster-count"
          filter={slideFilters.clusters}
          style={styles.clusterCount}
        />
        {/* Clusters popping with a filter switch (their pins changed). */}
        <CircleLayer
          id="clusters-shadow-pop"
          filter={slideFilters.clusterPop}
          style={clusterTwin.shadow}
        />
        <CircleLayer
          id="clusters-pop"
          filter={slideFilters.clusterPop}
          style={clusterTwin.clusters}
        />
        <SymbolLayer
          id="cluster-count-pop"
          filter={slideFilters.clusterPop}
          style={clusterTwin.count}
        />
        <SymbolLayer
          id="point-icon"
          filter={filters.main}
          // Glyphs from zoom 11, when the pins are full size.
          minZoomLevel={11}
          style={full.icon}
        />
        <SymbolLayer
          id="point-icon-pop"
          filter={filters.twin}
          minZoomLevel={11}
          style={moving.icon}
        />
        <CircleLayer
          ref={selectedLayers.ring}
          id="selected"
          filter={isSelected}
          style={styles.selectedRing}
        />
        {/* The selected pin, its glyph and its title drawn again on top, so
          neighbours never hide them (Phase 19: dense maps). */}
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
          ref={selectedLayers.title}
          id="selected-title"
          filter={isSelected}
          style={styles.selectedTitle}
        />
      </ShapeSource>
      {/* The pins and clusters sliding between two levels (services/
        clusterSlide.ts), under the selected pin. Its shape is set natively
        each frame; the prop stays empty. */}
      <ShapeSource id={MOVING_ID} ref={movingRef} shape={NO_FEATURES}>
        <CircleLayer
          id="moving-shadow"
          belowLayerID="selected"
          filter={UNCLUSTERED}
          style={full.shadow}
        />
        <CircleLayer
          id="moving-edge"
          belowLayerID="selected"
          filter={EXPERIENCE_PINS}
          style={full.edge}
        />
        <CircleLayer
          id="moving-points"
          belowLayerID="selected"
          filter={UNCLUSTERED}
          style={full.points}
        />
        <SymbolLayer
          id="moving-icon"
          belowLayerID="selected"
          filter={UNCLUSTERED}
          minZoomLevel={11}
          style={moverIcon}
        />
        {/* The moving bubbles sit under the main counts (0631): a mover on a
            main cluster (a split waiting to start, a slide settling) hid
            that cluster's number behind its own fading one. */}
        <CircleLayer
          id="moving-clusters-shadow"
          belowLayerID="cluster-count"
          filter={CLUSTERED}
          style={styles.clusterShadow}
        />
        <CircleLayer
          id="moving-clusters"
          belowLayerID="cluster-count"
          filter={CLUSTERED}
          style={styles.clusters}
        />
        <SymbolLayer
          id="moving-cluster-count"
          belowLayerID="selected"
          filter={CLUSTERED}
          style={moverCount}
        />
      </ShapeSource>
    </>
  );
});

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
