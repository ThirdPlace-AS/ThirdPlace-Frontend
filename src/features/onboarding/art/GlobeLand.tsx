// Nasjonalitet's globe (prototype rounds 15 and 38, spec F22): the land of the
// world on the drawn sphere, turned to the country picked last and zoomed on it
// a little, the country in ember with a dot at its middle. Natural Earth 1:110m
// (1:50m for the small countries) through d3-geo's orthographic projection, as
// the prototype does. The land is drawn once per answer and the new view fades
// in whole (A4: no animated SVG props).
import { geoArea, geoCentroid, geoOrthographic, geoPath } from "d3-geo";
import type {
  Feature,
  FeatureCollection,
  Geometry,
  MultiLineString,
  Polygon,
} from "geojson";
import { View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import { feature, mesh } from "topojson-client";
import type { GeometryCollection } from "topojson-specification";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { mapPalette, useThemeColors } from "@/theme";

import { WORLD } from "../data/world.generated";

/** The globe drawing's box and sphere (ART5.GLB). */
export const GLB = { W: 240, H: 236, cx: 120, cy: 110, R: 104 } as const;
/** The projection's scale that shows the whole globe in the 128-wide window. */
const GL0 = 63;

type World = {
  by: Map<string, Geometry>;
  land: FeatureCollection;
  borders: MultiLineString;
};
let world: World | null = null;
function worldOf(): World {
  if (world) return world;
  const o = WORLD.topo.objects.countries as GeometryCollection;
  const fc = feature(WORLD.topo, o) as FeatureCollection;
  world = {
    by: new Map(
      fc.features.map((f: Feature) => [String(f.id ?? ""), f.geometry]),
    ),
    land: fc,
    borders: mesh(WORLD.topo, o, (a, b) => a !== b),
  };
  return world;
}

type Country = { geom: Geometry; big: Polygon; lon: number; lat: number };
export function countryOf(name: string): Country | null {
  const id = WORLD.ids[name];
  if (!id) return null;
  const geom = id === "x" ? WORLD.extra[name] : worldOf().by.get(id);
  if (!geom) return null;
  const parts: Polygon[] =
    geom.type === "MultiPolygon"
      ? geom.coordinates.map((coordinates) => ({
          type: "Polygon",
          coordinates,
        }))
      : geom.type === "Polygon"
        ? [geom]
        : [];
  if (!parts.length) return null;
  const big = parts.reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a));
  const [lon, lat] = geoCentroid(big);
  return { geom, big, lon, lat };
}

export type View128 = {
  land: string;
  borders: string;
  country: string;
  /** The country's middle in the 128 window, or null. */
  at: [number, number] | null;
};
/** The view for a country (or the resting globe): centred on its largest
 *  piece, tilted 0.8 of its latitude, zoomed so the piece spans about 50 of
 *  128 (1.15–1.8 times the whole globe). */
export function viewOf(c: Country | null): View128 {
  const lon = c ? c.lon : 15;
  const tilt = c ? Math.max(-35, Math.min(52, c.lat * 0.8)) : 20;
  const pr = geoOrthographic()
    .translate([64, 64])
    .scale(GL0)
    .clipAngle(90)
    .rotate([-lon, -tilt]);
  if (c) {
    const [[x0, y0], [x1, y1]] = geoPath(pr).bounds(c.big);
    const z = Math.max(1.15, Math.min(1.8, 50 / Math.max(x1 - x0, y1 - y0, 1)));
    pr.scale(GL0 * z);
  }
  const path = geoPath(pr);
  const w = worldOf();
  const pt = c ? pr([c.lon, c.lat]) : null;
  return {
    land: path(w.land) ?? "",
    borders: path(w.borders) ?? "",
    country: c ? (path(c.geom) ?? "") : "",
    at: pt ? [pt[0], pt[1]] : null,
  };
}

/** The land in the sphere's round window, over the drawing (`nat`: the
 *  country picked last). Sized by its parent, the globe drawing's box. */
export function GlobeLand({ v, nat }: { v: View128; nat: string }) {
  const c = useThemeColors();
  const reduced = useReducedMotion();
  const pc = (n: number, of: number) => `${(n / of) * 100}%` as const;
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: pc(GLB.cx - GLB.R, GLB.W),
        top: pc(GLB.cy - GLB.R, GLB.H),
        width: pc(2 * GLB.R, GLB.W),
        height: pc(2 * GLB.R, GLB.H),
        borderRadius: 9999,
        overflow: "hidden",
      }}
    >
      <Animated.View
        key={nat}
        entering={reduced ? undefined : FadeIn.duration(360)}
        exiting={reduced ? undefined : FadeOut.duration(240)}
        style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}
      >
        <Svg width="100%" height="100%" viewBox="0 0 128 128">
          <Path d={v.land} fill={mapPalette.nature} opacity={0.5} />
          <Path
            d={v.borders}
            fill="none"
            stroke={String(c.background)}
            strokeWidth={0.6}
            opacity={0.55}
          />
          {v.country ? <Path d={v.country} fill={String(c.ember)} /> : null}
          {v.at ? (
            <>
              <Circle
                cx={v.at[0]}
                cy={v.at[1]}
                r={2.3}
                fill={String(c.ember)}
              />
              <Circle
                cx={v.at[0]}
                cy={v.at[1]}
                r={1}
                fill={String(c.onEmber)}
              />
            </>
          ) : null}
        </Svg>
      </Animated.View>
    </View>
  );
}

/** Where the country's dot sits in the drawing's box, in its units. */
export function dotInBox(at: [number, number] | null): [number, number] | null {
  if (!at) return null;
  const k = (2 * GLB.R) / 128;
  return [GLB.cx - GLB.R + at[0] * k, GLB.cy - GLB.R + at[1] * k];
}
