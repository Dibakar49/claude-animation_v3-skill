// 2D animated vector map powered by d3-geo + topojson-client + assets/data/world.topojson.
// Uses real spherical great-circle interpolation (geoInterpolate), complete India J&K/Ladakh crown, graticule depth, and tangent-oriented sprites.
// 2D sprites (ships, jets, flags, markers) live STRICTLY on maps (never as full/split host characters).
import {
  geoArea,
  geoEquirectangular,
  geoGraticule10,
  geoInterpolate,
  geoMercator,
  geoNaturalEarth1,
  geoPath,
  type GeoProjection,
} from "d3-geo";
import React, { useEffect, useMemo, useState } from "react";
import { continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";

export type MapStyle = "tint" | "solid" | "zone" | "glow" | "outline";
export type MapProjection = "equirect" | "mercator" | "naturalEarth";

export interface MapHighlight {
  name: string;
  color?: string;
  style?: MapStyle;
  opacity?: number;
  appearAt?: number;
}

export interface MapRoute {
  from: [number, number]; // [lon, lat]
  to: [number, number];
  color?: string;
  width?: number;
  dashed?: boolean;
  startAt?: number;
  dur?: number;
  /** Optional moving beacon sprite traveling along the great-circle path oriented to the route tangent. */
  travelSprite?: "plane" | "ship" | "dot";
}

export interface MapPin {
  lon: number;
  lat: number;
  label?: string;
  labelSide?: "right" | "left";
  color?: string;
  appearAt?: number;
  pulse?: boolean;
  sprite?: "ship" | "plane" | "flag" | "dot";
  rotDeg?: number;
}

export interface Map2DProps {
  projection?: MapProjection;
  center?: [number, number]; // [lon, lat]
  zoom?: number; // 1 = full world width
  zoomTo?: { center: [number, number]; zoom: number; startAt?: number; dur?: number };
  ocean?: string;
  oceanDeep?: string;
  land?: string;
  border?: string;
  shelf?: string;
  graticule?: boolean;
  highlights?: MapHighlight[];
  routes?: MapRoute[];
  pins?: MapPin[];
  title?: string;
  subtitle?: string;
  width?: number;
  height?: number;
  /** Optional preloaded TopoJSON topology (skips fetch when running headless tests). */
  topology?: Topology;
  topoUrl?: string;
  style?: React.CSSProperties;
}

/**
 * Complete northern India crown (Jammu & Kashmir, Gilgit-Baltistan, Siachen Glacier,
 * Shaksgam Valley & Aksai Chin / Ladakh) drawn seamlessly with India so Natural Earth's
 * clipped 35.5°N boundary renders the full Indian map across both Map2D and Globe3D.
 */
export const INDIA_CROWN_RING: [number, number][] = [
  [74.38, 32.73],
  [73.92, 33.12],
  [73.68, 33.65],
  [73.44, 34.18],
  [73.12, 34.72],
  [72.88, 35.22],
  [72.72, 35.72],
  [72.58, 36.22],
  [72.62, 36.68],
  [72.92, 36.9],
  [73.48, 36.88],
  [74.06, 36.84],
  [74.68, 37.08],
  [75.18, 37.02],
  [75.65, 36.82],
  [76.12, 36.52],
  [76.62, 36.25],
  [77.22, 36.02],
  [77.88, 35.92],
  [78.52, 35.96],
  [79.12, 35.86],
  [79.68, 35.56],
  [79.94, 35.12],
  [79.92, 34.58],
  [79.62, 34.08],
  [79.22, 33.62],
  [79.38, 33.12],
  [79.52, 32.72],
  [79.38, 32.52],
  [79.0, 32.42],
  [78.62, 32.56],
  [78.34, 32.42],
  [78.68, 31.88],
  [78.42, 31.54],
  [75.42, 32.08],
  [74.38, 32.73],
];

// Outer northern border polyline (excludes interior seam so India renders as one unified shape).
export const INDIA_CROWN_OUTER: [number, number][] = INDIA_CROWN_RING.slice(0, 30);

const STYLE_DEFAULTS: Record<MapStyle, { fill: string; opacity: number; stroke: string; strokeWidth: number }> = {
  tint: { fill: "#56b8ff", opacity: 0.72, stroke: "#e8f6ff", strokeWidth: 2.2 },
  solid: { fill: "#f59e0b", opacity: 0.96, stroke: "#fff8e6", strokeWidth: 2.4 },
  zone: { fill: "#4ad66d", opacity: 0.86, stroke: "#eafff0", strokeWidth: 1.8 },
  glow: { fill: "#ff8c24", opacity: 0.98, stroke: "#ffe4a8", strokeWidth: 2.4 },
  outline: { fill: "#ffd23f", opacity: 0, stroke: "#ffd23f", strokeWidth: 4.2 },
};

const easeInOut = (u: number) => {
  const x = Math.max(0, Math.min(1, u));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

const easeBack = (u: number) => {
  const x = Math.max(0, Math.min(1, u));
  const c = 1.9;
  const q = x - 1;
  return 1 + (c + 1) * q * q * q + c * q * q;
};

export function useWorldTopology(provided?: Topology, url?: string): Topology | null {
  const [topo, setTopo] = useState<Topology | null>(provided ?? null);
  const [handle] = useState(() => (provided ? null : delayRender("load-world-topojson")));

  useEffect(() => {
    if (provided) {
      setTopo(provided);
      return;
    }
    let alive = true;
    const src = url ?? staticFile("data/world.topojson");
    fetch(src)
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to fetch ${src}: ${r.status}`);
        return r.json();
      })
      .then((json: Topology) => {
        if (alive) setTopo(json);
        if (handle !== null) continueRender(handle);
      })
      .catch((err) => {
        console.error("useWorldTopology error:", err);
        if (handle !== null) continueRender(handle);
      });
    return () => {
      alive = false;
    };
  }, [provided, url, handle]);

  return topo;
}

function makeProjection(kind: MapProjection, width: number, height: number): GeoProjection {
  if (kind === "mercator") {
    return geoMercator().scale(width / (2 * Math.PI)).translate([width / 2, height / 2]);
  }
  if (kind === "naturalEarth") {
    return geoNaturalEarth1().scale(width / 5.4).translate([width / 2, height / 2]);
  }
  return geoEquirectangular().scale(width / (2 * Math.PI)).translate([width / 2, height / 2]);
}

/** Real spherical great-circle interpolation between two [lon, lat] coordinates. */
export function greatCircleArc(a: [number, number], b: [number, number], steps = 64): [number, number][] {
  const interp = geoInterpolate(a, b);
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const p = interp(i / steps);
    pts.push([p[0], Math.max(-85, Math.min(85, p[1]))]);
  }
  return pts;
}

function SpriteGlyph({ kind, color, size }: { kind: NonNullable<MapPin["sprite"]>; color: string; size: number }) {
  if (kind === "ship") {
    return (
      <g>
        <path d={`M ${-size} ${size * 0.1} L ${size} ${size * 0.1} L ${size * 0.65} ${size * 0.6} L ${-size * 0.65} ${size * 0.6} Z`} fill={color} stroke="#0f172a" strokeWidth={2} />
        <rect x={-size * 0.35} y={-size * 0.4} width={size * 0.7} height={size * 0.5} fill="#f8fafc" stroke="#0f172a" strokeWidth={1.6} />
      </g>
    );
  }
  if (kind === "plane") {
    return (
      <path
        d={`M 0 ${-size} L ${size * 0.2} ${-size * 0.2} L ${size} ${size * 0.24} L ${size * 0.2} ${size * 0.24} L ${size * 0.16} ${size * 0.68} L ${size * 0.48} ${size * 0.94} L 0 ${size * 0.74} L ${-size * 0.48} ${size * 0.94} L ${-size * 0.16} ${size * 0.68} L ${-size * 0.2} ${size * 0.24} L ${-size} ${size * 0.24} L ${-size * 0.2} ${-size * 0.2} Z`}
        fill={color}
        stroke="#0f172a"
        strokeWidth={1.4}
      />
    );
  }
  if (kind === "flag") {
    return (
      <g>
        <line x1={0} y1={0} x2={0} y2={-size * 1.4} stroke="#f8fafc" strokeWidth={3} />
        <path d={`M 0 ${-size * 1.4} L ${size * 0.95} ${-size * 1.05} L 0 ${-size * 0.7} Z`} fill={color} stroke="#0f172a" strokeWidth={1.5} />
      </g>
    );
  }
  return <circle r={size * 0.42} fill={color} stroke="#ffffff" strokeWidth={2.5} />;
}

/**
 * Normalize TopoJSON ring winding per ring so d3-geo renders landmasses rather than globe complements,
 * and absorb Siachen Glacier into India (crown overlay completes Jammu & Kashmir + Ladakh).
 */
export function normalizeFeatures(topo: Topology) {
  const key = Object.keys(topo.objects)[0];
  const fc = feature(topo, topo.objects[key] as GeometryCollection);
  const raw = "features" in fc ? fc.features : [fc];
  const fixRing = (ring: number[][], isHole: boolean) => {
    const a = geoArea({ type: "Polygon", coordinates: [ring] });
    const isBig = a > 2 * Math.PI;
    return isBig === isHole ? ring : [...ring].reverse();
  };
  return raw
    .filter((f) => String((f.properties as { name?: string } | null)?.name ?? "") !== "Siachen Glacier")
    .map((f) => {
      if (!f.geometry || (f.geometry.type !== "Polygon" && f.geometry.type !== "MultiPolygon")) return f;
      if (f.geometry.type === "Polygon") {
        return {
          ...f,
          geometry: { ...f.geometry, coordinates: f.geometry.coordinates.map((r, ri) => fixRing(r, ri > 0)) },
        };
      }
      return {
        ...f,
        geometry: {
          ...f.geometry,
          coordinates: f.geometry.coordinates.map((poly) => poly.map((r, ri) => fixRing(r, ri > 0))),
        },
      };
    });
}

export function buildIndiaCrownFeature() {
  const a = geoArea({ type: "Polygon", coordinates: [INDIA_CROWN_RING] });
  const ring = a > 2 * Math.PI ? [...INDIA_CROWN_RING].reverse() : INDIA_CROWN_RING;
  return {
    type: "Feature" as const,
    properties: { name: "India" },
    geometry: { type: "Polygon" as const, coordinates: [ring] },
  };
}

export function buildIndiaCrownOuterLine() {
  return {
    type: "Feature" as const,
    properties: { name: "IndiaCrownOuter" },
    geometry: { type: "LineString" as const, coordinates: INDIA_CROWN_OUTER },
  };
}

function splitAntimeridian(pts: [number, number][]): [number, number][][] {
  if (pts.length === 0) return [];
  const segs: [number, number][][] = [[pts[0]]];
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const cur = pts[i];
    if (Math.abs(cur[0] - prev[0]) > 180) segs.push([cur]);
    else segs[segs.length - 1].push(cur);
  }
  return segs;
}

export const Map2D: React.FC<Map2DProps> = ({
  projection = "naturalEarth",
  center = [20, 20],
  zoom = 1.6,
  zoomTo,
  ocean = "#17638a",
  oceanDeep = "#08253a",
  land = "#447a62",
  border = "rgba(235,248,252,0.46)",
  shelf = "#2ea8ca",
  graticule = true,
  highlights = [],
  routes = [],
  pins = [],
  title,
  subtitle,
  width = 1080,
  height = 960,
  topology,
  topoUrl,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const topo = useWorldTopology(topology, topoUrl);

  const features = useMemo(() => (topo ? normalizeFeatures(topo) : []), [topo]);
  const grat = useMemo(() => geoGraticule10(), []);
  const indiaCrown = useMemo(() => buildIndiaCrownFeature(), []);
  const indiaCrownOuter = useMemo(() => buildIndiaCrownOuterLine(), []);

  const proj = useMemo(() => makeProjection(projection, width, height), [projection, width, height]);
  const pathGen = useMemo(() => geoPath(proj), [proj]);
  const gratPath = useMemo(() => pathGen(grat) ?? "", [pathGen, grat]);
  const crownPath = useMemo(() => pathGen(indiaCrown) ?? "", [pathGen, indiaCrown]);
  const crownOuterPath = useMemo(() => pathGen(indiaCrownOuter) ?? "", [pathGen, indiaCrownOuter]);

  // Smooth camera pan/zoom in log space
  const uCam = zoomTo ? easeInOut((t - (zoomTo.startAt ?? 0)) / Math.max(0.01, zoomTo.dur ?? 2.2)) : 0;
  const lon = zoomTo ? center[0] + (zoomTo.center[0] - center[0]) * uCam : center[0];
  const lat = zoomTo ? center[1] + (zoomTo.center[1] - center[1]) * uCam : center[1];
  const z = zoomTo ? Math.exp(Math.log(zoom) + (Math.log(zoomTo.zoom) - Math.log(zoom)) * uCam) : zoom;
  const [cx, cy] = proj([lon, lat]) ?? [width / 2, height / 2];

  const hiMap = useMemo(() => {
    const m = new Map<string, MapHighlight>();
    for (const h of highlights) m.set(h.name.toLowerCase(), h);
    return m;
  }, [highlights]);

  const landPaths = useMemo(
    () =>
      features.map((f) => ({
        d: pathGen(f),
        name: String((f.properties as { name?: string } | null)?.name ?? "").toLowerCase(),
      })),
    [features, pathGen],
  );

  const indiaBase = landPaths.find((lp) => lp.name === "india");
  const indiaHi = hiMap.get("india");
  const indiaDef = indiaHi ? STYLE_DEFAULTS[indiaHi.style ?? "solid"] : null;
  const indiaP = indiaHi ? Math.max(0, Math.min(1, (t - (indiaHi.appearAt ?? 0)) / 0.35)) : 0;
  const indiaFill = indiaHi && indiaP > 0 ? (indiaHi.color ?? indiaDef!.fill) : `url(#map2d-land-${width}x${height})`;
  const indiaFillOp = indiaHi && indiaP > 0 ? Math.min(1, (indiaHi.opacity ?? indiaDef!.opacity) * indiaP) : 1;
  const indiaStroke = indiaHi && indiaP > 0 ? indiaDef!.stroke : border;
  const indiaStrokeW = (indiaHi && indiaP > 0 ? indiaDef!.strokeWidth : 1.05) / z;

  const gradId = `map2d-ocean-${width}x${height}`;
  const landGradId = `map2d-land-${width}x${height}`;
  const glowId = `map2d-glow-${width}x${height}`;
  const softGlowId = `map2d-sglow-${width}x${height}`;

  return (
    <div style={{ position: "relative", width, height, overflow: "hidden", background: oceanDeep, ...style }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <radialGradient id={gradId} cx="48%" cy="44%" r="76%">
            <stop offset="0%" stopColor={ocean} />
            <stop offset="56%" stopColor={oceanDeep} />
            <stop offset="100%" stopColor="#041320" />
          </radialGradient>
          <linearGradient id={landGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#629b7e" />
            <stop offset="100%" stopColor={land} />
          </linearGradient>
          <filter id={glowId} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id={softGlowId} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="11" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect width={width} height={height} fill={`url(#${gradId})`} />

        <g transform={`translate(${width / 2},${height / 2}) scale(${z}) translate(${-cx},${-cy})`}>
          {/* Cartographic graticule */}
          {graticule && (
            <path d={gratPath} fill="none" stroke="rgba(168,228,248,0.17)" strokeWidth={0.9 / z} />
          )}

          {/* Outer continental shelf halo */}
          {landPaths.map((lp, i) =>
            lp.d ? (
              <path key={`sh2-${i}`} d={lp.d} fill="none" stroke={shelf} strokeWidth={11 / z} strokeOpacity={0.22} strokeLinejoin="round" />
            ) : null,
          )}
          {/* Inner crisp coastal shelf */}
          {landPaths.map((lp, i) =>
            lp.d ? (
              <path key={`sh-${i}`} d={lp.d} fill="none" stroke={shelf} strokeWidth={4.0 / z} strokeOpacity={0.6} strokeLinejoin="round" />
            ) : null,
          )}

          {/* Land shadow lift */}
          {landPaths.map((lp, i) =>
            lp.d ? (
              <path key={`sd-${i}`} d={lp.d} transform={`translate(0,${2.2 / z})`} fill="rgba(2,10,18,0.4)" stroke="none" />
            ) : null,
          )}

          {/* Base landmasses + highlights (India drawn cleanly on top with J&K/Ladakh crown) */}
          {landPaths.map((lp, i) => {
            if (!lp.d || lp.name === "india") return null;
            const hi = hiMap.get(lp.name);
            const def = hi ? STYLE_DEFAULTS[hi.style ?? "solid"] : null;
            const p = hi ? Math.max(0, Math.min(1, (t - (hi.appearAt ?? 0)) / 0.35)) : 0;
            const pulse = hi && p > 0 ? 0.94 + 0.06 * Math.sin(t * 4.5 + i) : 1;
            const fill = hi && p > 0 ? (hi.color ?? def!.fill) : `url(#${landGradId})`;
            const fillOpacity = hi && p > 0 ? Math.min(1, (hi.opacity ?? def!.opacity) * p * pulse) : 1;
            const stroke = hi && p > 0 ? def!.stroke : border;
            const strokeWidth = (hi && p > 0 ? def!.strokeWidth : 0.95) / z;
            return (
              <path
                key={`c-${i}`}
                d={lp.d}
                fill={fill}
                fillOpacity={fillOpacity}
                stroke={stroke}
                strokeWidth={strokeWidth}
                strokeLinejoin="round"
                filter={hi?.style === "glow" && p > 0 ? `url(#${softGlowId})` : undefined}
              />
            );
          })}

          {/* India rendered seamlessly above neighbor seams WITH complete Jammu & Kashmir + Ladakh crown */}
          {indiaBase?.d && (
            <g filter={indiaHi?.style === "glow" && indiaP > 0 ? `url(#${softGlowId})` : undefined}>
              <path d={indiaBase.d} fill={indiaHi && indiaP > 0 ? land : `url(#${landGradId})`} stroke="none" />
              {crownPath && <path d={crownPath} fill={indiaHi && indiaP > 0 ? land : `url(#${landGradId})`} stroke="none" />}
              <path d={indiaBase.d} fill="none" stroke={indiaStroke} strokeWidth={indiaStrokeW} strokeLinejoin="round" />
              {indiaHi && indiaP > 0 && (
                <path d={indiaBase.d} fill={indiaFill} fillOpacity={indiaFillOp} stroke="none" />
              )}
              {crownPath && (
                <path
                  d={crownPath}
                  fill={indiaHi && indiaP > 0 ? indiaFill : `url(#${landGradId})`}
                  fillOpacity={indiaHi && indiaP > 0 ? indiaFillOp : 1}
                  stroke="none"
                />
              )}
              {crownOuterPath && (
                <path d={crownOuterPath} fill="none" stroke={indiaStroke} strokeWidth={indiaStrokeW} strokeLinecap="round" strokeLinejoin="round" />
              )}
            </g>
          )}

          {/* Crisp inner border pass for other highlighted countries */}
          {landPaths.map((lp, i) => {
            if (!lp.d || lp.name === "india") return null;
            const hi = hiMap.get(lp.name);
            if (!hi) return null;
            const p = Math.max(0, Math.min(1, (t - (hi.appearAt ?? 0)) / 0.35));
            if (p <= 0) return null;
            const def = STYLE_DEFAULTS[hi.style ?? "solid"];
            return (
              <path
                key={`hb-${i}`}
                d={lp.d}
                fill="none"
                stroke={def.stroke}
                strokeWidth={Math.max(2.0, def.strokeWidth) / z}
                strokeOpacity={p * 0.96}
                strokeLinejoin="round"
              />
            );
          })}

          {/* Great-circle animated routes with ground shadow + glowing aura + crisp core */}
          {routes.map((rt, i) => {
            const fullPts = greatCircleArc(rt.from, rt.to, 64);
            const fullSegs = splitAntimeridian(fullPts);
            const u = easeInOut((t - (rt.startAt ?? 0.2)) / Math.max(0.01, rt.dur ?? 1.4));
            const col = rt.color ?? "#ffd23f";

            const guideEls = fullSegs.map((seg, si) => {
              const sub = seg.map((ll) => proj(ll)).filter((p): p is [number, number] => !!p);
              if (sub.length < 2) return null;
              const d = "M" + sub.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("L");
              return (
                <path
                  key={`gd-${si}`}
                  d={d}
                  fill="none"
                  stroke={col}
                  strokeOpacity={0.32}
                  strokeWidth={(rt.width ?? 5) * 0.46 / z}
                  strokeDasharray={`${8 / z} ${10 / z}`}
                  strokeLinecap="round"
                />
              );
            });

            if (u <= 0) return <g key={`rt-${i}`}>{guideEls}</g>;

            const count = Math.max(2, Math.round(fullPts.length * u));
            const drawn = fullPts.slice(0, count);
            const drawnSegs = splitAntimeridian(drawn);
            const lastSeg = drawnSegs[drawnSegs.length - 1];
            const headSub = lastSeg ? lastSeg.map((ll) => proj(ll)).filter((p): p is [number, number] => !!p) : [];
            const head = headSub.length > 0 ? headSub[headSub.length - 1] : null;
            const prev = headSub.length > 1 ? headSub[headSub.length - 2] : null;
            const angleDeg =
              head && prev ? (Math.atan2(head[1] - prev[1], head[0] - prev[0]) * 180) / Math.PI + 90 : 0;

            return (
              <g key={`rt-${i}`}>
                {guideEls}
                {drawnSegs.map((seg, si) => {
                  const sub = seg.map((ll) => proj(ll)).filter((p): p is [number, number] => !!p);
                  if (sub.length < 2) return null;
                  const d = "M" + sub.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("L");
                  return (
                    <g key={`dr-${si}`}>
                      <path d={d} transform={`translate(0,${4.5 / z})`} fill="none" stroke="rgba(2,8,16,0.45)" strokeWidth={(rt.width ?? 5) * 1.45 / z} strokeLinecap="round" />
                      <path
                        d={d}
                        fill="none"
                        stroke={col}
                        strokeWidth={(rt.width ?? 5) * 1.2 / z}
                        strokeLinecap="round"
                        strokeDasharray={rt.dashed ? `${10 / z} ${8 / z}` : undefined}
                        filter={`url(#${glowId})`}
                      />
                      <path
                        d={d}
                        fill="none"
                        stroke="#fffbe8"
                        strokeWidth={(rt.width ?? 5) * 0.42 / z}
                        strokeOpacity={0.95}
                        strokeLinecap="round"
                        strokeDasharray={rt.dashed ? `${10 / z} ${8 / z}` : undefined}
                      />
                    </g>
                  );
                })}
                {head && rt.travelSprite ? (
                  <g transform={`translate(${head[0]},${head[1]}) rotate(${rt.travelSprite === "plane" ? angleDeg : 0})`}>
                    <circle r={19 / z} fill={col} opacity={0.3} />
                    <SpriteGlyph kind={rt.travelSprite} color="#fff9e2" size={20 / z} />
                  </g>
                ) : head ? (
                  <g>
                    <circle cx={head[0]} cy={head[1]} r={12 / z} fill={col} opacity={0.38} />
                    <circle cx={head[0]} cy={head[1]} r={6 / z} fill="#ffffff" stroke={col} strokeWidth={2.5 / z} />
                  </g>
                ) : null}
              </g>
            );
          })}

          {/* Pins & map-only 2D sprites */}
          {pins.map((pin, i) => {
            const xy = proj([pin.lon, pin.lat]);
            if (!xy) return null;
            const raw = (t - (pin.appearAt ?? 0.15)) / 0.35;
            if (raw <= 0) return null;
            const pop = easeBack(raw);
            const phase = (t * 1.25 + i * 0.32) % 1;
            const pulseR = pin.pulse !== false ? (1 + phase * 2.1) * (12 / z) : 0;
            const pulseOp = pin.pulse !== false ? (1 - phase) * 0.8 : 0;
            const col = pin.color ?? "#e8473c";
            const pillW = pin.label ? pin.label.length * 14 + 34 : 0;
            return (
              <g key={`p-${i}`} transform={`translate(${xy[0]},${xy[1]})`}>
                {pulseOp > 0 && <circle r={pulseR} fill="none" stroke={col} strokeWidth={2.6 / z} opacity={pulseOp} />}
                <g transform={`scale(${pop})${pin.rotDeg ? ` rotate(${pin.rotDeg})` : ""}`}>
                  <SpriteGlyph kind={pin.sprite ?? "dot"} color={col} size={18 / z} />
                </g>
                {pin.label && (() => {
                  const left = pin.labelSide === "left";
                  const lx = left ? -22 - pillW : 22;
                  return (
                    <g transform={`translate(0,0) scale(${1 / z})`}>
                      <line x1={left ? -8 : 8} y1={-8} x2={left ? -22 : 22} y2={-22} stroke={col} strokeWidth={2.5} strokeLinecap="round" />
                      <g transform={`translate(${lx}, -46)`}>
                        <rect x={0} y={0} width={pillW} height={40} rx={12} fill="rgba(8,16,28,0.92)" stroke={col} strokeWidth={2.2} />
                        <circle cx={15} cy={20} r={5} fill={col} />
                        <text x={28} y={27} fill="#f8fafc" fontFamily="Poppins, sans-serif" fontWeight={700} fontSize={21}>
                          {pin.label}
                        </text>
                      </g>
                    </g>
                  );
                })()}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Soft atmospheric edge vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background: "radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 60%, rgba(4,12,22,0.44) 100%)",
        }}
      />

      {(title || subtitle) && (
        <div
          style={{
            position: "absolute",
            left: 36,
            top: 32,
            padding: "14px 24px",
            borderRadius: 16,
            background: "rgba(8, 18, 32, 0.86)",
            border: "1px solid rgba(255,255,255,0.2)",
            borderLeft: "5px solid #ffd23f",
            boxShadow: "0 14px 32px rgba(0,0,0,0.34)",
            color: "#f8fafc",
            fontFamily: "Poppins, sans-serif",
            opacity: interpolate(t, [0, 0.28], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            transform: `translateY(${interpolate(t, [0, 0.35], [-10, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
          }}
        >
          {title && <div style={{ fontSize: 30, fontWeight: 800, lineHeight: 1.08, letterSpacing: 0.4 }}>{title}</div>}
          {subtitle && <div style={{ fontSize: 18, fontWeight: 500, opacity: 0.86, marginTop: 4 }}>{subtitle}</div>}
        </div>
      )}
    </div>
  );
};
